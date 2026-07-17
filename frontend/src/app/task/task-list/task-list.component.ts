import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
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
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatChipsModule,
    MatTooltipModule
  ],
  templateUrl: './task-list.component.html',
  styleUrls: ['./task-list.component.scss']
})
export class TaskListComponent implements OnInit {
  protected readonly Math = Math;
  private taskService = inject(TaskService);
  private snackBar = inject(MatSnackBar);

  isLoading = signal(true);
  tasks = signal<Task[]>([]);
  
  // Filter & Search states
  search = signal<string>('');
  categoryFilter = signal<string>('');
  priorityFilter = signal<string>('');
  statusFilter = signal<string>('');
  sortBy = signal<string>('createdAt');
  sortOrder = signal<'asc' | 'desc'>('desc');

  // Pagination states
  page = signal<number>(1);
  limit = signal<number>(10);
  totalPages = signal<number>(1);
  totalTasks = signal<number>(0);

  ngOnInit() {
    this.loadTasks();
  }

  loadTasks() {
    this.isLoading.set(true);

    const filters = {
      search: this.search(),
      category: this.categoryFilter(),
      priority: this.priorityFilter(),
      status: this.statusFilter(),
      sortBy: this.sortBy(),
      order: this.sortOrder(),
      page: this.page(),
      limit: this.limit()
    };

    this.taskService.getTasks(filters).subscribe({
      next: (res) => {
        this.tasks.set(res.data);
        this.totalPages.set(res.pagination.totalPages);
        this.totalTasks.set(res.pagination.totalTasks);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.snackBar.open('Failed to load tasks from server.', 'Close', { duration: 3000 });
      }
    });
  }

  // Trigger search on input change
  onSearchChange(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.search.set(value);
    this.page.set(1); // Reset page to 1
    this.loadTasks();
  }

  // Filter handlers
  onCategoryFilter(value: string) {
    this.categoryFilter.set(value);
    this.page.set(1);
    this.loadTasks();
  }

  onPriorityFilter(value: string) {
    this.priorityFilter.set(value);
    this.page.set(1);
    this.loadTasks();
  }

  onStatusFilter(value: string) {
    this.statusFilter.set(value);
    this.page.set(1);
    this.loadTasks();
  }

  onSortChange(value: string) {
    this.sortBy.set(value);
    this.loadTasks();
  }

  toggleSortOrder() {
    const nextOrder = this.sortOrder() === 'asc' ? 'desc' : 'asc';
    this.sortOrder.set(nextOrder);
    this.loadTasks();
  }

  // Pagination actions
  nextPage() {
    if (this.page() < this.totalPages()) {
      this.page.update(p => p + 1);
      this.loadTasks();
    }
  }

  prevPage() {
    if (this.page() > 1) {
      this.page.update(p => p - 1);
      this.loadTasks();
    }
  }

  // Quick action: Toggle task status (e.g. Pending -> Completed)
  toggleTaskCompletion(task: Task) {
    if (!task._id) return;

    const newStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    
    this.taskService.updateTask(task._id, { status: newStatus }).subscribe({
      next: (res) => {
        // Update item in local list
        this.tasks.update(list => list.map(item => item._id === task._id ? res.data : item));
        
        const msg = newStatus === 'Completed' 
          ? `Checked off "${task.title}"!`
          : `Re-opened "${task.title}".`;

        this.snackBar.open(msg, 'Dismiss', {
          duration: 2500,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
      },
      error: () => {
        this.snackBar.open('Failed to update task status.', 'Close', { duration: 3000 });
      }
    });
  }

  // Delete handler
  deleteTask(id: string) {
    if (confirm('Are you sure you want to delete this task?')) {
      this.taskService.deleteTask(id).subscribe({
        next: () => {
          this.snackBar.open('Task deleted.', 'Dismiss', { duration: 2500 });
          this.loadTasks(); // Reload current page
        },
        error: () => {
          this.snackBar.open('Failed to delete task.', 'Close', { duration: 3000 });
        }
      });
    }
  }
}
