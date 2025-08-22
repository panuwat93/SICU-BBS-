import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  serverTimestamp,
  doc,
  updateDoc,
  onSnapshot
} from 'firebase/firestore';
import { db } from './config';

export interface Notification {
  id: string;
  userId: string;
  bookingId: string;
  type: 'new-booking' | 'booking-confirmed' | 'bed-assigned-sicu1' | 'bed-assigned-sicu2';
  title: string;
  message: string;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
  soundFile: string;
}

// สร้าง Notification ID ที่ unique
export const createNotificationId = (bookingId: string, type: string): string => {
  const timestamp = Date.now();
  return `${bookingId}-${type}-${timestamp}`;
};

// เพิ่มการแจ้งเตือนใหม่
export const addNotification = async (notification: Omit<Notification, 'id' | 'createdAt'>): Promise<string> => {
  try {
    const notificationId = createNotificationId(notification.bookingId, notification.type);
    
    const docRef = await addDoc(collection(db, 'notifications'), {
      ...notification,
      id: notificationId,
      createdAt: serverTimestamp()
    });
    
    console.log('Notification added successfully:', notificationId);
    return docRef.id;
  } catch (error) {
    console.error('Error adding notification:', error);
    throw error;
  }
};

// ตรวจสอบว่าเคยแจ้งเตือนแล้วหรือไม่
export const checkIfNotified = async (bookingId: string, type: string): Promise<boolean> => {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('bookingId', '==', bookingId),
      where('type', '==', type)
    );
    
    const snapshot = await getDocs(q);
    return !snapshot.empty; // ถ้ามีข้อมูล = เคยแจ้งเตือนแล้ว
  } catch (error) {
    console.error('Error checking notification:', error);
    return false;
  }
};

// ดึงการแจ้งเตือนของ User
export const getUserNotifications = async (userId: string): Promise<Notification[]> => {
  try {
    // ใช้ query แบบง่ายๆ โดยไม่ต้อง orderBy เพื่อหลีกเลี่ยง index error
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      limit(50)
    );
    
    const snapshot = await getDocs(q);
    const notifications: Notification[] = [];
    
    snapshot.forEach(doc => {
      const data = doc.data();
      notifications.push({
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        readAt: data.readAt?.toDate() || null
      } as Notification);
    });
    
    // เรียงลำดับใน JavaScript แทน
    return notifications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error getting user notifications:', error);
    return [];
  }
};

// ดึงการแจ้งเตือนของ Admin
export const getAdminNotifications = async (): Promise<Notification[]> => {
  try {
    // ใช้ query แบบง่ายๆ โดยไม่ต้อง orderBy เพื่อหลีกเลี่ยง index error
    const q = query(collection(db, 'notifications'), limit(50));
    
    const snapshot = await getDocs(q);
    const notifications: Notification[] = [];
    
    snapshot.forEach(doc => {
      const data = doc.data();
      notifications.push({
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        readAt: data.readAt?.toDate() || null
      } as Notification);
    });
    
    // เรียงลำดับใน JavaScript แทน
    return notifications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error getting admin notifications:', error);
    return [];
  }
};

// ทำเครื่องหมายว่าอ่านแล้ว
export const markNotificationAsRead = async (notificationId: string): Promise<boolean> => {
  try {
    const notificationRef = doc(db, 'notifications', notificationId);
    await updateDoc(notificationRef, {
      isRead: true,
      readAt: serverTimestamp()
    });
    
    console.log('Notification marked as read:', notificationId);
    return true;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return false;
  }
};

// ลบการแจ้งเตือน
export const deleteNotification = async (notificationId: string): Promise<boolean> => {
  try {
    const notificationRef = doc(db, 'notifications', notificationId);
    await updateDoc(notificationRef, {
      isRead: true,
      readAt: serverTimestamp()
    });
    
    console.log('Notification deleted:', notificationId);
    return true;
  } catch (error) {
    console.error('Error deleting notification:', error);
    return false;
  }
};

// Real-time listener สำหรับการแจ้งเตือนของ User
export const onUserNotificationsChange = (userId: string, callback: (notifications: Notification[]) => void) => {
  // ใช้ query แบบง่ายๆ โดยไม่ต้อง orderBy เพื่อหลีกเลี่ยง index error
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', userId),
    limit(50)
  );
  
  return onSnapshot(q, (snapshot) => {
    const notifications: Notification[] = [];
    
    snapshot.forEach(doc => {
      const data = doc.data();
      notifications.push({
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        readAt: data.readAt?.toDate() || null
      } as Notification);
    });
    
    // เรียงลำดับใน JavaScript แทน
    const sortedNotifications = notifications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    callback(sortedNotifications);
  });
};

// Real-time listener สำหรับการแจ้งเตือนของ Admin
export const onAdminNotificationsChange = (callback: (notifications: Notification[]) => void) => {
  // ใช้ query แบบง่ายๆ โดยไม่ต้อง orderBy เพื่อหลีกเลี่ยง index error
  const q = query(collection(db, 'notifications'), limit(50));
  
  return onSnapshot(q, (snapshot) => {
    const notifications: Notification[] = [];
    
    snapshot.forEach(doc => {
      const data = doc.data();
      notifications.push({
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        readAt: data.readAt?.toDate() || null
      } as Notification);
    });
    
    // เรียงลำดับใน JavaScript แทน
    const sortedNotifications = notifications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    callback(sortedNotifications);
  });
};

// สร้างการแจ้งเตือนอัตโนมัติ
export const createNotificationForBooking = async (
  bookingId: string,
  userId: string,
  type: Notification['type'],
  title: string,
  message: string
): Promise<void> => {
  try {
    // ตรวจสอบว่าเคยแจ้งเตือนแล้วหรือไม่
    const alreadyNotified = await checkIfNotified(bookingId, type);
    
    if (alreadyNotified) {
      console.log('Notification already exists for:', bookingId, type);
      return;
    }

    // กำหนดไฟล์เสียงตามประเภท
    let soundFile = '';
    switch (type) {
      case 'new-booking':
        soundFile = 'มีการจองใหม่.mp3';
        break;
      case 'booking-confirmed':
        soundFile = 'ยืนยันการจอง.mp3';
        break;
      case 'bed-assigned-sicu1':
        soundFile = 'ได้เตียงหนึ่ง.mp3';
        break;
      case 'bed-assigned-sicu2':
        soundFile = 'ได้เตียงสอง.mp3';
        break;
      default:
        soundFile = 'มีการจองใหม่.mp3';
    }

    // สร้างการแจ้งเตือนใหม่
    await addNotification({
      userId,
      bookingId,
      type,
      title,
      message,
      isRead: false,
      readAt: null,
      soundFile
    });

    console.log('Notification created for booking:', bookingId, type);
  } catch (error) {
    console.error('Error creating notification for booking:', error);
  }
};
