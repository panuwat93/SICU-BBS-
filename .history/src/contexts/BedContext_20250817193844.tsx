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
  patientName?: string;
  hn?: string;
  diagnosis?: string;
  doctor?: string;
  ward?: string;
  reason?: string;
  bedInTime?: string;
  patientBedInTime?: string;
  updatedAt: Date;
}

interface BedContextType {
  beds: Bed[];
  updateBed: (bedId: string, updates: Partial<Bed>) => Promise<boolean>;
  getBedById: (bedId: string) => Bed | undefined;
  getBedsByType: (bedType: 'SICU1' | 'SICU2') => Bed[];
  resetAllBeds: () => Promise<boolean>;
  isLoading: boolean;
}

const BedContext = createContext<BedContextType | undefined>(undefined);

export const BedProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [beds, setBeds] = useState<Bed[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // โหลดข้อมูลเตียงเริ่มต้น
    const loadInitialBeds = async () => {
      try {
        setIsLoading(true);
        const initialBeds = await getBeds();
        setBeds(initialBeds);
      } catch (error) {
        console.error('Error loading initial beds:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialBeds();

    // ตั้งค่า real-time listener
    const unsubscribe = onBedsChange((updatedBeds) => {
      setBeds(updatedBeds);
    });

    // Cleanup function
    return () => unsubscribe();
  }, []);

  const updateBed = async (bedId: string, updates: Partial<Bed>): Promise<boolean> => {
    try {
      const success = await updateBedService(bedId, updates);
      if (success) {
        // อัปเดต local state
        setBeds(prevBeds => 
          prevBeds.map(bed => 
            bed.id === bedId ? { ...bed, ...updates, updatedAt: new Date() } : bed
          )
        );
      }
      return success;
    } catch (error) {
      console.error('Error updating bed:', error);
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
      }
      return success;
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
    isLoading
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
