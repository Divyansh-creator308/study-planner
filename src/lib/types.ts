import type { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export interface Subject {
  id: string;
  userId: string;
  name: string;
  createdAt: Timestamp;
  topicCount: number;
  completedTopicCount: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export interface Topic {
  id: string;
  userId: string;
  subjectId: string;
  name: string;
  completed: boolean;
  createdAt: Timestamp;
  completedAt: Timestamp | null;
}

export interface Todo {
  id: string;
  userId:string;
  task: string;
  deadline: Timestamp;
  completed: boolean;
  createdAt: Timestamp;
}

export interface StudyDay {
  date: string;
  topics: string[];
  estimatedHours: number;
}

export interface StudySchedule {
  id: string; // userId
  schedule: StudyDay[];
  createdAt: Timestamp;
  examDate: string;
}
