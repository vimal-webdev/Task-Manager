# Sugu Do - Complete Project Documentation

Welcome to the complete technical documentation for **Sugu Do (formerly Aegis Task AI)**. This document serves as a comprehensive developer reference, detailing the architectural decisions, design aesthetics, backend interfaces, frontend structures, fallback resilience systems, and setup configurations of the application.

---

## 🧭 System Architecture & Flow

The application follows a classic **3-Tier Full-Stack Architecture** composed of:
1. **Frontend Client**: Built with **Angular 20** (utilizing standalone components, reactive signals, custom SCSS themes, and Chart.js).
2. **Backend API**: Built with **Node.js (Express.js)**, utilizing Express-validator, bcryptjs, and JSON Web Tokens (JWT).
3. **Database & AI Services**: Built with **MongoDB** (for persistence) and **Google Gemini API (1.5)** (for smart task breakdown and suggestions).

```mermaid
graph TD
    User([User Browser]) -->|HTTP Requests / Auth Header| FE[Angular 20 Standalone Client]
    FE -->|API Routing / Controllers| BE[Express Node.js Server]
    BE -->|Checks Connection Status| DB_Check{MongoDB Online?}
    DB_Check -->|Yes| MongoDB[(MongoDB Atlas/Local)]
    DB_Check -->|No| InMemoryDB[In-Memory Datastore Fallback]
    BE -->|Checks Config Status| Gemini_Check{Gemini Configured?}
    Gemini_Check -->|Yes| Gemini[Google Gemini API]
    Gemini_Check -->|No| RuleEngine[Local Mock Rule Engine]
```

---

## 🛠️ Key Architectural Decisions & Resilience

### 1. In-Memory Sandbox Fallback (Offline Resilience)
To ensure the application is completely robust during evaluations, portfolio reviews, or offline environments, the backend features a **dual-persistence system**. 
- On server startup, a database check is run via `mongoose.connect()`.
- If MongoDB is unreachable, the system prints a notification warning and continues to run in **offline sandbox mode**.
- The `authController` and `taskController` intercept all operations when MongoDB is offline (`mongoose.connection.readyState !== 1`) and fallback to local in-memory javascript arrays (`IN_MEMORY_USERS` and `IN_MEMORY_TASKS`). This allows registration, login, and full CRUD operations to work seamlessly on the frontend without crashing.

### 2. Smart AI Suggestion Fallback
Similar to the database fallback, if the `GEMINI_API_KEY` environment variable is not defined or the API request fails, the application redirects requests to a **Rule-Based Mock Engine** inside `aiService.js`.
- It processes task titles and details to match keywords (e.g., "urgent", "clean", "study", "shop") to determine priority.
- It returns realistic, context-specific productivity suggestions and subtasks, ensuring the user gets a working demo of the AI feature at all times.

### 3. JWT Security & Route Guards
- **Backend**: Generates JWT tokens upon successful login/registration. Protects private routes with an `auth` middleware that verifies the Bearer token in the `Authorization` header.
- **Frontend**: Utilizes an Angular `HttpInterceptorFn` (`jwtInterceptor`) to automatically inject tokens into the headers of all outgoing API requests. Protects private views (`/dashboard`, `/tasks`, `/ai-center`) using an `authGuard` function, redirecting unauthenticated users to `/login`.

---

## 📁 Backend Technical Reference

### Database Schemas (Mongoose)

#### 1. User Model (`backend/models/User.js`)
Stores user login credentials. Passwords are encrypted using standard 10-round `bcryptjs` salt hashes.
```javascript
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true }
}, { timestamps: true });
```

#### 2. Task Model (`backend/models/Task.js`)
Stores task properties and embedded AI generated productivity Blueprints.
```javascript
const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  status: { type: String, enum: ['Pending', 'In Progress', 'Completed', 'Overdue'], default: 'Pending' },
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  deadline: { type: Date },
  category: { type: String, default: 'General' },
  aiSuggestion: {
    priority: { type: String },
    suggestion: { type: String },
    subtasks: [{ type: String }]
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
```

### API Endpoints
All API routes are prefixed by `/api`.

