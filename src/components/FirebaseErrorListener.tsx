'use client';
import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export function FirebaseErrorListener() {
  useEffect(() => {
    const handlePermissionError = (error: Error) => {
      // This will be caught by the Next.js error overlay in development
      // to provide a rich debugging experience.
      if (error instanceof FirestorePermissionError) {
          setTimeout(() => {
            throw error;
          }, 0)
      }
    };

    const unsubscribe = errorEmitter.on('permission-error', handlePermissionError);

    return () => {
      unsubscribe();
    };
  }, []);

  return null;
}
