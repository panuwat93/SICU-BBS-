import { ref, push, onValue, off, set, get } from 'firebase/database';
import { realtimeDb } from './config';

export interface NotificationData {
  id?: string;
  type: 'new-booking' | 'booking-confirmed' | 'bed-assigned';
  recipientId: string; // admin หรือ userId
  recipientRole: 'admin' | 'user';
  title: string;
  message: string;
  data: {
    patientName: string;
    hn: string;
    diagnosis: string;
    doctor: string;
    moveDateTime: string;
    ward: string;
    reason: string;
    bedType?: string;
    bedCard?: string;
  };
  timestamp: number;
  isRead: boolean;
  soundFile: string;
}

export interface NotificationSound {
  'new-booking': string;
  'booking-confirmed': string;
  'bed-assigned-sicu1': string;
  'bed-assigned-sicu2': string;
}

const NOTIFICATION_SOUNDS: NotificationSound = {
  'new-booking': 'sounds/มีการจองใหม่.mp3',
  'booking-confirmed': 'sounds/ยืนยันการจอง.mp3',
  'bed-assigned-sicu1': 'sounds/ได้เตียงหนึ่ง.mp3',
  'bed-assigned-sicu2': 'sounds/ได้เตียงสอง.mp3'
};

class NotificationService {
  private audioElements: Map<string, HTMLAudioElement> = new Map();
  private listeners: Map<string, () => void> = new Map();

  constructor() {
    this.initializeAudioElements();
  }

  private initializeAudioElements() {
    console.log('🎵 Initializing audio elements...');
    
    // สร้าง audio elements สำหรับแต่ละเสียง
    Object.entries(NOTIFICATION_SOUNDS).forEach(([key, soundPath]) => {
      try {
        console.log(`🎵 Creating audio element for: ${key} -> ${soundPath}`);
        
        const audio = new Audio(soundPath);
        audio.preload = 'auto';
        
        // เพิ่ม event listeners เพื่อ debug
        audio.addEventListener('loadstart', () => {
          console.log(`🔄 Audio loading started: ${key}`);
        });
        
        audio.addEventListener('canplaythrough', () => {
          console.log(`✅ Audio ready to play: ${key}`);
        });
        
        audio.addEventListener('error', (e) => {
          console.error(`❌ Audio error for ${key}:`, e);
          console.error(`❌ Audio error details:`, {
            error: audio.error,
            src: audio.src,
            networkState: audio.networkState,
            readyState: audio.readyState
          });
        });
        
        this.audioElements.set(key, audio);
        console.log(`✅ Audio element created successfully: ${key}`);
        
      } catch (error) {
        console.error(`❌ Error creating audio element for ${key}:`, error);
      }
    });
    
    console.log(`🎵 Audio initialization complete. Total elements: ${this.audioElements.size}`);
    console.log(`🔍 Available audio keys:`, Array.from(this.audioElements.keys()));
  }

