export enum Quadrant {
  Q1 = 'Do', // Urgent & Important
  Q2 = 'Schedule', // Not Urgent & Important
  Q3 = 'Delegate', // Urgent & Not Important
  Q4 = 'Eliminate', // Not Urgent & Not Important
}

export type TaskStatus = 'Todo' | 'InProgress' | 'Done' | 'Cancelled';
export type PriorityLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export interface Subtask {
  id: string;
  title: string;
  isCompleted: boolean;
  dueDate?: string; // ISO Date string
}

export interface Task {
  id: string;
  title: string;
  description: string;
  quadrant: Quadrant;
  dueDate?: string; // ISO Date string
  durationMinutes: number; // Estimated time to complete
  actualDurationMinutes?: number; // Time actually spent
  status: TaskStatus;
  project: string;
  category: string;
  tags: string[]; // Work, Personal, etc.
  
  // New Scoring Fields
  goalAlignment: number; // 1-5
  taskValue: number; // 1-5
  timeFactor: number; // 1-5
  dependency: number; // 1-5
  priorityScore: number; // 0-20
  priority: PriorityLevel;

  subtasks: Subtask[];
  createdAt: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  startTime: string; // ISO Date string
  endTime: string; // ISO Date string
  isMeeting: boolean; // Differentiates fixed meetings from flexible tasks
}

export interface ScheduleItem {
  time: string;
  taskId?: string; // Link back to actual task
  taskTitle: string;
  type: 'meeting' | 'task' | 'break' | 'review' | 'admin';
  duration: number; // minutes
  quadrant?: Quadrant;
}

export interface AIGeneratedSchedule {
  schedule: ScheduleItem[];
  rationale: string;
}

// Gamification Types
export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string; // Icon name
  unlocked: boolean;
  condition: (stats: UserStats) => boolean;
}

export interface UserStats {
  level: number;
  currentXP: number;
  nextLevelXP: number;
  totalTasksCompleted: number;
  streakDays: number;
  lastTaskDate: string | null;
  badges: string[]; // IDs of unlocked badges
}