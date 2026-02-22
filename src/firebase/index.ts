import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { firebaseConfig } from './config';

let firebaseApp: FirebaseApp | undefined;
let firestore: Firestore | undefined;

function initializeFirebase() {
  if (typeof window !== 'undefined' && !getApps().length) {
    if (firebaseConfig.apiKey) {
      firebaseApp = initializeApp(firebaseConfig);
      firestore = getFirestore(firebaseApp);
    } else {
      console.error("Firebase config is not set. Please check your environment variables.");
    }
  }
  return { firebaseApp, firestore };
}

// Export hooks and providers
export { initializeFirebase };
export * from './provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
