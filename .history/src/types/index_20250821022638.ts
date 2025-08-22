export interface User {
  uid: string;
  username: string;
  displayName: string;
  role: 'admin' | 'user';
  createdAt: Date;
}

export interface Booking {
  id: string;
  patientName: string;
  hn: string;
  diagnosis: string;
  doctor: string;
  moveDateTime: string;
  ward: string;
  reason: string;
  status: 'pending' | 'confirmed' | 'bed-assigned' | 'patient-in-bed' | 'canceled-by-user' | 'canceled-by-admin' | 'rejected' | 'discharged';
  bedType: 'SICU1' | 'SICU2' | null;
  bedCard: string | null;
  createdAt: Date;
  bedAssignedAt: Date | null;
  patientBedInAt: Date | null;
  adminAcceptedAt: Date | null;
  bedInHistory: string[];
  userId: string;
  userName: string;
  urgentReason?: string;
  isUrgent?: boolean;
  cancelReason?: string;
  // ฟิลด์สำหรับติดตามการแจ้งเตือน
  notificationShown?: {
    confirmed?: boolean;      // แจ้งเตือนการยืนยันการจองแล้ว
    bedAssigned?: boolean;    // แจ้งเตือนการได้เตียงแล้ว
    adminRead?: boolean;      // แอดมินอ่านการจองใหม่แล้ว
  };
}

export interface QueueItem {
  id: string;
  bookingId: string;
  position: number;
  createdAt: Date;
  patientName: string;
  hn: string;
  diagnosis: string;
  doctor: string;
  ward: string;
  reason: string;
  userId: string;
  userName: string;
  urgentReason?: string;
  isUrgent?: boolean;
  cancelReason?: string;
}

export interface DischargedPatient {
  id: string;
  patientName: string;
  hn: string;
  diagnosis: string;
  doctor: string;
  ward: string;
  reason: string;
  bedCard: string;
  bedType: 'SICU1' | 'SICU2';
  dischargeType: 'transfer' | 'discharge' | 'dead';
  transferDepartment?: string; // สำหรับกรณีย้ายออก
  dischargeDate: Date;
  dischargedBy: string; // admin username
  adminId: string;
  createdAt: Date;
}

export interface Department {
  id: string;
  name: string;
  category: string;
}
