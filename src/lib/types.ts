import type { Timestamp } from 'firebase/firestore';

export interface Student {
  id: string;
  name: string;
}

export interface Subject {
  id: string;
  name: string;
  createdAt: Timestamp;
  topicCount: number;
  completedTopicCount: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export interface Topic {
  id: string;
  subjectId: string;
  name: string;
  completed: boolean;
  createdAt: Timestamp;
  completedAt: Timestamp | null;
}

export interface Todo {
  id: string;
  task: string;
  deadline: Timestamp;
  completed: boolean;
  createdAt: Timestamp;
  priority: 'Low' | 'Medium' | 'High';
}

export interface StudyDay {
  date: string;
  topics: string[];
  estimatedHours: number;
}

export interface StudySchedule {
  schedule: StudyDay[];
  createdAt: Timestamp;
  subjectId: string;
}
