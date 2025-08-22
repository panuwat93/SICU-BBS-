import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  arrayUnion, 
  arrayRemove,
  serverTimestamp,
  onSnapshot
} from 'firebase/firestore';
import { db } from './config';

const COLLECTION_NAME = 'dismissedNotifications';

// ดึงข้อมูลการปิดการแจ้งเตือนของ user
export const getDismissedNotifications = async (userId: string): Promise<DismissedNotificationsData> => {
  try {
    const docRef = doc(db, COLLECTION_NAME, userId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        dismissedBookings: new Set(data.dismissedBookings || []),
        dismissedConfirmations: new Set(data.dismissedConfirmations || [])
      };
    }
    
    return {
      dismissedBookings: new Set<string>(),
      dismissedConfirmations: new Set<string>()
    };
  } catch (error) {
    console.error('Error getting dismissed notifications:', error);
    return {
      dismissedBookings: new Set<string>(),
      dismissedConfirmations: new Set<string>()
    };
  }
};

// เพิ่มการปิดการแจ้งเตือนการจอง
export const dismissBooking = async (userId: string, bookingId: string) => {
  try {
    const docRef = doc(db, COLLECTION_NAME, userId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      // อัปเดตข้อมูลที่มีอยู่
      await updateDoc(docRef, {
        dismissedBookings: arrayUnion(bookingId),
        updatedAt: serverTimestamp()
      });
    } else {
      // สร้างเอกสารใหม่
      await setDoc(docRef, {
        dismissedBookings: [bookingId],
        dismissedConfirmations: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    
    return true;
  } catch (error) {
    console.error('Error dismissing booking:', error);
    return false;
  }
};

// เพิ่มการปิดการแจ้งเตือนการยืนยัน
export const dismissConfirmation = async (userId: string, bookingId: string) => {
  try {
    const docRef = doc(db, COLLECTION_NAME, userId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      // อัปเดตข้อมูลที่มีอยู่
      await updateDoc(docRef, {
        dismissedConfirmations: arrayUnion(bookingId),
        updatedAt: serverTimestamp()
      });
    } else {
      // สร้างเอกสารใหม่
      await setDoc(docRef, {
        dismissedBookings: [],
        dismissedConfirmations: [bookingId],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    
    return true;
  } catch (error) {
    console.error('Error dismissing confirmation:', error);
    return false;
  }
};

// ล้างการแจ้งเตือนทั้งหมด
export const clearAllNotifications = async (userId: string) => {
  try {
    const docRef = doc(db, COLLECTION_NAME, userId);
    await setDoc(docRef, {
      dismissedBookings: [],
      dismissedConfirmations: [],
      updatedAt: serverTimestamp()
    });
    
    return true;
  } catch (error) {
    console.error('Error clearing all notifications:', error);
    return false;
  }
};

// Interface สำหรับข้อมูลการปิดการแจ้งเตือน
export interface DismissedNotificationsData {
  dismissedBookings: Set<string>;
  dismissedConfirmations: Set<string>;
}

// ตั้งค่า real-time listener สำหรับการเปลี่ยนแปลง
export const onDismissedNotificationsChange = (
  userId: string, 
  callback: (data: DismissedNotificationsData) => void
) => {
  const docRef = doc(db, COLLECTION_NAME, userId);
  
  return onSnapshot(docRef, (doc) => {
    if (doc.exists()) {
      const data = doc.data();
      callback({
        dismissedBookings: new Set(data.dismissedBookings || []),
        dismissedConfirmations: new Set(data.dismissedConfirmations || [])
      });
    } else {
      callback({
        dismissedBookings: new Set<string>(),
        dismissedConfirmations: new Set<string>()
      });
    }
  }, (error) => {
    console.error('Error listening to dismissed notifications:', error);
  });
};
