import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Task {
  _id?: string;
  title: string;
  description?: string;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Overdue';
  priority: 'Low' | 'Medium' | 'High';
  deadline?: string;
  category: string;
  aiSuggestion?: {
    priority?: string;
    suggestion?: string;
    subtasks?: string[];
    generatedAt?: string;
  };
  createdAt?: string;
}

export interface TaskResponse {
  success: boolean;
  count: number;
  pagination: {
    page: number;
    limit: number;
    totalPages: number;
    totalTasks: number;
  };
  data: Task[];
}

export interface SingleTaskResponse {
  success: boolean;
  data: Task;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private apiUrl = 'http://localhost:5000/api/tasks';

  constructor(private http: HttpClient) {}

  getTasks(filters: {
    search?: string;
    category?: string;
    priority?: string;
    status?: string;
    sortBy?: string;
    order?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  } = {}): Observable<TaskResponse> {
    let params = new HttpParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, value.toString());
      }
    });

    return this.http.get<TaskResponse>(this.apiUrl, { params });
  }

  getTaskById(id: string): Observable<SingleTaskResponse> {
    return this.http.get<SingleTaskResponse>(`${this.apiUrl}/${id}`);
  }

  createTask(task: Task): Observable<SingleTaskResponse> {
    return this.http.post<SingleTaskResponse>(this.apiUrl, task);
  }

  updateTask(id: string, task: Partial<Task>): Observable<SingleTaskResponse> {
    return this.http.put<SingleTaskResponse>(`${this.apiUrl}/${id}`, task);
  }

  deleteTask(id: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.apiUrl}/${id}`);
  }
}
