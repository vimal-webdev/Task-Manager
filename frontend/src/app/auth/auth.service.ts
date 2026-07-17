import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { TokenService } from '../core/services/token.service';

export interface User {
  _id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  success: boolean;
  data: {
    _id: string;
    name: string;
    email: string;
    token: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:5000/api/auth';
  private tokenService = inject(TokenService);
  private http = inject(HttpClient);
  
  currentUser = signal<User | null>(null);

  constructor() {
    this.loadUser();
  }

  private loadUser() {
    const user = this.tokenService.getUser();
    if (user) {
      this.currentUser.set(user);
    }
  }

  register(name: string, email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, { name, email, password }).pipe(
      tap(res => this.handleAuthentication(res))
    );
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap(res => this.handleAuthentication(res))
    );
  }

  private handleAuthentication(response: AuthResponse) {
    if (response.success && response.data.token) {
      this.tokenService.setToken(response.data.token);
      
      const user: User = {
        _id: response.data._id,
        name: response.data.name,
        email: response.data.email
      };
      
      this.tokenService.setUser(user);
      this.currentUser.set(user);
    }
  }

  logout() {
    this.tokenService.clear();
    this.currentUser.set(null);
  }

  isLoggedIn(): boolean {
    return this.tokenService.isLoggedIn();
  }
}
