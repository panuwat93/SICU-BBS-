import { initializeApp, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';
import { getDatabase, Database } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyDHu8oPY5M5EaTbQHjjzwOxbM_cVwz4QUU",
  authDomain: "sicu-bbs-smpk.firebaseapp.com",
  projectId: "sicu-bbs-smpk",
  storageBucket: "sicu-bbs-smpk.firebaseapp.com",
  messagingSenderId: "675303290982",
  appId: "1:675303290982:web:02f372276de1e7ec9495a7",
  databaseURL: "https://sicu-bbs-smpk-default-rtdb.asia-southeast1.firebasedatabase.app"
};

console.log('Initializing Firebase with config:', firebaseConfig);

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let realtimeDb: Database;

try {
  app = initializeApp(firebaseConfig);
  console.log('Firebase app initialized successfully');
  
  // Initialize Firebase services
  auth = getAuth(app);
  db = getFirestore(app);
  realtimeDb = getDatabase(app);
  
  console.log('Firebase services initialized successfully');
} catch (error) {
  console.error('Error initializing Firebase:', error);
  throw error;
}

export { auth, db, realtimeDb };
export default app;
