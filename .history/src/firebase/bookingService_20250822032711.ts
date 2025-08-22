import { 
  collection, 
  addDoc, 
  getDocs, 
  getDoc, 
  updateDoc, 
  doc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './config';
import { Booking } from '../types';
import { notificationService } from './notificationService';

const COLLECTION_NAME = 'bookings';

// สร้างการจองใหม่
export const createBooking = async (bookingData: Omit<Booking, 'id' | 'createdAt' | 'status'>): Promise<string | null> => {
  try {
    console.log('Creating new booking:', bookingData);
    
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      ...bookingData,
      status: 'pending',
      createdAt: serverTimestamp(),
      bedType: null,
      bedCard: null,
      bedAssignedAt: null,
      patientBedInAt: null,
      adminAcceptedAt: null,
      bedInHistory: []
    });
    
    console.log('Booking created successfully with ID:', docRef.id);
    
    // ส่งการแจ้งเตือนไปยัง Admin เมื่อมีการจองใหม่
    try {
      console.log('Attempting to send notification to admin...');
      await notificationService.notifyAdminNewBooking({
        ...bookingData,
        id: docRef.id
      });
      console.log('✅ Notification sent to admin successfully');
    } catch (notificationError) {
      console.error('❌ Error sending notification to admin:', notificationError);
      console.log('⚠️ Booking was created successfully, but notification failed');
      // ไม่ throw error เพราะการส่งการแจ้งเตือนไม่ใช่ส่วนสำคัญของการสร้างการจอง
    }
    
    return docRef.id;
  } catch (error) {
    console.error('❌ Error creating booking:', error);
    throw new Error('ไม่สามารถสร้างการจองได้');
  }
};

// สร้างการจองเร่งด่วนใหม่ (แยก collection)
export const createUrgentBooking = async (bookingData: Omit<Booking, 'id' | 'createdAt' | 'status'>): Promise<string | null> => {
  try {
    console.log('Creating new urgent booking:', bookingData);
    
    const docRef = await addDoc(collection(db, 'urgentBookings'), {
      ...bookingData,
      status: 'pending',
      createdAt: serverTimestamp(),
      bedType: null,
      bedCard: null,
      bedAssignedAt: null,
      patientBedInAt: null,
      adminAcceptedAt: null,
      bedInHistory: [],
      isUrgent: true // เพิ่ม flag เพื่อระบุว่าเป็นการจองเร่งด่วน
    });
    
    console.log('Urgent booking created successfully with ID:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error creating urgent booking:', error);
    throw new Error('ไม่สามารถสร้างการจองเร่งด่วนได้');
  }
};

// อ่านการจองทั้งหมด
export const getBookings = async (): Promise<Booking[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, COLLECTION_NAME));
    const bookings: Booking[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const booking: Booking = {
        id: doc.id,
        patientName: data.patientName || '',
        hn: data.hn || '',
        diagnosis: data.diagnosis || '',
        doctor: data.doctor || '',
        moveDateTime: data.moveDateTime || new Date().toISOString(),
        ward: data.ward || '',
        reason: data.reason || '',
        status: data.status || 'pending',
        bedType: data.bedType || null,
        bedCard: data.bedCard || null,
        createdAt: data.createdAt?.toDate() || new Date(),
        bedAssignedAt: data.bedAssignedAt?.toDate() || null,
        patientBedInAt: data.patientBedInAt?.toDate() || null,
        adminAcceptedAt: data.adminAcceptedAt?.toDate() || null,
        bedInHistory: data.bedInHistory || [],
        userId: data.userId || '',
        userName: data.userName || '',
        urgentReason: data.urgentReason || '',
        isUrgent: data.isUrgent || false,
        cancelReason: data.cancelReason || ''
      };
      bookings.push(booking);
    });
    
    return bookings.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error getting bookings:', error);
    throw new Error('ไม่สามารถโหลดข้อมูลการจองได้');
  }
};

// อ่านการจองตามสถานะ
export const getBookingsByStatus = async (status: Booking['status']): Promise<Booking[]> => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('status', '==', status),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const bookings: Booking[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const booking: Booking = {
        id: doc.id,
        patientName: data.patientName || '',
        hn: data.hn || '',
        diagnosis: data.diagnosis || '',
        doctor: data.doctor || '',
        moveDateTime: data.moveDateTime || new Date().toISOString(),
        ward: data.ward || '',
        reason: data.reason || '',
        status: data.status || 'pending',
        bedType: data.bedType || null,
        bedCard: data.bedCard || null,
        createdAt: data.createdAt?.toDate() || new Date(),
        bedAssignedAt: data.bedAssignedAt?.toDate() || null,
        patientBedInAt: data.patientBedInAt?.toDate() || null,
        adminAcceptedAt: data.adminAcceptedAt?.toDate() || null,
        bedInHistory: data.bedInHistory || [],
        userId: data.userId || '',
        userName: data.userName || '',
        urgentReason: data.urgentReason || '',
        isUrgent: data.isUrgent || false,
        cancelReason: data.cancelReason || ''
      };
      bookings.push(booking);
    });
    
    return bookings;
  } catch (error) {
    console.error('Error getting bookings by status:', error);
    throw new Error('ไม่สามารถโหลดข้อมูลการจองตามสถานะได้');
  }
};

