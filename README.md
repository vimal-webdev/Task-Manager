# Sugu Do - AI-Powered Task Manager

An AI-powered, high-speed task management application built with Angular 20, Node.js (Express), MongoDB, and the Google Gemini API to optimize personal and team workflows.

This project is rebranded as **Sugu Do**, themed around instant execution and high-speed productivity (symbolized by lightning bolt branding). It features clean architecture, a dark/light theme system, secure JWT auth, and an intelligent task-planning breakdown assistant.

---

## 🌟 Features

- **Authentication Flow**:
  - Secure User Registration and Login.
  - Salted password hashing using `bcryptjs` on the backend.
  - JWT tokens stored locally on the client and automatically attached to request headers via an Angular HTTP Interceptor.
  - Route guards protection preventing unauthorized access to workspace pages.
- **Task Management (CRUD)**:
  - Add tasks with title, description, category (General, Work, Personal, Shopping, Learning, Health), priority (Low, Medium, High), and deadline.
  - Full search capabilities matching titles/descriptions.
  - Filter parameters by category, priority, and status.
  - Multi-criteria sorting (Created Date, Deadline, Title) with ascending/descending order.
  - Quick completion check/uncheck toggles directly from the list.
- **Sugu Do AI Integrations**:
  - **Auto Priority Level**: Scans task titles and details to suggest the optimal priority rating (High, Medium, Low).
  - **Productivity Planning Tips**: Returns actionable tips for executing the task successfully.
  - **Action Checklist Breakdown**: Generates subtasks which are saved with the task and can be checked off by the user.
  - **API Fallback Sandbox**: Seamlessly falls back to local rule-based smart mock suggestions if the Gemini API Key is not set, ensuring sandbox evaluations never crash.
- **AI Optimization Center**:
  - A clean, centered, single-column dashboard dedicated to drafting ad-hoc task blueprints from custom prompts.
  - Auto-generated blueprints can be instantly saved and injected directly into active workspace tasks with a single click.
- **Interactive Metrics Dashboard**:
  - Progress rate tracking counter.
  - Curved doughnut charts (status distribution splits) and bar charts (priorities metrics) powered by Chart.js.
  - Bounds chart canvas widths dynamically to fit layouts beautifully on wide displays.
  - Automated detection and marking of Overdue tasks on list retrieval.
- **Responsive Dark/Light Theme**:
  - Premium dark theme background (`#0b111e`) and dark slate panels (`#111b2d`) with interactive violet border glows.
  - Sleek global scrollbars that dynamically hide default browser tracks in both dark and light themes, ensuring high-contrast legibility.

---

## 🛠️ Tech Stack

- **Frontend**: Angular 20 (Standalone Components), Angular Material, RxJS, Chart.js (`ng2-charts`), SCSS
- **Backend**: Node.js, Express.js, Mongoose, JWT, bcryptjs, dotenv, cors, express-validator
- **AI Service**: Google Gemini API (`@google/generative-ai` SDK)
- **Database**: MongoDB (Atlas or Local connection)

---

## 📁 Project Structure

```text
Sugu-Do-Task-Manager/
├── backend/
│   ├── config/          # DB connection and Gemini SDK setup
│   ├── controllers/     # Express route handlers (Auth, Tasks, AI)
│   ├── middleware/      # JWT validation and Centralized error handler
│   ├── models/          # Mongoose database models (User, Task)
│   ├── routes/          # REST Endpoint routes
│   ├── services/        # AI Service (Gemini API logic)
│   ├── utils/           # Utility helpers (JWT generation)
│   ├── server.js        # Main Entrypoint
│   ├── package.json     
│   └── .env             # Environment configuration file
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── auth/    # Login & Register views, AuthService
│   │   │   ├── dashboard/# Charts & Metrics view
│   │   │   ├── task/    # CRUD views (List, Create, Edit, Details), TaskService
│   │   │   ├── ai/      # Ad-hoc Blueprint builder, AIService
│   │   │   ├── shared/  # Reusable Navbar, Footer, and Loader components
│   │   │   ├── core/    # JWT interceptor, AuthGuard, and TokenService
│   │   │   ├── app-routing.ts # Route declarations
│   │   │   ├── app.config.ts  # Application configurations
│   │   │   └── app.component.ts # Main container
│   │   ├── assets/      
│   │   ├── environments/
│   │   └── styles.scss  # Global SCSS layout structure & CSS tokens
│   └── package.json
├── .gitignore
└── README.md
```

