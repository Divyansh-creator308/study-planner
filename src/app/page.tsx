"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStudent } from '@/hooks/use-student';
import Spinner from '@/components/Spinner';

export default function Home() {
  const { student, isLoading } = useStudent();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (student) {
        router.replace('/dashboard');
      } else {
        router.replace('/login');
      }
    }
  }, [student, isLoading, router]);

  return (
    <div className="flex h-screen items-center justify-center bg-background">
      <Spinner className="h-12 w-12" />
    </div>
  );
}
