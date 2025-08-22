import { db } from './config';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  serverTimestamp,
  onSnapshot,
  query,
  where,
  Timestamp
} from 'firebase/firestore';

export interface NotificationStatus {
  userId: string;
  readBookings: string[]; // ID ของการจองที่อ่านแล้ว
  lastReadAt: Timestamp;
  updatedAt: Timestamp;
}

// Interface สำหรับ return type ที่มี Date
export interface NotificationStatusWithDate {
  userId: string;
  readBookings: string[];
  lastReadAt: Date;
  updatedAt: Date;
}

// สร้างหรืออัปเดตสถานะการอ่านการแจ้งเตือน
export const updateNotificationStatus = async (
  userId: string, 
  bookingIds: string[]
): Promise<boolean> => {
  try {
    const notificationRef = doc(db, 'notificationStatus', userId);
    
    // ดึงข้อมูลปัจจุบัน
    const currentDoc = await getDoc(notificationRef);
    
    if (currentDoc.exists()) {
      // อัปเดตข้อมูลที่มีอยู่
      const currentData = currentDoc.data() as NotificationStatus;
      const allBookings = [...currentData.readBookings, ...bookingIds];
      const uniqueBookings = Array.from(new Set(allBookings));
      const updatedReadBookings = uniqueBookings;
      
      await updateDoc(notificationRef, {
        readBookings: updatedReadBookings,
        lastReadAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      // สร้างข้อมูลใหม่
      await setDoc(notificationRef, {
        userId,
        readBookings: bookingIds,
        lastReadAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    
    console.log('Notification status updated successfully for user:', userId);
    return true;
  } catch (error) {
    console.error('Error updating notification status:', error);
    return false;
  }
};

// ดึงสถานะการอ่านการแจ้งเตือน
export const getNotificationStatus = async (userId: string): Promise<NotificationStatusWithDate | null> => {
  try {
    const notificationRef = doc(db, 'notificationStatus', userId);
    const docSnap = await getDoc(notificationRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data() as NotificationStatus;
      return {
        ...data,
        lastReadAt: data.lastReadAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error getting notification status:', error);
    return null;
  }
};

// Real-time listener สำหรับสถานะการอ่านการแจ้งเตือน
export const onNotificationStatusChange = (
  userId: string, 
  callback: (status: NotificationStatusWithDate | null) => void
) => {
  const notificationRef = doc(db, 'notificationStatus', userId);
  
  return onSnapshot(notificationRef, (doc) => {
    if (doc.exists()) {
      const data = doc.data() as NotificationStatus;
      const status: NotificationStatusWithDate = {
        ...data,
        lastReadAt: data.lastReadAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      };
      callback(status);
    } else {
      callback(null);
    }
  });
};