// อัปเดตสถานะการจอง
export const updateBookingStatus = async (
  bookingId: string, 
  newStatus: Booking['status'], 
  additionalData: Partial<Booking> = {}
): Promise<boolean> => {
  try {
    console.log(`Updating booking ${bookingId} status to:`, newStatus);
    
    const bookingRef = doc(db, COLLECTION_NAME, bookingId);
    const updateData: any = { 
      ...additionalData,
      ...(newStatus === 'confirmed' && { adminAcceptedAt: serverTimestamp() }),
      ...(newStatus === 'bed-assigned' && { bedAssignedAt: serverTimestamp() }),
      ...(newStatus === 'patient-in-bed' && { patientBedInAt: serverTimestamp() })
    };
    
    await updateDoc(bookingRef, updateData);
    console.log('Booking status updated successfully');
    
    // ส่งการแจ้งเตือนตามสถานะใหม่
    try {
      const bookingDoc = await getDoc(bookingRef);
      if (bookingDoc.exists()) {
        const bookingData = { id: bookingId, ...bookingDoc.data() } as Booking;
        
        if (newStatus === 'confirmed') {
          // แจ้งเตือน User เมื่อแอดมินยืนยันการจอง
          await notificationService.notifyUserBookingConfirmed(bookingData);
          console.log('Notification sent to user for booking confirmation');
        } else if (newStatus === 'bed-assigned' && additionalData.bedType) {
          // แจ้งเตือน User เมื่อแอดมินมอบเตียง
          await notificationService.notifyUserBedAssigned(bookingData);
          console.log('Notification sent to user for bed assignment');
        }
      }
    } catch (notificationError) {
      console.error('Error sending notification:', notificationError);
      // ไม่ throw error เพราะการส่งการแจ้งเตือนไม่ใช่ส่วนสำคัญของการอัปเดตสถานะ
    }
    
    return true;
  } catch (error) {
    console.error('Error updating booking status:', error);
    throw new Error('ไม่สามารถอัปเดตสถานะการจองได้');
  }
};

// อัปเดตสถานะการจองเร่งด่วน
export const updateUrgentBookingStatus = async (
  bookingId: string, 
  status: Booking['status'], 
  updates: Partial<Booking> = {}
): Promise<boolean> => {
  try {
    console.log('Updating urgent booking status:', bookingId, 'to:', status);
    
    const bookingRef = doc(db, 'urgentBookings', bookingId);
    const updateData: any = { 
      status,
      ...updates
    };
    
    // เพิ่ม timestamp ตามสถานะ
    if (status === 'bed-assigned') {
      updateData.bedAssignedAt = serverTimestamp();
    } else if (status === 'patient-in-bed') {
      updateData.patientBedInAt = serverTimestamp();
    } else if (status === 'confirmed') {
      updateData.adminAcceptedAt = serverTimestamp();
    }
    
    await updateDoc(bookingRef, updateData);
    console.log('Urgent booking status updated successfully');
    return true;
  } catch (error) {
    console.error('Error updating urgent booking status:', error);
    throw new Error('ไม่สามารถอัปเดตสถานะการจองเร่งด่วนได้');
  }
};

// ลบการจอง
export const deleteBooking = async (bookingId: string): Promise<boolean> => {
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, bookingId));
    console.log('Booking deleted successfully');
    return true;
  } catch (error) {
    console.error('Error deleting booking:', error);
    throw new Error('ไม่สามารถลบการจองได้');
  }
};

// ลบการจองเร่งด่วน
export const deleteUrgentBooking = async (bookingId: string): Promise<boolean> => {
  try {
    await deleteDoc(doc(db, 'urgentBookings', bookingId));
    console.log('Urgent booking deleted successfully');
    return true;
  } catch (error) {
    console.error('Error deleting urgent booking:', error);
    throw new Error('ไม่สามารถลบการจองเร่งด่วนได้');
  }
};

// Real-time listener สำหรับการจอง
export const onBookingsChange = (callback: (bookings: Booking[]) => void) => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      orderBy('createdAt', 'desc')
    );
    
    return onSnapshot(q, (querySnapshot) => {
      const bookings: Booking[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const booking: Booking = {
          id: doc.id,
          patientName: data.patientName || '',
          hn: data.hn || '',
          diagnosis: data.diagnosis || '',
          doctor: data.doctor || '',
          moveDateTime: data.moveDateTime || new Date().toISOString(),
          ward: data.ward || '',
          reason: data.reason || '',
          status: data.status || 'pending',
          bedType: data.bedType || null,
          bedCard: data.bedCard || null,
          createdAt: data.createdAt?.toDate() || new Date(),
          bedAssignedAt: data.bedAssignedAt?.toDate() || null,
          patientBedInAt: data.patientBedInAt?.toDate() || null,
          adminAcceptedAt: data.adminAcceptedAt?.toDate() || null,
                  bedInHistory: data.bedInHistory || [],
        userId: data.userId || '',
        userName: data.userName || '',
        urgentReason: data.urgentReason || '',
        isUrgent: data.isUrgent || false,
        cancelReason: data.cancelReason || ''
      };
      bookings.push(booking);
    });
    
    callback(bookings);
    });
  } catch (error) {
    console.error('Error setting up bookings listener:', error);
    throw new Error('ไม่สามารถตั้งค่าการฟังข้อมูลแบบ real-time ได้');
  }
};

