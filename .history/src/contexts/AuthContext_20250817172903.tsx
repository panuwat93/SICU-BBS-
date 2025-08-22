import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface User {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'user';
  ward?: string;
  createdAt: Date;
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, displayName: string, password: string, role: 'admin' | 'user') => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  checkUsernameExists: (username: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock users for development
const mockUsers: User[] = [
  {
    id: '1',
    username: 'admin',
    displayName: 'ผู้ดูแลระบบ',
    role: 'admin',
    ward: 'แผนกบริหาร',
    createdAt: new Date('2024-01-01')
  },
  {
    id: '2',
    username: 'user',
    displayName: 'ผู้ใช้งาน',
    role: 'user',
    ward: 'วอร์ด 1A',
    createdAt: new Date('2024-01-01')
  }
];

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem('icu-user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState(!!user);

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
    // Mock login logic
    const foundUser = mockUsers.find(u => u.username === username);
    
    if (foundUser && password === '123456') {
      setUser(foundUser);
      return true;
    }
    
    return false;
  };

  const register = async (username: string, displayName: string, password: string, role: 'admin' | 'user'): Promise<boolean> => {
    // ตรวจสอบ Username ซ้ำ
    const existingUser = mockUsers.find(u => u.username === username);
    
    if (existingUser) {
      return false; // Username already exists
    }

    // สร้าง User ใหม่
    const newUser: User = {
      id: Date.now().toString(),
      username,
      displayName,
      role,
      ward: role === 'admin' ? 'แผนกบริหาร' : 'วอร์ดทั่วไป',
      createdAt: new Date()
    };

    // เพิ่ม User ใหม่เข้าไปใน mockUsers
    mockUsers.push(newUser);
    
    // ตั้งค่า User ปัจจุบัน
    setUser(newUser);
    
    return true;
  };

  const logout = () => {
    setUser(null);
  };

  const checkUsernameExists = (username: string): boolean => {
    return mockUsers.some(u => u.username === username);
  };

  const value: AuthContextType = {
    user,
    login,
    register,
    logout,
    isAuthenticated,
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
