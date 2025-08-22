import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User as FirebaseUser,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './config';

export interface UserData {
  uid: string;
  username: string;
  ward: string;
  role: 'admin' | 'user';
  createdAt: Date;
  lastLoginAt?: Date;
}

// สร้าง email จาก username (Firebase Auth ต้องการ email)
const createEmailFromUsername = (username: string): string => {
  return `${username}@icu-booking.local`;
};

// สร้าง username จาก email
const createUsernameFromEmail = (email: string): string => {
  return email.split('@')[0];
};

// ลงทะเบียนผู้ใช้ใหม่
export const registerUser = async (
  username: string,
  ward: string,
  password: string,
  role: 'admin' | 'user'
): Promise<{ success: boolean; error?: string; user?: UserData }> => {
  try {
    // สร้าง email จาก username
    const email = createEmailFromUsername(username);
    
    // สร้างผู้ใช้ใน Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    
    // อัปเดต displayName ใน Firebase Auth
    await updateProfile(firebaseUser, {
      displayName: username
    });
    
    // สร้างข้อมูลผู้ใช้ใน Firestore
    const userData: UserData = {
      uid: firebaseUser.uid,
      username,
      ward,
      role,
      createdAt: new Date(),
      lastLoginAt: new Date()
    };
    
    // บันทึกลง Firestore
    await setDoc(doc(db, 'users', firebaseUser.uid), {
      ...userData,
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp()
    });
    
    return { success: true, user: userData };
  } catch (error: any) {
    console.error('Registration error:', error);
    
    // จัดการ error codes
    let errorMessage = 'เกิดข้อผิดพลาดในการสมัครสมาชิก';
    
    switch (error.code) {
      case 'auth/email-already-in-use':
        errorMessage = 'ชื่อผู้ใช้นี้มีอยู่ในระบบแล้ว กรุณาเลือกชื่อผู้ใช้อื่น';
        break;
      case 'auth/weak-password':
        errorMessage = 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
        break;
      case 'auth/invalid-email':
        errorMessage = 'ชื่อผู้ใช้ไม่ถูกต้อง';
        break;
      default:
        errorMessage = error.message || errorMessage;
    }
    
    return { success: false, error: errorMessage };
  }
};

// เข้าสู่ระบบ
export const loginUser = async (
  username: string,
  password: string
): Promise<{ success: boolean; error?: string; user?: UserData }> => {
  try {
    // สร้าง email จาก username
    const email = createEmailFromUsername(username);
    
    // เข้าสู่ระบบด้วย Firebase Auth
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    
    // ดึงข้อมูลผู้ใช้จาก Firestore
    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
    
    if (!userDoc.exists()) {
      return { success: false, error: 'ไม่พบข้อมูลผู้ใช้' };
    }
    
    const userData = userDoc.data() as UserData;
    
    // อัปเดต lastLoginAt
    await setDoc(doc(db, 'users', firebaseUser.uid), {
      lastLoginAt: serverTimestamp()
    }, { merge: true });
    
    return { success: true, user: userData };
  } catch (error: any) {
    console.error('Login error:', error);
    
    let errorMessage = 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ';
    
    switch (error.code) {
      case 'auth/user-not-found':
        errorMessage = 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
        break;
      case 'auth/wrong-password':
        errorMessage = 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
        break;
      case 'auth/invalid-email':
        errorMessage = 'ชื่อผู้ใช้ไม่ถูกต้อง';
        break;
      default:
        errorMessage = error.message || errorMessage;
    }
    
    return { success: false, error: errorMessage };
  }
};

// ออกจากระบบ
export const logoutUser = async (): Promise<void> => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Logout error:', error);
  }
};

// ตรวจสอบสถานะการเข้าสู่ระบบ
export const onAuthStateChange = (callback: (user: FirebaseUser | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

// ดึงข้อมูลผู้ใช้ปัจจุบัน
export const getCurrentUser = (): FirebaseUser | null => {
  return auth.currentUser;
};
