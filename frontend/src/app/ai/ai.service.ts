import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AISuggestionResponse {
  success: boolean;
  data: {
    priority: 'Low' | 'Medium' | 'High';
    suggestion: string;
    subtasks: string[];
  };
}

@Injectable({
  providedIn: 'root'
})
export class AIService {
  private apiUrl = 'http://localhost:5000/api/ai';

  constructor(private http: HttpClient) {}

  generateSuggestion(title: string, description?: string): Observable<AISuggestionResponse> {
    return this.http.post<AISuggestionResponse>(`${this.apiUrl}/suggest`, { title, description });
  }
}
