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
  serverTimestamp,
  addDoc,
  where
} from 'firebase/firestore';
import { db } from './config';
import { DischargedPatient, Department } from '../types';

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

// รายการแผนกสำหรับย้ายออก
export const DEPARTMENTS: Department[] = [
  { id: '1', name: 'หอผู้ป่วยศัลยกรรมอุบัติเหตุ', category: 'Surgery' },
  { id: '2', name: 'หอผู้ป่วยกุมารเวชกรรม', category: 'Pediatrics' },
  { id: '3', name: 'หอผู้ป่วยศัลยกรรมชาย 1', category: 'Surgery' },
  { id: '4', name: 'หอผู้ป่วยศัลยกรรมหญิง', category: 'Surgery' },
  { id: '5', name: 'หอผู้ป่วยศัลยกรรมชาย 2', category: 'Surgery' },
  { id: '6', name: 'หอผู้ป่วยศัลยกรรมกระดูกหญิง', category: 'Orthopedics' },
  { id: '7', name: 'หอผู้ป่วยศัลยกรรมกระดูกชาย', category: 'Orthopedics' },
  { id: '8', name: 'หอผู้ป่วยพิเศษ Premium', category: 'Premium' },
  { id: '9', name: 'หอผู้ป่วยโรคติดเชื้อ', category: 'Infectious' },
  { id: '10', name: 'อาคาร 5 ชั้น', category: 'Building' },
  { id: '11', name: 'หอผู้ป่วยพิเศษ 5', category: 'Premium' },
  { id: '12', name: 'หอผู้ป่วยพิเศษ 4', category: 'Premium' },
  { id: '13', name: 'หอผู้ป่วยกึ่งวิกฤติอายุรกรรม', category: 'Internal' },
  { id: '14', name: 'หอผู้ป่วย ตา หู คอ จมูก', category: 'ENT' },
  { id: '15', name: 'ห้องผู้ป่วยหนักอายุรกรรม 2', category: 'Internal' },
  { id: '16', name: 'อาคาร 9 ชั้น', category: 'Building' },
  { id: '17', name: 'หออภิบาลผู้ป่วยวิกฤติโรคหัวใจ', category: 'Cardiology' },
  { id: '18', name: 'พิเศษ VIP', category: 'VIP' },
  { id: '19', name: 'หอผู้ป่วยอายุกรรมหญิง 1', category: 'Internal' },
  { id: '20', name: 'หอผู้ป่วยอายุกรรมหญิง 2', category: 'Internal' },
  { id: '21', name: 'หอผู้ป่วยนารีเวช', category: 'Gynecology' },
  { id: '22', name: 'หอผู้ป่วยหลังคลอด', category: 'Postpartum' },
  { id: '23', name: 'หอผู้ป่วยอายุกรรมชาย 1', category: 'Internal' },
  { id: '24', name: 'หอผู้ป่วยอายุกรรมชาย 2', category: 'Internal' },
  { id: '25', name: 'อาคาร 8 ชั้น', category: 'Building' },
  { id: '26', name: 'ห้องผู้หนักอายุรกรรม 1', category: 'Internal' },
  { id: '27', name: 'ไตเทียม', category: 'Dialysis' },
  { id: '28', name: 'ห้องผู้หนักศัลยกรรม 2', category: 'Surgery' },
  { id: '29', name: 'NICU', category: 'Neonatal' },
  { id: '30', name: 'SNB', category: 'Special' },
  { id: '31', name: 'ห้องคลอด', category: 'Delivery' },
  { id: '32', name: 'OR', category: 'Operating' },
  { id: '33', name: 'OR minor', category: 'Operating' },
  { id: '34', name: 'ตึกอื่นๆ', category: 'Other' },
  { id: '35', name: 'ER', category: 'Emergency' }
];

// เพิ่มผู้ป่วยที่จำหน่ายแล้ว
export const addDischargedPatient = async (patientData: Omit<DischargedPatient, 'id' | 'createdAt'>): Promise<string> => {
  try {
    const dischargedCollection = collection(db, 'dischargedPatients');
    const docRef = await addDoc(dischargedCollection, {
      ...patientData,
      createdAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding discharged patient:', error);
    throw error;
  }
};

// ดึงข้อมูลผู้ป่วยที่จำหน่ายแล้วทั้งหมด
export const getDischargedPatients = async (): Promise<DischargedPatient[]> => {
  try {
    const dischargedCollection = collection(db, 'dischargedPatients');
    const q = query(dischargedCollection, orderBy('dischargeDate', 'desc'));
    const snapshot = await getDocs(q);
    
    const patients: DischargedPatient[] = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      patients.push({
        ...data,
        id: doc.id,
        dischargeDate: data.dischargeDate?.toDate() || new Date(),
        createdAt: data.createdAt?.toDate() || new Date()
      } as DischargedPatient);
    });
    
    return patients;
  } catch (error) {
    console.error('Error getting discharged patients:', error);
    return [];
  }
};

// Real-time listener สำหรับข้อมูลผู้ป่วยที่จำหน่ายแล้ว
export const onDischargedPatientsChange = (callback: (patients: DischargedPatient[]) => void) => {
  const dischargedCollection = collection(db, 'dischargedPatients');
  const q = query(dischargedCollection, orderBy('dischargeDate', 'desc'));
  
  return onSnapshot(q, (snapshot) => {
    const patients: DischargedPatient[] = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      patients.push({
        ...data,
        id: doc.id,
        dischargeDate: data.dischargeDate?.toDate() || new Date(),
        createdAt: data.createdAt?.toDate() || new Date()
      } as DischargedPatient);
    });
    
    callback(patients);
  });
};
