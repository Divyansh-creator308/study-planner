import type { Timestamp } from 'firebase/firestore';

export interface Student {
  id: string;
  name: string;
}

export interface Subject {
  id: string;
  name: string;
  createdAt: Timestamp;
  chapterCount: number;
  completedChapterCount: number;
}

export type ChapterStatus = 'Not Started' | 'In Progress' | 'Completed';
export type ChapterPriority = 'Low' | 'Medium' | 'High';
export type ChapterDifficulty = 'Easy' | 'Medium' | 'Hard';


export interface Chapter {
  id: string;
  subjectId: string;
  name: string;
  status: ChapterStatus;
  priority: ChapterPriority;
  difficulty: ChapterDifficulty;
  revisionCount: number;
  lastStudied: Timestamp | null;
  createdAt: Timestamp;
}