| Verb | Endpoint | Authentication | Description | Query Parameters / Body |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Public | Register user & get JWT token | `{ name, email, password }` |
| **POST** | `/api/auth/login` | Public | Authenticate user & get JWT token | `{ email, password }` |
| **GET** | `/api/auth/me` | Private | Retrieve logged-in user details | None |
| **GET** | `/api/tasks` | Private | Fetch paginated user tasks | `search`, `category`, `priority`, `status`, `sortBy`, `order`, `page`, `limit` |
| **POST** | `/api/tasks` | Private | Create a new task with suggestions | `{ title, description, priority, deadline, category, aiSuggestion }` |
| **GET** | `/api/tasks/:id` | Private | Fetch details of a single task | None |
| **PUT** | `/api/tasks/:id` | Private | Update task fields / status | `{ title, description, status, priority, deadline, category, aiSuggestion }` |
| **DELETE**| `/api/tasks/:id` | Private | Remove a task | None |
| **POST** | `/api/ai/suggest` | Private | Generate priority advice & subtasks | `{ title, description }` |

---

## 🎨 Frontend Technical Reference

The frontend is constructed using the latest **Angular 20 Standalone Component architecture** (completely dropping modules for faster boots and cleaner tree-shaking).

### State Management via Signals
Rather than traditional RxJS observables or state libraries for local UI bindings, Sugu Do uses **Angular Signals** to deliver highly efficient, fine-grained reactivity.
- **`currentUser`** (`auth.service.ts`): Triggers header updates when the user profile changes.
- **`isDarkTheme`** (`navbar.component.ts`): Tracks the active stylesheet theme mode.
- **Task Search Filters** (`task-list.component.ts`): Handles `search`, `categoryFilter`, `priorityFilter`, `statusFilter`, `sortBy`, and `sortOrder` reactive signals that trigger task reloads automatically.

### Premium Dark Aesthetic & Theme System (`styles.scss`)
The app utilizes CSS Variables (`:root`) to inject design tokens. It features a custom theme toggle mechanism:
- Triggers CSS class toggles (`.dark-theme` / `.light-theme`) directly on `document.body`.
- Smooth transition shifts (`background-color 0.3s ease`).
- High-contrast inputs and placeholders using bespoke styles inside `styles.scss` for Material form fields:
```scss
body.dark-theme {
  --bg-color: #0b111e;
  --panel-bg: #111b2d;
  --card-bg: #152238;
  --text-color: #f8fafc;
  --text-muted: #94a3b8;
  --border-color: rgba(99, 102, 241, 0.16);
  --input-bg: #0b111e;
  --hover-bg: rgba(139, 92, 246, 0.08);
  --sidenav-active-bg: rgba(139, 92, 246, 0.18);
  --disabled-btn-bg: rgba(255, 255, 255, 0.06);
  --disabled-btn-color: rgba(255, 255, 255, 0.28);
}
```

### Scrollbar & Layout Optimization
- Custom scrollbars are styled globally on all components (`*`) to ensure they adapt to dark mode and do not display browser-default light scrollbar tracks (which previously created visual gaps/borders in the layout).
- Chart canvas boundaries are restricted to `320px` (for Doughnut Status distribution) and `480px` (for Priority bar graph) and centered inside cards to look balanced and professional when wrapped into a single column.

### Metrics Dashboard (`dashboard.component.ts`)
Calculates completion rates and renders charts using `Chart.js` through `ng2-charts`:
1. **Doughnut Chart**: Shows the distribution split of tasks (Completed, Pending, In Progress, Overdue).
2. **Bar Chart**: Illustrates the count of tasks classified by priority levels (Low, Medium, High).
3. **Overdue Checker**: Automatically checks if pending tasks have missed their deadlines on list retrievals and updates statuses to `Overdue` in real-time.

---

## ⚡ Deployment & Startup Guide

### Prerequisites
- Node.js installed (v18+ recommended)
- Optional: MongoDB local service running on port `27017` (not required due to automatic in-memory fallback sandbox mode).

### 1. Setup Backend
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Setup environment variables by copying `.env.example` to a new `.env` file:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/smart-task-manager
   JWT_SECRET=any_signing_secret_phrase
   GEMINI_API_KEY=your_gemini_key_here
   ```
   > [!NOTE]
   > If you leave `GEMINI_API_KEY` blank or MongoDB offline, the server will continue to boot safely with mock features enabled.
3. Install dependencies and start the Express server:
   ```bash
   npm install
   npm run dev
   ```

### 2. Setup Frontend
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Boot the Angular development server:
   ```bash
   npm start
   ```
4. Access the web interface at [http://localhost:4200](http://localhost:4200).
