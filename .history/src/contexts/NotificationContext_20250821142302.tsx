import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { useBookingContext } from './BookingContext';
import { 
  Notification, 
  getUserNotifications, 
  getAdminNotifications,
  markNotificationAsRead,
  deleteNotification,
  onUserNotificationsChange,
  onAdminNotificationsChange,
  createNotificationForBooking
} from '../firebase/notificationService';

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => Promise<void>;
  removeNotification: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasInitialized, setHasInitialized] = useState(false); // เพิ่ม state นี้
  
  const { user } = useAuth();
  const { allBookings } = useBookingContext();

  // เล่นเสียงแจ้งเตือน
  const playNotificationSound = (soundFile: string) => {
    try {
      const audio = new Audio(`/${soundFile}`);
      audio.volume = 0.7; // ปรับระดับเสียง
      audio.play().catch(console.error);
    } catch (error) {
      console.error('Error playing notification sound:', error);
    }
  };

  // ตรวจสอบและสร้างการแจ้งเตือนใหม่
  const checkAndCreateNotifications = async () => {
    if (!user || hasInitialized) return; // เพิ่มการตรวจสอบ hasInitialized

    try {
      console.log('Checking notifications for user:', user.role);
      console.log('Total bookings:', allBookings.length);
      
      // สำหรับ Admin: ตรวจสอบการจองใหม่
      if (user.role === 'admin') {
        const newBookings = allBookings.filter(booking => 
          booking.status === 'pending'
        );
        
        console.log('New pending bookings for admin:', newBookings.length);
        console.log('Pending bookings:', newBookings.map(b => ({ id: b.id, patientName: b.patientName, ward: b.ward })));

        for (const booking of newBookings) {
          // ตรวจสอบว่าเคยแจ้งเตือนแล้วหรือไม่
          const alreadyNotified = notifications.some(n => 
            n.bookingId === booking.id && n.type === 'new-booking'
          );
          
          if (!alreadyNotified) {
            console.log('Creating notification for booking:', booking.id, booking.patientName);
            await createNotificationForBooking(
              booking.id,
              'admin', // admin จะได้รับทุกการแจ้งเตือน
              'new-booking',
              '🏥 การจองเตียงใหม่',
              `ผู้ป่วย: ${booking.patientName} จาก ${booking.ward}`
            );
          } else {
            console.log('Already notified for booking:', booking.id);
          }
        }
      }

      // สำหรับ User: ตรวจสอบการยืนยันและมอบเตียง
      if (user.role === 'user') {
        const userBookings = allBookings.filter(booking => 
          booking.userId === user.uid
        );
        
        console.log('User bookings:', userBookings.length);
        console.log('User bookings statuses:', userBookings.map(b => ({ id: b.id, status: b.status, patientName: b.patientName })));

        for (const booking of userBookings) {
          // ตรวจสอบการยืนยัน
          if (booking.status === 'confirmed') {
            const alreadyNotified = notifications.some(n => 
              n.bookingId === booking.id && n.type === 'booking-confirmed'
            );
            
            if (!alreadyNotified) {
              console.log('Creating confirmed notification for user:', booking.id);
              await createNotificationForBooking(
                booking.id,
                user.uid,
                'booking-confirmed',
                '✅ การจองได้รับการยืนยัน',
                `การจองเตียงของคุณได้รับการยืนยันแล้ว`
              );
            }
          }

          // ตรวจสอบการมอบเตียง
          if (booking.status === 'bed-assigned' && booking.bedCard) {
            const bedType = booking.bedCard.startsWith('SICU1') ? 'bed-assigned-sicu1' : 'bed-assigned-sicu2';
            const message = `คุณได้รับเตียง ${booking.bedCard} แล้ว กรุณาติดต่อพยาบาล`;
            
            const alreadyNotified = notifications.some(n => 
              n.bookingId === booking.id && n.type === bedType
            );
            
            if (!alreadyNotified) {
              console.log('Creating bed assigned notification for user:', booking.id, bedType);
              await createNotificationForBooking(
                booking.id,
                user.uid,
                bedType,
                '🛏️ ได้รับมอบเตียงแล้ว',
                message
              );
            }
          }
        }
      }
      
      // ทำเครื่องหมายว่าได้ initialize แล้ว
      setHasInitialized(true);
      console.log('Notifications initialized successfully');
    } catch (error) {
      console.error('Error checking notifications:', error);
    }
  };

  // กรองการแจ้งเตือนที่ยังไม่ได้อ่าน
  const unreadNotifications = notifications.filter(n => !n.isRead);

  // โหลดการแจ้งเตือนเริ่มต้น
  useEffect(() => {
    const loadInitialNotifications = async () => {
      if (!user) return;

      try {
        setIsLoading(true);
        setError(null);

        // ไม่โหลดการแจ้งเตือนเก่าเมื่อรีเฟรชหน้า
        // รอให้มีการแจ้งเตือนใหม่ผ่าน real-time listener เท่านั้น
        setNotifications([]);
        
        console.log('Skipping initial notification load to prevent showing old notifications');
      } catch (error) {
        console.error('Error loading notifications:', error);
        setError('ไม่สามารถโหลดการแจ้งเตือนได้');
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialNotifications();
  }, [user]);

  // ตั้งค่า real-time listener
  useEffect(() => {
    if (!user) return;

    let unsubscribe: (() => void) | undefined;

    try {
      if (user.role === 'admin') {
        unsubscribe = onAdminNotificationsChange((updatedNotifications) => {
          console.log('Admin notifications updated:', updatedNotifications.length);
          
          // Admin เห็นเฉพาะการแจ้งเตือนที่เกี่ยวข้องกับ Admin เท่านั้น
          const adminNotifications = updatedNotifications.filter(n => 
            n.type === 'new-booking' // Admin เห็นเฉพาะการจองใหม่
          );
          
          console.log('Filtered admin notifications:', adminNotifications.length);
          
          // กรองเฉพาะการแจ้งเตือนที่ยังไม่ได้อ่าน
          const unreadNotifications = adminNotifications.filter(n => !n.isRead);
          
          // ไม่แสดงการแจ้งเตือนเก่าที่มีอยู่แล้วใน Firebase
          // แสดงเฉพาะการแจ้งเตือนใหม่ที่เพิ่งสร้าง
          const newNotifications = unreadNotifications.filter(n => {
            const now = new Date();
            const notificationTime = n.createdAt;
            const timeDiff = now.getTime() - notificationTime.getTime();
            // แสดงเฉพาะการแจ้งเตือนที่สร้างใน 30 วินาทีที่ผ่านมา (ลดจาก 1 นาที)
            return timeDiff < 30 * 1000;
          });
          
          // ตรวจสอบว่าเป็นการแจ้งเตือนใหม่จริงๆ หรือไม่
          if (newNotifications.length > 0) {
            console.log('New admin notifications found:', newNotifications.length);
            // ตรวจสอบว่าเป็นการแจ้งเตือนใหม่ที่ยังไม่เคยแสดง
            const currentNotificationIds = notifications.map(n => n.id);
            const trulyNewNotifications = newNotifications.filter(n => !currentNotificationIds.includes(n.id));
            
            if (trulyNewNotifications.length > 0) {
              console.log('Truly new admin notifications:', trulyNewNotifications.length);
              // ตรวจสอบว่า notification มี id หรือไม่
              const validNotifications = trulyNewNotifications.filter(n => n.id);
              if (validNotifications.length > 0) {
                console.log('Valid admin notifications with ID:', validNotifications.length);
                // ตรวจสอบว่าเป็นการแจ้งเตือนใหม่ที่ยังไม่เคยแสดงในระบบ
                const uniqueNotifications = validNotifications.filter(n => {
                  // ตรวจสอบว่าเคยแสดงการแจ้งเตือนสำหรับ bookingId และ type นี้แล้วหรือไม่
                  return !notifications.some(existing => 
                    existing.bookingId === n.bookingId && 
                    existing.type === n.type
                  );
                });
                
                if (uniqueNotifications.length > 0) {
                  console.log('Unique new admin notifications:', uniqueNotifications.length);
                  setNotifications(prev => [...prev, ...uniqueNotifications]); // ใช้ functional update
                } else {
                  console.log('All admin notifications already shown for these bookings, skipping');
                }
              } else {
                console.warn('All admin notifications missing ID, skipping');
              }
            } else {
              console.log('All admin notifications already shown, keeping current state');
            }
          } else {
            console.log('No new admin notifications, keeping current state');
          }
        });
      } else {
        console.log('Setting up user notifications listener for user:', user.uid);
        unsubscribe = onUserNotificationsChange(user.uid, (updatedNotifications) => {
          console.log('User notifications updated:', updatedNotifications.length);
          console.log('User notifications data:', updatedNotifications);
          
          // กรองเฉพาะการแจ้งเตือนที่ยังไม่ได้อ่าน
          const unreadNotifications = updatedNotifications.filter(n => !n.isRead);
          console.log('Unread notifications:', unreadNotifications.length);
          
          // ไม่แสดงการแจ้งเตือนเก่าที่มีอยู่แล้วใน Firebase
          // แสดงเฉพาะการแจ้งเตือนใหม่ที่เพิ่งสร้าง
          const newNotifications = unreadNotifications.filter(n => {
            const now = new Date();
            const notificationTime = n.createdAt;
            const timeDiff = now.getTime() - notificationTime.getTime();
            // แสดงเฉพาะการแจ้งเตือนที่สร้างใน 30 วินาทีที่ผ่านมา (ลดจาก 1 นาที)
            return timeDiff < 30 * 1000;
          });
          console.log('New notifications (within 30 seconds):', newNotifications.length);
          
          // ตรวจสอบว่าเป็นการแจ้งเตือนใหม่จริงๆ หรือไม่
          if (newNotifications.length > 0) {
            console.log('New notifications found:', newNotifications.length);
            // ตรวจสอบว่าเป็นการแจ้งเตือนใหม่ที่ยังไม่เคยแสดง
            const currentNotificationIds = notifications.map(n => n.id);
            const trulyNewNotifications = newNotifications.filter(n => !currentNotificationIds.includes(n.id));
            
            if (trulyNewNotifications.length > 0) {
              console.log('Truly new notifications:', trulyNewNotifications.length);
              // ตรวจสอบว่า notification มี id หรือไม่
              const validNotifications = trulyNewNotifications.filter(n => n.id);
              if (validNotifications.length > 0) {
                console.log('Valid notifications with ID:', validNotifications.length);
                // ตรวจสอบว่าเป็นการแจ้งเตือนใหม่ที่ยังไม่เคยแสดงในระบบ
                const uniqueNotifications = validNotifications.filter(n => {
                  // ตรวจสอบว่าเคยแสดงการแจ้งเตือนสำหรับ bookingId และ type นี้แล้วหรือไม่
                  return !notifications.some(existing => 
                    existing.bookingId === n.bookingId && 
                    existing.type === n.type
                  );
                });
                
                if (uniqueNotifications.length > 0) {
                  console.log('Unique new notifications:', uniqueNotifications.length);
                  setNotifications(prev => [...prev, ...uniqueNotifications]); // ใช้ functional update
                } else {
                  console.log('All notifications already shown for these bookings, skipping');
                }
              } else {
                console.warn('All notifications missing ID, skipping');
              }
            } else {
              console.log('All notifications already shown, keeping current state');
            }
          } else {
            console.log('No new notifications, keeping current state');
          }
        });
      }
    } catch (error) {
      console.error('Error setting up notifications listener:', error);
      setError('ไม่สามารถเชื่อมต่อการแจ้งเตือนแบบ real-time ได้');
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [user]); // ลบ notifications ออกเพื่อป้องกัน infinite loop

  // ตรวจสอบการแจ้งเตือนใหม่เมื่อข้อมูลการจองเปลี่ยน
  useEffect(() => {
    if (user && allBookings.length > 0 && !hasInitialized) {
      console.log('Bookings changed, checking notifications...');
      // เรียกใช้เพียงครั้งเดียวเมื่อ component โหลด
      console.log('Initial load - checking for notifications...');
      checkAndCreateNotifications();
    }
  }, [allBookings, user, hasInitialized]); // เพิ่ม hasInitialized เข้าไป

  // ทำเครื่องหมายว่าอ่านแล้ว
  const markAsRead = async (id: string) => {
    try {
      console.log('Marking notification as read in context:', id);
      const success = await markNotificationAsRead(id);
      if (success) {
        setNotifications(prev => {
          // ลบการแจ้งเตือนที่อ่านแล้วออกจาก state
          const filtered = prev.filter(n => n.id !== id);
          console.log('Removed notification from state after mark as read, remaining:', filtered.length);
          return filtered;
        });
        console.log('Notification marked as read and removed from state successfully');
      } else {
        console.error('Failed to mark notification as read in Firebase');
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // ลบการแจ้งเตือน
  const removeNotification = async (id: string) => {
    try {
      const success = await deleteNotification(id);
      if (success) {
        setNotifications(prev => prev.filter(n => n.id !== id));
      }
    } catch (error) {
      console.error('Error removing notification:', error);
    }
  };

  // ลบการแจ้งเตือนทั้งหมด
  const clearAll = async () => {
    try {
      for (const notification of notifications) {
        await deleteNotification(notification.id);
      }
      setNotifications([]);
    } catch (error) {
      console.error('Error clearing all notifications:', error);
    }
  };

  // คำนวณจำนวนการแจ้งเตือนที่ยังไม่ได้อ่าน
  const unreadCount = notifications.filter(n => !n.isRead).length;

  const value: NotificationContextType = {
    notifications: unreadNotifications, // ส่งเฉพาะการแจ้งเตือนที่ยังไม่ได้อ่าน
    unreadCount,
    markAsRead,
    removeNotification,
    clearAll,
    isLoading,
    error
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
