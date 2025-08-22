import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  getBookings, 
  getUrgentBookings,
  createBooking as createBookingService,
  updateBookingStatus as updateBookingStatusService,
  deleteBooking as deleteBookingService,
  onBookingsChange,
  onUrgentBookingsChange
} from '../firebase/bookingService';
import { useAuth } from './AuthContext';
import { Booking } from '../types';

interface BookingContextType {
  bookings: Booking[];
  createBooking: (bookingData: Omit<Booking, 'id' | 'createdAt' | 'status'>) => Promise<boolean>;
  updateBookingStatus: (bookingId: string, status: Booking['status'], updates?: Partial<Booking>) => Promise<boolean>;
  deleteBooking: (bookingId: string) => Promise<boolean>;
  getBookingsByStatus: (status: Booking['status']) => Booking[];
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
    // โหลดข้อมูลการจองเริ่มต้น
    const loadInitialBookings = async () => {
      try {
        setIsLoading(true);
        setError(null);
        console.log('Loading initial bookings...');
        const initialBookings = await getBookings();
        console.log('Bookings loaded successfully:', initialBookings.length, 'bookings');
        setBookings(initialBookings);
      } catch (error) {
        console.error('Error loading initial bookings:', error);
        setError('ไม่สามารถโหลดข้อมูลการจองได้');
        setBookings([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialBookings();

    // ตั้งค่า real-time listener
    let unsubscribe: (() => void) | undefined;
    
    try {
      unsubscribe = onBookingsChange((updatedBookings) => {
        console.log('Bookings updated in real-time:', updatedBookings.length, 'bookings');
        setBookings(updatedBookings);
      });
    } catch (error) {
      console.error('Error setting up bookings real-time listener:', error);
      setError('ไม่สามารถเชื่อมต่อข้อมูลแบบ real-time ได้');
    }

    // Cleanup function
    return () => {
      if (unsubscribe) {
        unsubscribe();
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
      
      const success = await updateBookingStatusService(bookingId, status, updates);
      if (success) {
        console.log('Booking status updated successfully in context');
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

  const getBookingsByStatus = (status: Booking['status']): Booking[] => {
    return bookings.filter(booking => booking.status === status);
  };

  const value: BookingContextType = {
    bookings,
    createBooking,
    updateBookingStatus,
    deleteBooking,
    getBookingsByStatus,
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
