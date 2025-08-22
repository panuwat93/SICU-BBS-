import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { notificationService, NotificationData, NotificationSound } from '../firebase/notificationService';

interface NotificationContextType {
  notifications: NotificationData[];
  unreadCount: number;
  currentNotification: NotificationData | null;
  showNotification: boolean;
  showNotificationPopup: (notification: NotificationData) => void;
  closeNotificationPopup: () => void;
  markAsRead: (notificationId: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  testSound: (soundKey: keyof NotificationSound) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};

interface NotificationProviderProps {
  children: ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [currentNotification, setCurrentNotification] = useState<NotificationData | null>(null);
  const [showNotification, setShowNotification] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // ฟังการแจ้งเตือนแบบ real-time
  useEffect(() => {
    // ตรวจสอบว่าผู้ใช้ล็อกอินแล้วและมีข้อมูลครบถ้วน
    if (!user || !user.uid || !user.role) {
      console.log('🚫 User not authenticated or missing user data, skipping notification setup');
      return;
    }

    const role = user.role;
    const userId = user.uid;

    console.log('✅ Setting up notification listener for authenticated user:', { userId, role });

    const unsubscribe = notificationService.listenToNotifications(
      userId,
      role,
      (newNotifications) => {
        console.log('📨 Received notifications:', newNotifications);
        
        // ตรวจสอบอีกครั้งว่าผู้ใช้ยังล็อกอินอยู่
        if (!user || !user.uid || !user.role) {
          console.log('🚫 User logged out during notification, ignoring');
          return;
        }
        
        setNotifications(newNotifications);
        
        // นับจำนวนการแจ้งเตือนที่ยังไม่ได้อ่าน
        const unread = newNotifications.filter(n => !n.isRead).length;
        setUnreadCount(unread);
        
        // แสดงการแจ้งเตือนใหม่ที่ยังไม่ได้อ่าน
        const unreadNotifications = newNotifications.filter(n => !n.isRead);
        if (unreadNotifications.length > 0) {
          // แสดงการแจ้งเตือนใหม่ล่าสุดที่ยังไม่ได้อ่าน
          const latestUnread = unreadNotifications[0];
          
          // ตรวจสอบว่าไม่ใช่การแจ้งเตือนที่แสดงไปแล้ว
          if (currentNotification?.id !== latestUnread.id) {
            console.log('🔔 Showing notification popup for unread notification:', latestUnread);
            showNotificationPopup(latestUnread);
          }
        }
      }
    );

    return () => {
      console.log('🧹 Cleaning up notification listener for user:', userId);
      unsubscribe();
    };
  }, [user, currentNotification]);

  // แสดง popup การแจ้งเตือน
  const showNotificationPopup = (notification: NotificationData) => {
    // ตรวจสอบว่าผู้ใช้ยังล็อกอินอยู่
    if (!user || !user.uid || !user.role) {
      console.log('🚫 Cannot show notification popup - user not authenticated');
      return;
    }
    
    // ตรวจสอบว่าการแจ้งเตือนนี้เป็นของผู้ใช้ที่ล็อกอินอยู่
    // สำหรับแอดมิน: ตรวจสอบทั้ง uid และ role
    // สำหรับ user: ตรวจสอบ uid เท่านั้น
    let shouldShow = false;
    
    if (user.role === 'admin') {
      // แอดมินสามารถรับการแจ้งเตือนที่ส่งไปยัง 'admin' หรือ uid ของตัวเอง
      shouldShow = notification.recipientId === 'admin' || notification.recipientId === user.uid;
      console.log('🔍 Admin notification check:', {
        userRole: user.role,
        userUid: user.uid,
        notificationRecipientId: notification.recipientId,
        shouldShow
      });
    } else {
      // User ธรรมดาตรวจสอบ uid เท่านั้น
      shouldShow = notification.recipientId === user.uid;
      console.log('🔍 User notification check:', {
        userRole: user.role,
        userUid: user.uid,
        notificationRecipientId: notification.recipientId,
        shouldShow
      });
    }
    
    if (!shouldShow) {
      console.log('🚫 Cannot show notification popup - notification does not belong to current user');
      return;
    }
    
    console.log('✅ Showing notification popup:', notification);
    setCurrentNotification(notification);
    setShowNotification(true);
  };

  // ปิด popup การแจ้งเตือน
  const closeNotificationPopup = () => {
    console.log('Closing notification popup');
    setShowNotification(false);
    setCurrentNotification(null);
  };

  // อัปเดตสถานะการอ่าน
  const markAsRead = async (notificationId: string) => {
    try {
      await notificationService.markAsRead(notificationId);
      
      // อัปเดตสถานะใน local state
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, isRead: true } : n
        )
      );
      
      // อัปเดตจำนวนการแจ้งเตือนที่ยังไม่ได้อ่าน
      setUnreadCount(prev => Math.max(0, prev - 1));
      
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // ล้างการแจ้งเตือนทั้งหมด
  const clearAllNotifications = async () => {
    if (!user) return;

    try {
      await notificationService.clearAllNotifications(user.uid, user.role);
      setNotifications([]);
      setUnreadCount(0);
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  };

  // ทดสอบเสียง
  const testSound = (soundKey: keyof NotificationSound) => {
    notificationService.testSound(soundKey);
  };

  const value: NotificationContextType = {
    notifications,
    unreadCount,
    currentNotification,
    showNotification,
    showNotificationPopup,
    closeNotificationPopup,
    markAsRead,
    clearAllNotifications,
    testSound
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};
