import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyDHu8oPY5M5EaTbQHjjzwOxbM_cVwz4QUU",
  authDomain: "sicu-bbs-smpk.firebaseapp.com",
  projectId: "sicu-bbs-smpk",
  storageBucket: "sicu-bbs-smpk.firebaseapp.com",
  messagingSenderId: "675303290982",
  appId: "1:675303290982:web:02f372276de1e7ec9495a7"
};

const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