  // ส่งการแจ้งเตือนใหม่
  async sendNotification(notification: Omit<NotificationData, 'id' | 'timestamp' | 'isRead'>): Promise<string> {
    try {
      console.log('📤 Sending notification:', notification);
      
      const notificationRef = ref(realtimeDb, 'notifications');
      console.log('📍 Notification reference created');
      
      const newNotificationRef = push(notificationRef);
      console.log('🆔 New notification reference:', newNotificationRef.key);
      
      const fullNotification: NotificationData = {
        ...notification,
        id: newNotificationRef.key!,
        timestamp: Date.now(),
        isRead: false
      };
      
      console.log('📝 Full notification data:', fullNotification);
      
      await set(newNotificationRef, fullNotification);
      console.log('✅ Notification saved to database successfully');
      
      return newNotificationRef.key!;
    } catch (error) {
      console.error('❌ Error sending notification:', error);
      console.error('❌ Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : 'No stack trace',
        notification: notification
      });
      throw error;
    }
  }

  // ส่งการแจ้งเตือนการจองใหม่ไปยัง Admin
  async notifyAdminNewBooking(bookingData: any): Promise<void> {
    const notification: Omit<NotificationData, 'id' | 'timestamp' | 'isRead'> = {
      type: 'new-booking',
      recipientId: 'admin',
      recipientRole: 'admin',
      title: '🆕 การจองเตียงใหม่',
      message: `มีการจองเตียงใหม่จาก ${bookingData.userName}`,
      data: {
        patientName: bookingData.patientName,
        hn: bookingData.hn,
        diagnosis: bookingData.diagnosis,
        doctor: bookingData.doctor,
        moveDateTime: bookingData.moveDateTime,
        ward: bookingData.ward,
        reason: bookingData.reason
      },
      soundFile: NOTIFICATION_SOUNDS['new-booking']
    };

    await this.sendNotification(notification);
  }

  // ส่งการแจ้งเตือนการยืนยันการจองไปยัง User
  async notifyUserBookingConfirmed(bookingData: any): Promise<void> {
    const notification: Omit<NotificationData, 'id' | 'timestamp' | 'isRead'> = {
      type: 'booking-confirmed',
      recipientId: bookingData.userId,
      recipientRole: 'user',
      title: '✅ ยืนยันการจองเตียง',
      message: `การจองเตียงของคุณได้รับการยืนยันแล้ว`,
      data: {
        patientName: bookingData.patientName,
        hn: bookingData.hn,
        diagnosis: bookingData.diagnosis,
        doctor: bookingData.doctor,
        moveDateTime: bookingData.moveDateTime,
        ward: bookingData.ward,
        reason: bookingData.reason
      },
      soundFile: NOTIFICATION_SOUNDS['booking-confirmed']
    };

    await this.sendNotification(notification);
  }

  // ส่งการแจ้งเตือนการมอบเตียงไปยัง User
  async notifyUserBedAssigned(bookingData: any): Promise<void> {
    const bedType = bookingData.bedType;
    const soundKey = bedType?.startsWith('SICU1') ? 'bed-assigned-sicu1' : 'bed-assigned-sicu2';
    
    const notification: Omit<NotificationData, 'id' | 'timestamp' | 'isRead'> = {
      type: 'bed-assigned',
      recipientId: bookingData.userId,
      recipientRole: 'user',
      title: '🛏️ มอบเตียงแล้ว',
      message: `ผู้ป่วยได้รับการมอบเตียง ${bedType} แล้ว`,
      data: {
        patientName: bookingData.patientName,
        hn: bookingData.hn,
        diagnosis: bookingData.diagnosis,
        doctor: bookingData.doctor,
        moveDateTime: bookingData.moveDateTime,
        ward: bookingData.ward,
        reason: bookingData.reason,
        bedType: bookingData.bedType,
        bedCard: bookingData.bedCard
      },
      soundFile: NOTIFICATION_SOUNDS[soundKey]
    };

    await this.sendNotification(notification);
  }

  // ฟังการแจ้งเตือนแบบ real-time
  listenToNotifications(userId: string, role: 'admin' | 'user', callback: (notifications: NotificationData[]) => void): () => void {
    const notificationsRef = ref(realtimeDb, 'notifications');
    
    const listener = onValue(notificationsRef, (snapshot) => {
      const notifications: NotificationData[] = [];
      
      if (snapshot.exists()) {
        snapshot.forEach((childSnapshot) => {
          const notification = childSnapshot.val() as NotificationData;
          
          // กรองการแจ้งเตือนตามผู้รับ
          if (role === 'admin' && notification.recipientRole === 'admin') {
            notifications.push(notification);
          } else if (role === 'user' && notification.recipientId === userId) {
            notifications.push(notification);
          }
        });
      }
      
      // เรียงลำดับตามเวลา (ใหม่สุดก่อน)
      notifications.sort((a, b) => b.timestamp - a.timestamp);
      
      callback(notifications);
    });

    // เก็บ listener เพื่อใช้ในการยกเลิก
    const listenerKey = `${userId}-${role}`;
    this.listeners.set(listenerKey, () => off(notificationsRef, 'value', listener));
    
    // คืนค่าฟังก์ชันสำหรับยกเลิกการฟัง
    return () => {
      const cancelListener = this.listeners.get(listenerKey);
      if (cancelListener) {
        cancelListener();
        this.listeners.delete(listenerKey);
      }
    };
  }

  // เล่นเสียงแจ้งเตือน
  playNotificationSound(soundKey: keyof NotificationSound): void {
    try {
      const audio = this.audioElements.get(soundKey);
      if (audio) {
        console.log(`🔊 Playing sound: ${soundKey}`);
        console.log(`📁 Sound file path: ${audio.src}`);
        
        // รีเซ็ตเวลาและเล่นเสียง
        audio.currentTime = 0;
        
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              console.log(`✅ Sound played successfully: ${soundKey}`);
            })
            .catch(error => {
              console.error(`❌ Error playing sound ${soundKey}:`, error);
              console.error(`❌ Error details:`, {
                name: error.name,
                message: error.message,
                code: error.code
              });
              
              // แสดงข้อความแนะนำสำหรับ Autoplay Policy
              if (error.name === 'NotAllowedError') {
                console.warn(`⚠️ Autoplay blocked. User needs to interact with the page first.`);
              }
            });
        }
      } else {
        console.error(`❌ Audio element not found for sound: ${soundKey}`);
        console.log(`🔍 Available audio elements:`, Array.from(this.audioElements.keys()));
      }
    } catch (error) {
      console.error(`❌ Unexpected error playing sound ${soundKey}:`, error);
    }
  }

  // ทดสอบเสียง
  testSound(soundKey: keyof NotificationSound): void {
    this.playNotificationSound(soundKey);
  }

  // อัปเดตสถานะการอ่าน
  async markAsRead(notificationId: string): Promise<void> {
    const notificationRef = ref(realtimeDb, `notifications/${notificationId}`);
    await set(notificationRef, { isRead: true });
  }

  // ลบการแจ้งเตือน
  async deleteNotification(notificationId: string): Promise<void> {
    const notificationRef = ref(realtimeDb, `notifications/${notificationId}`);
    await set(notificationRef, null);
  }

  // ล้างการแจ้งเตือนทั้งหมด
  async clearAllNotifications(userId: string, role: 'admin' | 'user'): Promise<void> {
    const notificationsRef = ref(realtimeDb, 'notifications');
    const snapshot = await get(notificationsRef);
    
    if (snapshot.exists()) {
      const updates: { [key: string]: null } = {};
      
      snapshot.forEach((childSnapshot) => {
        const notification = childSnapshot.val() as NotificationData;
        
        if (role === 'admin' && notification.recipientRole === 'admin') {
          updates[childSnapshot.key!] = null;
        } else if (role === 'user' && notification.recipientId === userId) {
          updates[childSnapshot.key!] = null;
        }
      });
      
      await set(ref(realtimeDb, 'notifications'), updates);
    }
  }
}

export const notificationService = new NotificationService();
export default notificationService;
