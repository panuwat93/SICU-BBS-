import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Booking } from '../types';
import { 
  getDismissedNotifications, 
  dismissBooking as dismissBookingService, 
  dismissConfirmation as dismissConfirmationService,
  clearAllNotifications as clearAllNotificationsService,
  onDismissedNotificationsChange
} from '../firebase/notificationService';

interface NotificationContextType {
  newBookings: Booking[];
  confirmedBookings: Booking[];
  dismissedBookings: Set<string>;
  dismissedConfirmations: Set<string>;
  addNewBooking: (booking: Booking) => void;
  addConfirmedBooking: (booking: Booking) => void;
  dismissBooking: (bookingId: string) => Promise<void>;
  dismissConfirmation: (bookingId: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  isLoading: boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [newBookings, setNewBookings] = useState<Booking[]>([]);
  const [confirmedBookings, setConfirmedBookings] = useState<Booking[]>([]);
  const [dismissedBookings, setDismissedBookings] = useState<Set<string>>(new Set());
  const [dismissedConfirmations, setDismissedConfirmations] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);

  // โหลดข้อมูลการปิดการแจ้งเตือนจาก Firebase เมื่อเริ่มต้น
  useEffect(() => {
    const loadDismissedNotifications = async () => {
      try {
        setIsLoading(true);
        // ใช้ user ID จาก localStorage หรือ session
        const savedUser = localStorage.getItem('icu-user');
        if (savedUser) {
          const userData = JSON.parse(savedUser);
          const dismissedData = await getDismissedNotifications(userData.uid);
          setDismissedBookings(dismissedData.dismissedBookings);
          setDismissedConfirmations(dismissedData.dismissedConfirmations);
        }
      } catch (error) {
        console.error('Error loading dismissed notifications from Firebase:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadDismissedNotifications();
  }, []);

  // ตั้งค่า real-time listener สำหรับการเปลี่ยนแปลงการปิดการแจ้งเตือน
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    
    try {
      const savedUser = localStorage.getItem('icu-user');
      if (savedUser) {
        const userData = JSON.parse(savedUser);
        unsubscribe = onDismissedNotificationsChange(userData.uid, (data) => {
          setDismissedBookings(data.dismissedBookings);
          setDismissedConfirmations(data.dismissedConfirmations);
        });
      }
    } catch (error) {
      console.error('Error setting up dismissed notifications listener:', error);
    }

    // Cleanup function
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  // เพิ่มการจองใหม่
  const addNewBooking = (booking: Booking) => {
    // ตรวจสอบว่าเป็นการจองใหม่และยังไม่เคยแจ้งเตือน
    if (booking.status === 'pending' && !dismissedBookings.has(booking.id)) {
      setNewBookings(prev => {
        // ตรวจสอบว่าไม่มีการจองซ้ำ
        const exists = prev.find(b => b.id === booking.id);
        if (!exists) {
          return [booking, ...prev];
        }
        return prev;
      });
    }
  };

  // ปิดการแจ้งเตือนการจอง
  const dismissBooking = async (bookingId: string) => {
    try {
      const savedUser = localStorage.getItem('icu-user');
      if (savedUser) {
        const userData = JSON.parse(savedUser);
        const success = await dismissBookingService(userData.uid, bookingId);
        
        if (success) {
          setDismissedBookings(prev => {
            const newSet = new Set(prev);
            newSet.add(bookingId);
            return newSet;
          });
          setNewBookings(prev => prev.filter(b => b.id !== bookingId));
        }
      }
    } catch (error) {
      console.error('Error dismissing booking:', error);
    }
  };

  // เพิ่มการจองที่ได้รับการยืนยัน
  const addConfirmedBooking = (booking: Booking) => {
    // ตรวจสอบว่าเป็นการจองที่ได้รับการยืนยันและยังไม่เคยแจ้งเตือน
    if (booking.status === 'confirmed' && !dismissedConfirmations.has(booking.id)) {
      setConfirmedBookings(prev => {
        // ตรวจสอบว่าไม่มีการจองซ้ำ
        const exists = prev.find(b => b.id === booking.id);
        if (!exists) {
          return [booking, ...prev];
        }
        return prev;
      });
    }
  };

  // ปิดการแจ้งเตือนการยืนยัน
  const dismissConfirmation = async (bookingId: string) => {
    try {
      const savedUser = localStorage.getItem('icu-user');
      if (savedUser) {
        const userData = JSON.parse(savedUser);
        const success = await dismissConfirmationService(userData.uid, bookingId);
        
        if (success) {
          setDismissedConfirmations(prev => {
            const newSet = new Set(prev);
            newSet.add(bookingId);
            return newSet;
          });
          setConfirmedBookings(prev => prev.filter(b => b.id !== bookingId));
        }
      }
    } catch (error) {
      console.error('Error dismissing confirmation:', error);
    }
  };

  // ล้างการแจ้งเตือนทั้งหมด
  const clearAllNotifications = async () => {
    try {
      const savedUser = localStorage.getItem('icu-user');
      if (savedUser) {
        const userData = JSON.parse(savedUser);
        const success = await clearAllNotificationsService(userData.uid);
        
        if (success) {
          setNewBookings([]);
          setConfirmedBookings([]);
          setDismissedBookings(new Set<string>());
          setDismissedConfirmations(new Set<string>());
        }
      }
    } catch (error) {
      console.error('Error clearing all notifications:', error);
    }
  };

  const value: NotificationContextType = {
    newBookings,
    confirmedBookings,
    dismissedBookings,
    dismissedConfirmations,
    addNewBooking,
    addConfirmedBooking,
    dismissBooking,
    dismissConfirmation,
    clearAllNotifications,
    isLoading
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};
