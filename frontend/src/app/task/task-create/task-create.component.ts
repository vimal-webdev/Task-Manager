import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TaskService } from '../task.service';
import { AIService } from '../../ai/ai.service';

// Angular Material
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

@Component({
  selector: 'app-task-create',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  templateUrl: './task-create.component.html',
  styleUrls: ['./task-create.component.scss']
})
export class TaskCreateComponent {
  private fb = inject(FormBuilder);
  private taskService = inject(TaskService);
  private aiService = inject(AIService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  taskForm: FormGroup = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(100)]],
    description: [''],
    category: ['General', Validators.required],
    priority: ['Medium', Validators.required],
    deadline: ['']
  });

  isSaving = signal(false);
  isGeneratingAI = signal(false);
  
  // To store generated AI suggestion state locally before saving
  aiSuggestion = signal<{
    priority?: 'Low' | 'Medium' | 'High';
    suggestion?: string;
    subtasks?: string[];
  } | null>(null);

  generateAISuggestions() {
    const title = this.taskForm.get('title')?.value;
    const description = this.taskForm.get('description')?.value;

    if (!title) {
      this.snackBar.open('Please enter a task title first to generate AI suggestions.', 'Close', {
        duration: 3000,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      });
      return;
    }

    this.isGeneratingAI.set(true);
    this.aiService.generateSuggestion(title, description).subscribe({
      next: (res) => {
        this.isGeneratingAI.set(false);
        if (res.success && res.data) {
          this.aiSuggestion.set(res.data);
          
          // Auto-apply suggested priority to the form
          this.taskForm.patchValue({
            priority: res.data.priority
          });

          this.snackBar.open('AI analysis completed! Suggestions loaded.', 'Dismiss', {
            duration: 3000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
        }
      },
      error: (err) => {
        this.isGeneratingAI.set(false);
        const errMsg = err.error?.message || 'Failed to fetch AI suggestions.';
        this.snackBar.open(errMsg, 'Close', { duration: 3000 });
      }
    });
  }

  onSubmit() {
    if (this.taskForm.invalid) {
      return;
    }

    this.isSaving.set(true);
    const formValues = this.taskForm.value;

    // Check if the deadline date is valid in the future (simple client validation)
    if (formValues.deadline) {
      const selectedDate = new Date(formValues.deadline);
      const today = new Date();
      today.setHours(0,0,0,0);
      if (selectedDate < today) {
        this.isSaving.set(false);
        this.snackBar.open('Deadline date cannot be in the past.', 'Close', { duration: 3000 });
        return;
      }
    }

    const taskPayload = {
      ...formValues,
      status: 'Pending' as const,
      aiSuggestion: this.aiSuggestion() ? {
        priority: this.aiSuggestion()?.priority,
        suggestion: this.aiSuggestion()?.suggestion,
        subtasks: this.aiSuggestion()?.subtasks,
        generatedAt: new Date().toISOString()
      } : undefined
    };

    this.taskService.createTask(taskPayload).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.snackBar.open('Task created successfully!', 'Dismiss', {
          duration: 3000,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
        this.router.navigate(['/tasks']);
      },
      error: (err) => {
        this.isSaving.set(false);
        const errMsg = err.error?.message || 'Failed to create task.';
        this.snackBar.open(errMsg, 'Close', { duration: 3000 });
      }
    });
  }
}
