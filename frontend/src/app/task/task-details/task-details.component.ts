import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TaskService, Task } from '../task.service';

// Angular Material
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

@Component({
  selector: 'app-task-details',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  templateUrl: './task-details.component.html',
  styleUrls: ['./task-details.component.scss']
})
export class TaskDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private taskService = inject(TaskService);
  private snackBar = inject(MatSnackBar);

  isLoading = signal(true);
  task = signal<Task | null>(null);
  isDeleting = signal(false);

  ngOnInit() {
    this.route.params.subscribe(params => {
      const id = params['id'];
      if (id) {
        this.loadTask(id);
      } else {
        this.router.navigate(['/tasks']);
      }
    });
  }

  loadTask(id: string) {
    this.isLoading.set(true);
    this.taskService.getTaskById(id).subscribe({
      next: (res) => {
        this.task.set(res.data);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.snackBar.open('Failed to load task details.', 'Close', { duration: 3000 });
        this.router.navigate(['/tasks']);
      }
    });
  }

  toggleTaskCompletion() {
    const currentTask = this.task();
    if (!currentTask || !currentTask._id) return;

    const newStatus = currentTask.status === 'Completed' ? 'Pending' : 'Completed';
    this.taskService.updateTask(currentTask._id, { status: newStatus }).subscribe({
      next: (res) => {
        this.task.set(res.data);
        this.snackBar.open(
          newStatus === 'Completed' ? 'Task checked off!' : 'Task re-opened.',
          'Dismiss',
          { duration: 2500 }
        );
      },
      error: () => {
        this.snackBar.open('Failed to update task status.', 'Close', { duration: 3000 });
      }
    });
  }

  deleteTask() {
    const currentTask = this.task();
    if (!currentTask || !currentTask._id) return;

    if (confirm('Are you sure you want to delete this task?')) {
      this.isDeleting.set(true);
      this.taskService.deleteTask(currentTask._id).subscribe({
        next: () => {
          this.isDeleting.set(false);
          this.snackBar.open('Task deleted.', 'Dismiss', { duration: 2500 });
          this.router.navigate(['/tasks']);
        },
        error: () => {
          this.isDeleting.set(false);
          this.snackBar.open('Failed to delete task.', 'Close', { duration: 3000 });
        }
      });
    }
  }
}
