import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot,
  query,
  orderBy,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from './config';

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

// ข้อมูลเริ่มต้น - เตียงว่างทั้งหมด
const INITIAL_BEDS: Omit<Bed, 'updatedAt'>[] = [
  // SICU1 - เตียง 1-7
  { id: '1', bedCard: 'SICU1-1', bedType: 'SICU1', status: 'empty' },
  { id: '2', bedCard: 'SICU1-2', bedType: 'SICU1', status: 'empty' },
  { id: '3', bedCard: 'SICU1-3', bedType: 'SICU1', status: 'empty' },
  { id: '4', bedCard: 'SICU1-4', bedType: 'SICU1', status: 'empty' },
  { id: '5', bedCard: 'SICU1-5', bedType: 'SICU1', status: 'empty' },
  { id: '6', bedCard: 'SICU1-6', bedType: 'SICU1', status: 'empty' },
  { id: '7', bedCard: 'SICU1-7', bedType: 'SICU1', status: 'empty' },
  // SICU1 - เตียง Y1-Y4
  { id: '8', bedCard: 'SICU1-Y1', bedType: 'SICU1', status: 'empty' },
  { id: '9', bedCard: 'SICU1-Y2', bedType: 'SICU1', status: 'empty' },
  { id: '10', bedCard: 'SICU1-Y3', bedType: 'SICU1', status: 'empty' },
  { id: '11', bedCard: 'SICU1-Y4', bedType: 'SICU1', status: 'empty' },
  // SICU2 - เตียง 1-8
  { id: '12', bedCard: 'SICU2-1', bedType: 'SICU2', status: 'empty' },
  { id: '13', bedCard: 'SICU2-2', bedType: 'SICU2', status: 'empty' },
  { id: '14', bedCard: 'SICU2-3', bedType: 'SICU2', status: 'empty' },
  { id: '15', bedCard: 'SICU2-4', bedType: 'SICU2', status: 'empty' },
  { id: '16', bedCard: 'SICU2-5', bedType: 'SICU2', status: 'empty' },
  { id: '17', bedCard: 'SICU2-6', bedType: 'SICU2', status: 'empty' },
  { id: '18', bedCard: 'SICU2-7', bedType: 'SICU2', status: 'empty' },
  { id: '19', bedCard: 'SICU2-8', bedType: 'SICU2', status: 'empty' },
];

// สร้างข้อมูลเตียงเริ่มต้นใน Firestore
export const initializeBeds = async (): Promise<void> => {
  try {
    const bedsCollection = collection(db, 'beds');
    
    // ตรวจสอบว่ามีข้อมูลเตียงอยู่แล้วหรือไม่
    const snapshot = await getDocs(bedsCollection);
    
    if (snapshot.empty) {
      // ถ้าไม่มีข้อมูลเตียง ให้สร้างข้อมูลเริ่มต้น
      const batch = INITIAL_BEDS.map(bed => 
        setDoc(doc(bedsCollection, bed.id), {
          ...bed,
          updatedAt: serverTimestamp()
        })
      );
      
      await Promise.all(batch);
      console.log('Initialized beds data in Firestore');
    }
  } catch (error) {
    console.error('Error initializing beds:', error);
  }
};

// ดึงข้อมูลเตียงทั้งหมด
export const getBeds = async (): Promise<Bed[]> => {
  try {
    const bedsCollection = collection(db, 'beds');
    const q = query(bedsCollection, orderBy('bedCard'));
    const snapshot = await getDocs(q);
    
    const beds: Bed[] = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      beds.push({
        ...data,
        id: doc.id,
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as Bed);
    });
    
    return beds;
  } catch (error) {
    console.error('Error getting beds:', error);
    return [];
  }
};

// อัปเดตข้อมูลเตียง
export const updateBed = async (bedId: string, updates: Partial<Bed>): Promise<boolean> => {
  try {
    const bedRef = doc(db, 'beds', bedId);
    await updateDoc(bedRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
    return true;
  } catch (error) {
    console.error('Error updating bed:', error);
    return false;
  }
};

// รีเซ็ตเตียงทั้งหมดเป็นว่าง
export const resetAllBeds = async (): Promise<boolean> => {
  try {
    const bedsCollection = collection(db, 'beds');
    const snapshot = await getDocs(bedsCollection);
    
    const batch = snapshot.docs.map(doc => 
      updateDoc(doc.ref, {
        status: 'empty',
        patientName: undefined,
        hn: undefined,
        diagnosis: undefined,
        doctor: undefined,
        ward: undefined,
        reason: undefined,
        bedInTime: undefined,
        patientBedInTime: undefined,
        updatedAt: serverTimestamp()
      })
    );
    
    await Promise.all(batch);
    return true;
  } catch (error) {
    console.error('Error resetting beds:', error);
    return false;
  }
};

// Real-time listener สำหรับข้อมูลเตียง
export const onBedsChange = (callback: (beds: Bed[]) => void) => {
  const bedsCollection = collection(db, 'beds');
  const q = query(bedsCollection, orderBy('bedCard'));
  
  return onSnapshot(q, (snapshot) => {
    const beds: Bed[] = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      beds.push({
        ...data,
        id: doc.id,
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as Bed);
    });
    
    callback(beds);
  });
};