// อ่านการจองตาม ID
export const getBookingById = async (bookingId: string): Promise<Booking | null> => {
  try {
    const docRef = doc(db, COLLECTION_NAME, bookingId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        patientName: data.patientName || '',
        hn: data.hn || '',
        diagnosis: data.diagnosis || '',
        doctor: data.doctor || '',
        moveDateTime: data.moveDateTime || new Date().toISOString(),
        ward: data.ward || '',
        reason: data.reason || '',
        status: data.status || 'pending',
        bedType: data.bedType || null,
        bedCard: data.bedCard || null,
        createdAt: data.createdAt?.toDate() || new Date(),
        bedAssignedAt: data.bedAssignedAt?.toDate() || null,
        patientBedInAt: data.patientBedInAt?.toDate() || null,
        adminAcceptedAt: data.adminAcceptedAt?.toDate() || null,
        bedInHistory: data.bedInHistory || [],
        userId: data.userId || '',
        userName: data.userName || '',
        urgentReason: data.urgentReason || '',
        isUrgent: data.isUrgent || false,
        cancelReason: data.cancelReason || ''
      };
    } else {
      return null;
    }
  } catch (error) {
    console.error('Error getting booking by ID:', error);
    throw new Error('ไม่สามารถโหลดข้อมูลการจองได้');
  }
};

// อ่านการจองเร่งด่วนทั้งหมด
export const getUrgentBookings = async (): Promise<Booking[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, 'urgentBookings'));
    const urgentBookings: Booking[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      urgentBookings.push({
        id: doc.id,
        patientName: data.patientName || '',
        hn: data.hn || '',
        diagnosis: data.diagnosis || '',
        doctor: data.doctor || '',
        moveDateTime: data.moveDateTime || new Date().toISOString(),
        ward: data.ward || '',
        reason: data.reason || '',
        status: data.status || 'pending',
        bedType: data.bedType || null,
        bedCard: data.bedCard || null,
        createdAt: data.createdAt?.toDate() || new Date(),
        bedAssignedAt: data.bedAssignedAt?.toDate() || null,
        patientBedInAt: data.patientBedInAt?.toDate() || null,
        adminAcceptedAt: data.adminAcceptedAt?.toDate() || null,
        bedInHistory: data.bedInHistory || [],
        userId: data.userId || '',
        userName: data.userName || '',
        urgentReason: data.urgentReason || '',
        isUrgent: data.isUrgent || false,
        cancelReason: data.cancelReason || ''
      } as any);
    });
    
    return urgentBookings.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error getting urgent bookings:', error);
    throw new Error('ไม่สามารถโหลดข้อมูลการจองเร่งด่วนได้');
  }
};

// Real-time listener สำหรับการจองเร่งด่วน
export const onUrgentBookingsChange = (callback: (urgentBookings: Booking[]) => void) => {
  try {
    const q = query(
      collection(db, 'urgentBookings'),
      orderBy('createdAt', 'desc')
    );
    
    return onSnapshot(q, (querySnapshot) => {
      const urgentBookings: Booking[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const urgentBooking: Booking = {
          id: doc.id,
          patientName: data.patientName || '',
          hn: data.hn || '',
          diagnosis: data.diagnosis || '',
          doctor: data.doctor || '',
          moveDateTime: data.moveDateTime || new Date().toISOString(),
          ward: data.ward || '',
          reason: data.reason || '',
          status: data.status || 'pending',
          bedType: data.bedType || null,
          bedCard: data.bedCard || null,
          createdAt: data.createdAt?.toDate() || new Date(),
          bedAssignedAt: data.bedAssignedAt?.toDate() || null,
          patientBedInAt: data.patientBedInAt?.toDate() || null,
          adminAcceptedAt: data.adminAcceptedAt?.toDate() || null,
          bedInHistory: data.bedInHistory || [],
          userId: data.userId || '',
          userName: data.userName || '',
          urgentReason: data.urgentReason || '',
          isUrgent: data.isUrgent || false,
          cancelReason: data.cancelReason || ''
        } as any;
        urgentBookings.push(urgentBooking);
      });
      
      callback(urgentBookings);
    });
  } catch (error) {
    console.error('Error setting up urgent bookings listener:', error);
    throw new Error('ไม่สามารถตั้งค่า real-time listener สำหรับการจองเร่งด่วนได้');
  }
};
