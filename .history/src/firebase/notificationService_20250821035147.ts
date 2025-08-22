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
    console.log('=== UPDATE NOTIFICATION STATUS ===');
    console.log('User ID:', userId);
    console.log('Booking IDs to mark as read:', bookingIds);
    
    if (!userId || !bookingIds || bookingIds.length === 0) {
      console.error('Invalid parameters:', { userId, bookingIds });
      return false;
    }
    
    const notificationRef = doc(db, 'notificationStatus', userId);
    
    // ดึงข้อมูลปัจจุบัน
    const currentDoc = await getDoc(notificationRef);
    
    if (currentDoc.exists()) {
      // อัปเดตข้อมูลที่มีอยู่
      const currentData = currentDoc.data() as NotificationStatus;
      console.log('Current read bookings:', currentData.readBookings);
      
      const allBookings = [...currentData.readBookings, ...bookingIds];
      const uniqueBookings = Array.from(new Set(allBookings)); // ลบรายการซ้ำ
      const updatedReadBookings = uniqueBookings;
      
      console.log('Merged bookings:', allBookings);
      console.log('Unique bookings after deduplication:', updatedReadBookings);
      
      await updateDoc(notificationRef, {
        readBookings: updatedReadBookings,
        lastReadAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      console.log('✅ Updated existing notification status successfully');
      console.log('Total read bookings after update:', updatedReadBookings.length);
      
      // ตรวจสอบการบันทึก
      const verifyDoc = await getDoc(notificationRef);
      if (verifyDoc.exists()) {
        const verifyData = verifyDoc.data() as NotificationStatus;
        console.log('✅ Verification successful - stored read bookings:', verifyData.readBookings.length);
        console.log('Stored booking IDs:', verifyData.readBookings);
      }
      
    } else {
      // สร้างข้อมูลใหม่
      console.log('Creating new notification status document');
      
      await setDoc(notificationRef, {
        userId,
        readBookings: bookingIds,
        lastReadAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      console.log('✅ Created new notification status successfully');
      console.log('Initial read bookings:', bookingIds.length);
      
      // ตรวจสอบการสร้าง
      const verifyDoc = await getDoc(notificationRef);
      if (verifyDoc.exists()) {
        const verifyData = verifyDoc.data() as NotificationStatus;
        console.log('✅ Verification successful - new document created');
        console.log('Stored booking IDs:', verifyData.readBookings);
      }
    }
    
    console.log('=== UPDATE COMPLETED SUCCESSFULLY ===');
    return true;
  } catch (error) {
    console.error('❌ Error updating notification status:', error);
    return false;
  }
};

// ดึงสถานะการอ่านการแจ้งเตือน
export const getNotificationStatus = async (userId: string): Promise<NotificationStatusWithDate | null> => {
  try {
    console.log('=== GET NOTIFICATION STATUS ===');
    console.log('User ID:', userId);
    
    if (!userId) {
      console.error('Invalid user ID');
      return null;
    }
    
    const notificationRef = doc(db, 'notificationStatus', userId);
    const docSnap = await getDoc(notificationRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data() as NotificationStatus;
      const result = {
        ...data,
        lastReadAt: data.lastReadAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      };
      
      console.log('✅ Found notification status document');
      console.log('Read bookings count:', result.readBookings.length);
      console.log('Read booking IDs:', result.readBookings);
      console.log('Last read at:', result.lastReadAt);
      console.log('Updated at:', result.updatedAt);
      
      return result;
    }
    
    console.log('ℹ️ No notification status document found for user');
    return null;
  } catch (error) {
    console.error('❌ Error getting notification status:', error);
    return null;
  }
};

// Real-time listener สำหรับสถานะการอ่านการแจ้งเตือน
export const onNotificationStatusChange = (
  userId: string, 
  callback: (status: NotificationStatusWithDate | null) => void
) => {
  console.log('=== SETTING UP REAL-TIME LISTENER ===');
  console.log('User ID:', userId);
  
  if (!userId) {
    console.error('Invalid user ID for real-time listener');
    return () => {}; // Return empty unsubscribe function
  }
  
  const notificationRef = doc(db, 'notificationStatus', userId);
  
  console.log('Setting up onSnapshot listener for document:', notificationRef.path);
  
  return onSnapshot(notificationRef, (doc) => {
    console.log('=== REAL-TIME UPDATE RECEIVED ===');
    
    if (doc.exists()) {
      const data = doc.data() as NotificationStatus;
      const status: NotificationStatusWithDate = {
        ...data,
        lastReadAt: data.lastReadAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      };
      
      console.log('✅ Document exists - sending update to callback');
      console.log('Read bookings count:', status.readBookings.length);
      console.log('Read booking IDs:', status.readBookings);
      console.log('Last read at:', status.lastReadAt);
      console.log('Updated at:', status.updatedAt);
      
      callback(status);
    } else {
      console.log('ℹ️ Document does not exist - sending null to callback');
      callback(null);
    }
  }, (error) => {
    console.error('❌ Error in real-time notification status listener:', error);
    console.error('Error details:', {
      code: error.code,
      message: error.message,
      stack: error.stack
    });
  });
};

// ลบการจองออกจากรายการที่อ่านแล้ว (สำหรับกรณีที่การจองถูกลบ)
export const removeBookingFromReadList = async (
  userId: string,
  bookingId: string
): Promise<boolean> => {
  try {
    console.log('Removing booking from read list:', bookingId, 'for user:', userId);
    
    const notificationRef = doc(db, 'notificationStatus', userId);
    const currentDoc = await getDoc(notificationRef);
    
    if (currentDoc.exists()) {
      const currentData = currentDoc.data() as NotificationStatus;
      const updatedReadBookings = currentData.readBookings.filter(id => id !== bookingId);
      
      await updateDoc(notificationRef, {
        readBookings: updatedReadBookings,
        updatedAt: serverTimestamp()
      });
      
      console.log('Successfully removed booking from read list. Remaining:', updatedReadBookings.length);
      return true;
    }
    
    console.log('No notification status found to remove booking from');
    return false;
  } catch (error) {
    console.error('Error removing booking from read list:', error);
    return false;
  }
};

// รีเซ็ตสถานะการอ่านการแจ้งเตือนทั้งหมด (สำหรับกรณีที่ต้องการเริ่มใหม่)
export const resetNotificationStatus = async (userId: string): Promise<boolean> => {
  try {
    console.log('Resetting notification status for user:', userId);
    
    const notificationRef = doc(db, 'notificationStatus', userId);
    
    await setDoc(notificationRef, {
      userId,
      readBookings: [],
      lastReadAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    console.log('Successfully reset notification status for user:', userId);
    return true;
  } catch (error) {
    console.error('Error resetting notification status:', error);
    return false;
  }
};
