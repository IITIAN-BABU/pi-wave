import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    'AIzaSyBhovH4sDV8UYlAWU90WDGZCoZAvz_K2zE',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'pi-wave.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'pi-wave',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    'pi-wave.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '867426532402',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    '1:867426532402:web:de7e98636afeb6f1af102b',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
