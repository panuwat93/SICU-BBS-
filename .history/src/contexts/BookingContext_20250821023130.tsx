import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  getBookings, 
  getUrgentBookings,
  createBooking as createBookingService,
  updateBookingStatus as updateBookingStatusService,
  deleteBooking as deleteBookingService,
  onBookingsChange,
  onUrgentBookingsChange,
  updateNotificationShown
} from '../firebase/bookingService';
import { useAuth } from './AuthContext';
import { Booking } from '../types';

interface BookingContextType {
  bookings: Booking[];
  urgentBookings: Booking[];
  allBookings: Booking[]; // รวมข้อมูลจากทั้งสอง collection
  createBooking: (bookingData: Omit<Booking, 'id' | 'createdAt' | 'status'>) => Promise<boolean>;
  updateBookingStatus: (bookingId: string, status: Booking['status'], updates?: Partial<Booking>) => Promise<boolean>;
  deleteBooking: (bookingId: string) => Promise<boolean>;
  getBookingsByStatus: (status: Booking['status']) => Booking[];
  markNotificationAsShown: (bookingId: string, notificationType: 'confirmed' | 'bedAssigned' | 'adminRead') => Promise<boolean>;
  isLoading: boolean;
  error: string | null;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export const BookingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [urgentBookings, setUrgentBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    // โหลดข้อมูลการจองเริ่มต้น (ทั้งการจองทั่วไปและการจองเร่งด่วน)
    const loadInitialBookings = async () => {
      try {
        setIsLoading(true);
        setError(null);
        console.log('Loading initial bookings and urgent bookings...');
        
        // โหลดข้อมูลทั้งสองพร้อมกัน
        const [initialBookings, initialUrgentBookings] = await Promise.all([
          getBookings(),
          getUrgentBookings()
        ]);
        
        console.log('Bookings loaded successfully:', initialBookings.length, 'bookings');
        console.log('Urgent bookings loaded successfully:', initialUrgentBookings.length, 'urgent bookings');
        
        setBookings(initialBookings);
        setUrgentBookings(initialUrgentBookings);
      } catch (error) {
        console.error('Error loading initial bookings:', error);
        setError('ไม่สามารถโหลดข้อมูลการจองได้');
        setBookings([]);
        setUrgentBookings([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialBookings();

    // ตั้งค่า real-time listeners สำหรับทั้งสอง collection
    let unsubscribeBookings: (() => void) | undefined;
    let unsubscribeUrgentBookings: (() => void) | undefined;
    
    try {
      // Listener สำหรับการจองทั่วไป
      unsubscribeBookings = onBookingsChange((updatedBookings) => {
        console.log('Bookings updated in real-time:', updatedBookings.length, 'bookings');
        setBookings(updatedBookings);
      });
      
      // Listener สำหรับการจองเร่งด่วน
      unsubscribeUrgentBookings = onUrgentBookingsChange((updatedUrgentBookings) => {
        console.log('Urgent bookings updated in real-time:', updatedUrgentBookings.length, 'urgent bookings');
        setUrgentBookings(updatedUrgentBookings);
      });
    } catch (error) {
      console.error('Error setting up bookings real-time listeners:', error);
      setError('ไม่สามารถเชื่อมต่อข้อมูลแบบ real-time ได้');
    }

    // Cleanup function
    return () => {
      if (unsubscribeBookings) {
        unsubscribeBookings();
      }
      if (unsubscribeUrgentBookings) {
        unsubscribeUrgentBookings();
      }
    };
  }, []);

  const createBooking = async (bookingData: Omit<Booking, 'id' | 'createdAt' | 'status'>): Promise<boolean> => {
    try {
      console.log('Creating new booking in context:', bookingData);
      
      if (!user) {
        throw new Error('ผู้ใช้ไม่ได้ล็อกอิน');
      }

      const bookingId = await createBookingService({
        ...bookingData,
        userId: user.uid,
        userName: user.username || 'ไม่ระบุ'
      });

      if (bookingId) {
        console.log('Booking created successfully with ID:', bookingId);
        return true;
      } else {
        console.error('Failed to create booking');
        return false;
      }
    } catch (error) {
      console.error('Error creating booking in context:', error);
      setError('ไม่สามารถสร้างการจองได้');
      return false;
    }
  };

  const updateBookingStatus = async (bookingId: string, status: Booking['status'], updates: Partial<Booking> = {}): Promise<boolean> => {
    try {
      console.log('Updating booking status in context:', bookingId, 'to:', status);
      
      // ถ้าเป็นการยืนยันการจอง ให้เพิ่ม timestamp
      if (status === 'confirmed' && !updates?.adminAcceptedAt) {
        updates = { ...updates, adminAcceptedAt: new Date() };
      }
      
      // ถ้าเป็นการมอบเตียง ให้เพิ่ม timestamp
      if (status === 'bed-assigned' && !updates?.bedAssignedAt) {
        updates = { ...updates, bedAssignedAt: new Date() };
      }
      
      const success = await updateBookingStatusService(bookingId, status, updates);
      if (success) {
        console.log('Booking status updated successfully in context');
        
        // อัปเดตสถานะใน local state
        setBookings(prevBookings => 
          prevBookings.map(booking => 
            booking.id === bookingId 
              ? { ...booking, status, ...updates }
              : booking
          )
        );
        
        // อัปเดตสถานะใน urgent bookings ด้วย
        setUrgentBookings(prevUrgentBookings => 
          prevUrgentBookings.map(booking => 
            booking.id === bookingId 
              ? { ...booking, status, ...updates }
              : booking
          )
        );
        
        return true;
      } else {
        console.error('Failed to update booking status in context');
        return false;
      }
    } catch (error) {
      console.error('Error updating booking status in context:', error);
      setError('ไม่สามารถอัปเดตสถานะการจองได้');
      return false;
    }
  };

  const deleteBooking = async (bookingId: string): Promise<boolean> => {
    try {
      console.log('Deleting booking in context:', bookingId);
      
      const success = await deleteBookingService(bookingId);
      if (success) {
        console.log('Booking deleted successfully in context');
        return true;
      } else {
        console.error('Failed to delete booking in context');
        return false;
      }
    } catch (error) {
      console.error('Error deleting booking in context:', error);
      setError('ไม่สามารถลบการจองได้');
      return false;
    }
  };

  const markNotificationAsShown = async (bookingId: string, notificationType: 'confirmed' | 'bedAssigned' | 'adminRead'): Promise<boolean> => {
    try {
      console.log('Marking notification as shown:', bookingId, notificationType);
      
      // อัปเดตสถานะการแจ้งเตือนใน local state ก่อน
      const updateLocalState = (bookings: Booking[]) => 
        bookings.map(booking => 
          booking.id === bookingId 
            ? { 
                ...booking, 
                notificationShown: { 
                  ...booking.notificationShown, 
                  [notificationType]: true 
                } 
              }
            : booking
        );

      setBookings(updateLocalState);
      setUrgentBookings(updateLocalState);

      // อัปเดตในฐานข้อมูล
      let success: boolean;
      
      if (notificationType === 'adminRead') {
        // สำหรับ adminRead ไม่ต้องเปลี่ยนสถานะการจอง
        const updates: Partial<Booking> = {
          notificationShown: {
            adminRead: true
          }
        };
        success = await updateBookingStatusService(bookingId, 'pending', updates);
      } else {
        // สำหรับ confirmed และ bedAssigned ใช้สถานะเดิม
        const updates: Partial<Booking> = {
          notificationShown: {
            confirmed: notificationType === 'confirmed' ? true : undefined,
            bedAssigned: notificationType === 'bedAssigned' ? true : undefined
          }
        };
        success = await updateBookingStatusService(bookingId, 'pending', updates);
      }
      if (success) {
        console.log('Notification marked as shown successfully');
        return true;
      } else {
        console.error('Failed to mark notification as shown');
        return false;
      }
    } catch (error) {
      console.error('Error marking notification as shown:', error);
      setError('ไม่สามารถอัปเดตสถานะการแจ้งเตือนได้');
      return false;
    }
  };

  const getBookingsByStatus = (status: Booking['status']): Booking[] => {
    return bookings.filter(booking => booking.status === status);
  };

  // รวมข้อมูลจากทั้งสอง collection
  const allBookings = [...urgentBookings, ...bookings];

  const value: BookingContextType = {
    bookings,
    urgentBookings,
    allBookings,
    createBooking,
    updateBookingStatus,
    deleteBooking,
    getBookingsByStatus,
    markNotificationAsShown,
    isLoading,
    error
  };

  return (
    <BookingContext.Provider value={value}>
      {children}
    </BookingContext.Provider>
  );
};

export const useBookingContext = () => {
  const context = useContext(BookingContext);
  if (context === undefined) {
    throw new Error('useBookingContext must be used within a BookingProvider');
  }
  return context;
};
