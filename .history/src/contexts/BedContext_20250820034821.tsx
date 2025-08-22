import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  getBeds, 
  updateBed as updateBedService, 
  resetAllBeds as resetAllBedsService,
  onBedsChange,
  Bed as BedData
} from '../firebase/bedService';

export interface Bed {
  id: string;
  bedCard: string;
  bedType: 'SICU1' | 'SICU2';
  status: 'empty' | 'occupied' | 'reserved';
  patientName?: string | null;
  hn?: string | null;
  diagnosis?: string | null;
  doctor?: string | null;
  ward?: string | null;
  reason?: string | null;
  bedInTime?: string | null;
  patientBedInTime?: string | null;
  bookingId?: string | null; // เพิ่ม bookingId เพื่อเชื่อมโยงกับการจอง
  updatedAt: Date;
}

interface BedContextType {
  beds: Bed[];
  updateBed: (bedId: string, updates: Partial<Bed>) => Promise<boolean>;
  getBedById: (bedId: string) => Bed | undefined;
  getBedsByType: (bedType: 'SICU1' | 'SICU2') => Bed[];
  resetAllBeds: () => Promise<boolean>;
  isLoading: boolean;
  error: string | null;
}

const BedContext = createContext<BedContextType | undefined>(undefined);

export const BedProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [beds, setBeds] = useState<Bed[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // โหลดข้อมูลเตียงเริ่มต้น
    const loadInitialBeds = async () => {
      try {
        setIsLoading(true);
        setError(null);
        console.log('Loading initial beds...');
        const initialBeds = await getBeds();
        console.log('Beds loaded successfully:', initialBeds.length, 'beds');
        setBeds(initialBeds);
      } catch (error) {
        console.error('Error loading initial beds:', error);
        setError('ไม่สามารถโหลดข้อมูลเตียงได้');
        // ใช้ข้อมูลเตียงเริ่มต้นแบบ fallback
        const fallbackBeds: Bed[] = [
          { id: '1', bedCard: 'SICU1-1', bedType: 'SICU1', status: 'empty', updatedAt: new Date() },
          { id: '2', bedCard: 'SICU1-2', bedType: 'SICU1', status: 'empty', updatedAt: new Date() },
          { id: '3', bedCard: 'SICU1-3', bedType: 'SICU1', status: 'empty', updatedAt: new Date() },
        ];
        setBeds(fallbackBeds);
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialBeds();

    // ตั้งค่า real-time listener
    let unsubscribe: (() => void) | undefined;
    
    try {
      unsubscribe = onBedsChange((updatedBeds) => {
        console.log('Beds updated in real-time:', updatedBeds.length, 'beds');
        setBeds(updatedBeds);
      });
    } catch (error) {
      console.error('Error setting up beds real-time listener:', error);
      setError('ไม่สามารถเชื่อมต่อข้อมูลแบบ real-time ได้');
    }

    // Cleanup function
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  const updateBed = async (bedId: string, updates: Partial<Bed>): Promise<boolean> => {
    try {
      console.log('BedContext: Updating bed:', bedId, 'with updates:', updates);
      const success = await updateBedService(bedId, updates);
      if (success) {
        // อัปเดต local state
        setBeds(prevBeds => {
          const updatedBeds = prevBeds.map(bed => 
            bed.id === bedId ? { ...bed, ...updates, updatedAt: new Date() } : bed
          );
          console.log('BedContext: Local state updated, new beds:', updatedBeds);
          return updatedBeds;
        });
        console.log('BedContext: Bed updated successfully');
        return true;
      } else {
        console.error('BedContext: Failed to update bed');
        return false;
      }
    } catch (error) {
      console.error('BedContext: Error updating bed:', error);
      return false;
    }
  };

  const getBedById = (bedId: string) => {
    return beds.find(bed => bed.id === bedId);
  };

  const getBedsByType = (bedType: 'SICU1' | 'SICU2') => {
    return beds.filter(bed => bed.bedType === bedType);
  };

  const resetAllBeds = async (): Promise<boolean> => {
    try {
      console.log('Resetting all beds...');
      const success = await resetAllBedsService();
      if (success) {
        // อัปเดต local state
        setBeds(prevBeds => 
          prevBeds.map(bed => ({
            ...bed,
            status: 'empty',
            patientName: undefined,
            hn: undefined,
            diagnosis: undefined,
            doctor: undefined,
            ward: undefined,
            reason: undefined,
            bedInTime: undefined,
            patientBedInTime: undefined,
            updatedAt: new Date()
          }))
        );
        console.log('All beds reset successfully');
        return true;
      } else {
        console.error('Failed to reset beds');
        return false;
      }
    } catch (error) {
      console.error('Error resetting beds:', error);
      return false;
    }
  };

  const value: BedContextType = {
    beds,
    updateBed,
    getBedById,
    getBedsByType,
    resetAllBeds,
    isLoading,
    error
  };

  return (
    <BedContext.Provider value={value}>
      {children}
    </BedContext.Provider>
  );
};

export const useBedContext = () => {
  const context = useContext(BedContext);
  if (context === undefined) {
    throw new Error('useBedContext must be used within a BedProvider');
  }
  return context;
};
