import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AIService } from './ai.service';
import { TaskService, Task } from '../task/task.service';

// Angular Material
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDividerModule } from '@angular/material/divider';

@Component({
  selector: 'app-ai',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatDividerModule
  ],
  templateUrl: './ai.component.html',
  styleUrls: ['./ai.component.scss']
})
export class AiComponent implements OnInit {
  private fb = inject(FormBuilder);
  private aiService = inject(AIService);
  private taskService = inject(TaskService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  aiForm: FormGroup = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['']
  });

  isAnalyzing = signal(false);
  isSavingTask = signal(false);
  
  // Custom analysis results
  analysisResult = signal<{
    priority: 'Low' | 'Medium' | 'High';
    suggestion: string;
    subtasks: string[];
  } | null>(null);

  // Existing tasks needing AI suggestion
  tasksWithoutAI = signal<Task[]>([]);
  isLoadingTasks = signal(true);

  ngOnInit() {
    this.fetchTasksWithoutAI();
  }

  fetchTasksWithoutAI() {
    this.isLoadingTasks.set(true);
    // Fetch all pending/in-progress tasks to check for missing AI suggestions
    this.taskService.getTasks({ limit: 100 }).subscribe({
      next: (res) => {
        // Filter out completed tasks and tasks that already have suggestions
        const filtered = res.data.filter(t => t.status !== 'Completed' && !t.aiSuggestion);
        this.tasksWithoutAI.set(filtered);
        this.isLoadingTasks.set(false);
      },
      error: () => {
        this.isLoadingTasks.set(false);
      }
    });
  }

  analyzeCustomTask() {
    if (this.aiForm.invalid) {
      return;
    }

    this.isAnalyzing.set(true);
    const { title, description } = this.aiForm.value;

    this.aiService.generateSuggestion(title, description).subscribe({
      next: (res) => {
        this.isAnalyzing.set(false);
        if (res.success && res.data) {
          this.analysisResult.set(res.data);
          this.snackBar.open('AI Task Blueprint generated successfully!', 'Dismiss', {
            duration: 3000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
        }
      },
      error: (err) => {
        this.isAnalyzing.set(false);
        const errMsg = err.error?.message || 'Failed to generate blueprints.';
        this.snackBar.open(errMsg, 'Close', { duration: 3000 });
      }
    });
  }

  // Quickly convert the custom generated blueprint into an active task
  saveAsActiveTask() {
    const result = this.analysisResult();
    if (!result) return;

    this.isSavingTask.set(true);
    const { title, description } = this.aiForm.value;

    const taskPayload: Task = {
      title,
      description,
      status: 'Pending',
      priority: result.priority,
      category: 'General',
      aiSuggestion: {
        priority: result.priority,
        suggestion: result.suggestion,
        subtasks: result.subtasks,
        generatedAt: new Date().toISOString()
      }
    };

    this.taskService.createTask(taskPayload).subscribe({
      next: () => {
        this.isSavingTask.set(false);
        this.snackBar.open('Saved blueprint as active workspace task!', 'Dismiss', {
          duration: 3000,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
        this.router.navigate(['/tasks']);
      },
      error: () => {
        this.isSavingTask.set(false);
        this.snackBar.open('Failed to convert blueprint to task.', 'Close', { duration: 3000 });
      }
    });
  }

  // Run AI analysis for an existing task that doesn't have suggestions yet
  optimizeExistingTask(task: Task) {
    if (!task._id) return;

    this.snackBar.open(`Analyzing task: "${task.title}"...`, 'Close', { duration: 2000 });

    this.aiService.generateSuggestion(task.title, task.description).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const updatedPayload = {
            aiSuggestion: {
              priority: res.data.priority,
              suggestion: res.data.suggestion,
              subtasks: res.data.subtasks,
              generatedAt: new Date().toISOString()
            },
            priority: res.data.priority // Update priority level to AI recommendation
          };

          this.taskService.updateTask(task._id!, updatedPayload).subscribe({
            next: () => {
              this.snackBar.open(`Optimized "${task.title}" with AI suggestions!`, 'Dismiss', {
                duration: 3000,
                horizontalPosition: 'end',
                verticalPosition: 'top'
              });
              this.fetchTasksWithoutAI(); // Reload list
            }
          });
        }
      },
      error: () => {
        this.snackBar.open('Failed to optimize task.', 'Close', { duration: 3000 });
      }
    });
  }
}
