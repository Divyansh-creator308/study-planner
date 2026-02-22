'use client';

import { useState, useEffect, createContext, useContext, ReactNode, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { Student } from '@/lib/types';

interface StudentContextValue {
  student: Student | null;
  isLoading: boolean;
  login: (student: Student) => void;
  updateStudent: (studentData: Partial<Student>) => void;
  logout: () => void;
}

const StudentContext = createContext<StudentContextValue | null>(null);

export function StudentProvider({ children }: { children: ReactNode }) {
  const [student, setStudent] = useState<Student | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    try {
      const storedStudent = localStorage.getItem('student');
      if (storedStudent) {
        setStudent(JSON.parse(storedStudent));
      }
    } catch (error) {
      console.error("Failed to parse student data from localStorage", error);
      localStorage.removeItem('student');
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((studentData: Student) => {
    localStorage.setItem('student', JSON.stringify(studentData));
    setStudent(studentData);
    router.push('/dashboard');
  }, [router]);

  const updateStudent = useCallback((studentData: Partial<Student>) => {
    setStudent(prevStudent => {
      if (!prevStudent) return null;
      const newStudent = { ...prevStudent, ...studentData };
      localStorage.setItem('student', JSON.stringify(newStudent));
      return newStudent;
    });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('student');
    setStudent(null);
    router.push('/login');
  }, [router]);

  return (
    <StudentContext.Provider value={{ student, isLoading, login, logout, updateStudent }}>
      {children}
    </StudentContext.Provider>
  );
}

export const useStudent = () => {
  const context = useContext(StudentContext);
  if (!context) {
    throw new Error('useStudent must be used within a StudentProvider');
  }
  return context;
};
