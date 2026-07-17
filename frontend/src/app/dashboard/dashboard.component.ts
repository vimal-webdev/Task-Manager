import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TaskService, Task } from '../task/task.service';

// Angular Material
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

// Chart.js & ng2-charts
import { BaseChartDirective } from 'ng2-charts';
import { Chart, registerables, ChartConfiguration } from 'chart.js';
Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    BaseChartDirective
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  private taskService = inject(TaskService);

  isLoading = signal(true);
  tasks = signal<Task[]>([]);

  // Statistics
  totalTasks = signal(0);
  completedTasks = signal(0);
  pendingTasks = signal(0);
  inProgressTasks = signal(0);
  overdueTasks = signal(0);
  completionRate = signal(0);

  // Status Chart Configurations
  public statusChartType: ChartConfiguration['type'] = 'doughnut';
  public statusChartData: ChartConfiguration['data'] = {
    labels: ['Completed', 'Pending', 'In Progress', 'Overdue'],
    datasets: [{
      data: [0, 0, 0, 0],
      backgroundColor: ['#10b981', '#6366f1', '#f59e0b', '#ef4444'],
      hoverBackgroundColor: ['#0ea5e9', '#4f46e5', '#d97706', '#dc2626'],
      borderColor: 'transparent'
    }]
  };
  public statusChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#94a3b8',
          font: { family: 'Inter', size: 12 }
        }
      }
    }
  };

  // Priority Chart Configurations
  public priorityChartType: ChartConfiguration['type'] = 'bar';
  public priorityChartData: ChartConfiguration['data'] = {
    labels: ['Low', 'Medium', 'High'],
    datasets: [{
      label: 'Tasks Count',
      data: [0, 0, 0],
      backgroundColor: ['#94a3b8', '#a855f7', '#ef4444'],
      borderRadius: 6
    }]
  };
  public priorityChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#94a3b8' }
      },
      y: {
        grid: { color: 'rgba(148, 163, 184, 0.12)' },
        ticks: { color: '#94a3b8', stepSize: 1 }
      }
    }
  };

  ngOnInit() {
    this.fetchDashboardData();
  }

  fetchDashboardData() {
    this.isLoading.set(true);
    // Request a large page size to compute local stats
    this.taskService.getTasks({ page: 1, limit: 1000 }).subscribe({
      next: (res) => {
        this.tasks.set(res.data);
        this.calculateStats();
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  private calculateStats() {
    const list = this.tasks();
    const total = list.length;

    const completed = list.filter(t => t.status === 'Completed').length;
    const pending = list.filter(t => t.status === 'Pending').length;
    const progress = list.filter(t => t.status === 'In Progress').length;
    const overdue = list.filter(t => t.status === 'Overdue').length;

    const low = list.filter(t => t.priority === 'Low').length;
    const med = list.filter(t => t.priority === 'Medium').length;
    const high = list.filter(t => t.priority === 'High').length;

    this.totalTasks.set(total);
    this.completedTasks.set(completed);
    this.pendingTasks.set(pending);
    this.inProgressTasks.set(progress);
    this.overdueTasks.set(overdue);
    this.completionRate.set(total > 0 ? Math.round((completed / total) * 100) : 0);

    // Update charts data objects (to trigger repaint)
    this.statusChartData = {
      ...this.statusChartData,
      datasets: [{
        ...this.statusChartData.datasets[0],
        data: [completed, pending, progress, overdue]
      }]
    };

    this.priorityChartData = {
      ...this.priorityChartData,
      datasets: [{
        ...this.priorityChartData.datasets[0],
        data: [low, med, high]
      }]
    };
  }
}