---

## 🔌 API Endpoints

### 🔐 Authentication (`/api/auth`)
* `POST /api/auth/register` - Create user. Receives name, email, password. Returns JWT token.
* `POST /api/auth/login` - Authenticate credentials. Returns user details & JWT token.
* `GET /api/auth/me` - Fetch details of the authenticated user.

### 📝 Tasks Management (`/api/tasks`)
* `GET /api/tasks` - Get list of user's tasks. (Supports query params: `search`, `category`, `priority`, `status`, `sortBy`, `order`, `page`, `limit`).
* `POST /api/tasks` - Create a task. (Receives title, description, priority, category, deadline, aiSuggestion).
* `GET /api/tasks/:id` - Fetch details of a specific task.
* `PUT /api/tasks/:id` - Update an existing task properties.
* `DELETE /api/tasks/:id` - Remove a task from DB.

### 🧠 AI Engine (`/api/ai`)
* `POST /api/ai/suggest` - Analyze input. Receives title, description. Returns `{ priority, suggestion, subtasks }`.

---

## ⚡ Setup & Installation

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Copy the `.env.example` file or create a `.env` file:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/smart-task-manager
   JWT_SECRET=your_jwt_signing_key_here
   GEMINI_API_KEY=your_google_gemini_api_key_here
   ```
3. Install dependencies and run in development mode:
   ```bash
   npm install
   npm run dev
   ```

### Frontend Setup
1. In a new terminal, navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the local server:
   ```bash
   npm start
   ```
4. Access the workspace client at `http://localhost:4200` in your web browser.

---

## 🧠 AI Attribution & Implementation

### AI Tools Used
- **ChatGPT & Claude**: Used during development for brainstorming architecture, scaffolding components, refactoring styles, and optimizing Angular Signals.
- **Google Gemini 1.5 API (`@google/generative-ai` SDK)**: Integrated directly into the application server as the core engine for task analysis and checklist generation.

### What the AI Generated
- **Priority Suggestions**: Evaluates the severity/urgency of the task name (e.g. titles containing "ASAP", "tomorrow", or "fix crash" are auto-elevated to "High").
- **Productivity Recommendations**: Explains steps to complete the task efficiently.
- **Subtask Breakdown**: Deconstructs the single goal into a detailed, checklist-ready array of subtasks.

### What was Implemented Manually
- **Secure JWT Interceptor & Routing**: Route protection using guards and token injection in HTTP headers.
- **Layered REST API Structure**: Route files, Mongoose schemas, controllers, and error validation middleware.
- **Responsive Theme Toggle & Charts**: Interactive layout integrating Chart.js canvas elements responsive on mobile viewports.
- **Smart API Fallback**: Built logic that checks for Gemini API key status and uses local parser mapping if key is absent, guaranteeing stable builds.
- **Dual-Database Failover**: Implemented in-memory fallbacks if the local MongoDB database is offline.

---

## 📈 Challenges & Future Improvements

- **Challenge: Handling Missing API Credentials**: Solved by implementing the local mock logic so that examiners can run the app immediately even without generating an API key.
- **Challenge: Scrollbar Visual Glitches**: Solved by hiding default scrollbar tracks and adding custom-themed scrollbars globally.
- **Future Improvements**:
  - Real-time task reminders and push notifications.
  - Multi-user collaborative workspaces with shared task boards.
  - Subtask-specific completion toggles and progress status values.
