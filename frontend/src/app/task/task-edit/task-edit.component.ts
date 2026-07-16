import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TaskService, Task } from '../task.service';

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
  selector: 'app-task-edit',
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
  templateUrl: './task-edit.component.html',
  styleUrls: ['./task-edit.component.scss']
})
export class TaskEditComponent implements OnInit {
  private fb = inject(FormBuilder);
  private taskService = inject(TaskService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  taskForm: FormGroup = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(100)]],
    description: [''],
    category: ['General', Validators.required],
    priority: ['Medium', Validators.required],
    status: ['Pending', Validators.required],
    deadline: ['']
  });

  taskId = signal<string>('');
  isLoading = signal(true);
  isSaving = signal(false);
  isDeleting = signal(false);
  
  // Store existing suggestion if any
  aiSuggestion = signal<Task['aiSuggestion'] | undefined>(undefined);

  ngOnInit() {
    this.route.params.subscribe(params => {
      const id = params['id'];
      if (id) {
        this.taskId.set(id);
        this.loadTask(id);
      }
    });
  }

  loadTask(id: string) {
    this.isLoading.set(true);
    this.taskService.getTaskById(id).subscribe({
      next: (res) => {
        const task = res.data;
        this.aiSuggestion.set(task.aiSuggestion);
        
        let formattedDate = '';
        if (task.deadline) {
          formattedDate = new Date(task.deadline).toISOString().split('T')[0];
        }

        this.taskForm.patchValue({
          title: task.title,
          description: task.description,
          category: task.category || 'General',
          priority: task.priority || 'Medium',
          status: task.status || 'Pending',
          deadline: formattedDate
        });
        
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.snackBar.open('Failed to load task details.', 'Close', { duration: 3000 });
        this.router.navigate(['/tasks']);
      }
    });
  }

  onSubmit() {
    if (this.taskForm.invalid) {
      return;
    }

    this.isSaving.set(true);
    const formValues = this.taskForm.value;

    this.taskService.updateTask(this.taskId(), formValues).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.snackBar.open('Task updated successfully!', 'Dismiss', {
          duration: 3000,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
        this.router.navigate(['/tasks']);
      },
      error: (err) => {
        this.isSaving.set(false);
        const errMsg = err.error?.message || 'Failed to update task.';
        this.snackBar.open(errMsg, 'Close', { duration: 3000 });
      }
    });
  }

  deleteTask() {
    if (confirm('Are you sure you want to delete this task? This action cannot be undone.')) {
      this.isDeleting.set(true);
      this.taskService.deleteTask(this.taskId()).subscribe({
        next: () => {
          this.isDeleting.set(false);
          this.snackBar.open('Task deleted successfully.', 'Dismiss', {
            duration: 3000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          this.router.navigate(['/tasks']);
        },
        error: (err) => {
          this.isDeleting.set(false);
          const errMsg = err.error?.message || 'Failed to delete task.';
          this.snackBar.open(errMsg, 'Close', { duration: 3000 });
        }
      });
    }
  }
}
