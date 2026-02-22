'use client';

import React, { ReactNode } from 'react';
import { initializeFirebase, FirebaseProvider } from '@/firebase';

export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  const firebaseInstances = initializeFirebase();

  // This check is to prevent rendering on the server where firebase won't be initialized
  if (!firebaseInstances.firebaseApp) {
    return <>{children}</>;
  }

  return (
    <FirebaseProvider value={firebaseInstances as any}>
      {children}
    </FirebaseProvider>
  );
}
