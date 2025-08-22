import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { 
  registerUser, 
  loginUser, 
  logoutUser, 
  onAuthStateChange, 
  getCurrentUser,
  UserData 
} from '../firebase/authService';
import { db } from '../firebase/config';

export interface User {
  uid: string;
  username: string;
  ward: string;
  role: 'admin' | 'user';
  createdAt: Date;
  lastLoginAt?: Date;
}

interface AuthContextType {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, ward: string, password: string, role: 'admin' | 'user') => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  checkUsernameExists: (username: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // ตั้งค่า Firebase Auth State Listener
    let unsubscribe: (() => void) | undefined;
    
    try {
      unsubscribe = onAuthStateChange(async (firebaseUser) => {
        console.log('Auth state changed:', firebaseUser ? 'User logged in' : 'No user');
        setFirebaseUser(firebaseUser);
        
        if (firebaseUser) {
          // ถ้ามี Firebase User ให้ดึงข้อมูลจาก Firestore
          try {
            const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
            if (userDoc.exists()) {
              const userData = userDoc.data() as UserData;
              setUser(userData);
              setIsAuthenticated(true);
              localStorage.setItem('icu-user', JSON.stringify(userData));
            }
          } catch (error) {
            console.error('Error loading user data from Firestore:', error);
            // Fallback to localStorage
            try {
              const savedUser = localStorage.getItem('icu-user');
              if (savedUser) {
                const userData = JSON.parse(savedUser);
                setUser(userData);
                setIsAuthenticated(true);
              }
            } catch (localError) {
              console.error('Error loading user data from localStorage:', localError);
            }
          }
        } else {
          // ถ้าไม่มี Firebase User ให้ล้างข้อมูล
          setUser(null);
          setIsAuthenticated(false);
          localStorage.removeItem('icu-user');
        }
        
        setIsLoading(false);
      });
    } catch (error) {
      console.error('Error setting up auth state listener:', error);
      setIsLoading(false);
    }

    // Cleanup function
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  useEffect(() => {
    if (user) {
      localStorage.setItem('icu-user', JSON.stringify(user));
      setIsAuthenticated(true);
    } else {
      localStorage.removeItem('icu-user');
      setIsAuthenticated(false);
    }
  }, [user]);

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      console.log('Attempting login for username:', username);
      const result = await loginUser(username, password);
      
      if (result.success && result.user) {
        console.log('Login successful:', result.user);
        // รอให้ state อัปเดตก่อน
        await new Promise(resolve => setTimeout(resolve, 100));
        setUser(result.user);
        return true;
      } else {
        console.error('Login failed:', result.error);
        return false;
      }
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const register = async (username: string, ward: string, password: string, role: 'admin' | 'user'): Promise<boolean> => {
    try {
      console.log('Attempting registration for username:', username, 'role:', role);
      const result = await registerUser(username, ward, password, role);
      
      if (result.success && result.user) {
        console.log('Registration successful:', result.user);
        setUser(result.user);
        return true;
      } else {
        console.error('Registration failed:', result.error);
        return false;
      }
    } catch (error) {
      console.error('Registration error:', error);
      return false;
    }
  };

  const logout = async () => {
    try {
      console.log('Logging out user');
      await logoutUser();
      setUser(null);
      setFirebaseUser(null);
      setIsAuthenticated(false);
      console.log('Logout successful');
    } catch (error) {
      console.error('Logout error:', error);
      // แม้จะ error ก็ให้ล้างข้อมูล local
      setUser(null);
      setFirebaseUser(null);
      setIsAuthenticated(false);
    }
  };

  const checkUsernameExists = async (username: string): Promise<boolean> => {
    try {
      // ตรวจสอบใน Firestore ว่ามี username นี้อยู่หรือไม่
      // สำหรับตอนนี้ให้ return false (ไม่มี username ซ้ำ)
      // ในอนาคตจะเพิ่มการตรวจสอบจาก Firestore
      return false;
    } catch (error) {
      console.error('Check username error:', error);
      return false;
    }
  };

  const value: AuthContextType = {
    user,
    firebaseUser,
    login,
    register,
    logout,
    isAuthenticated,
    isLoading,
    checkUsernameExists
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
