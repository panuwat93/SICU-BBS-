import React, { useEffect, useState, useRef } from 'react';
import {
  Modal,
  Alert,
  IconButton,
  Box,
  Typography,
  Chip,
  Paper
} from '@mui/material';
import {
  Close as CloseIcon,
  Notifications as NotificationIcon
} from '@mui/icons-material';
import { useNotification } from '../../contexts/NotificationContext';
import { useAuth } from '../../contexts/AuthContext';

const ToastNotification: React.FC = () => {
  const { notifications, markAsRead } = useNotification();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [currentNotification, setCurrentNotification] = useState<any>(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [hasPlayedSound, setHasPlayedSound] = useState<Set<string>>(new Set());
  const [isClosing, setIsClosing] = useState(false);
  
  // ใช้ useRef เพื่อป้องกันการแจ้งเตือนซ้ำ
  const shownNotifications = useRef<Set<string>>(new Set());

  // เล่นเสียงแจ้งเตือน
  const playNotificationSound = (soundFile: string) => {
    try {
      console.log('Attempting to play sound:', soundFile);
      const audio = new Audio(`/${soundFile}`);
      audio.volume = 0.7;
      console.log('Audio element created, attempting to play...');
      audio.play().then(() => {
        console.log('Sound played successfully:', soundFile);
      }).catch((error) => {
        console.error('Error playing sound:', error);
      });
    } catch (error) {
      console.error('Error creating audio element:', error);
    }
  };

    // แสดงการแจ้งเตือนใหม่เฉพาะเมื่อล็อกอินแล้ว
  useEffect(() => {
    // ไม่แสดงการแจ้งเตือนถ้ายังไม่ได้ล็อกอิน
    if (!user) {
      setOpen(false);
      setCurrentNotification(null);
      return;
    }

    // ไม่แสดงการแจ้งเตือนเก่าที่มีอยู่แล้ว
    if (notifications.length === 0) {
      setOpen(false);
      setCurrentNotification(null);
      return;
    }

    // แสดงเฉพาะการแจ้งเตือนใหม่ที่ยังไม่ได้อ่าน
    const unreadNotifications = notifications.filter(n => !n.isRead);
    
    // ป้องกันการแจ้งเตือนซ้ำ
    if (unreadNotifications.length > 0 && !open && !isClosing && !currentNotification) {
      const latest = unreadNotifications[0];
      
      // ตรวจสอบว่าเป็นการแจ้งเตือนใหม่จริงๆ หรือไม่ (สร้างใน 1 นาทีที่ผ่านมา)
      const now = new Date();
      const notificationTime = latest.createdAt;
      const timeDiff = now.getTime() - notificationTime.getTime();
      
      if (timeDiff < 1 * 60 * 1000) { // 1 นาที
        // ตรวจสอบว่า notification มี id หรือไม่
        if (latest.id) {
          // ตรวจสอบว่าเป็นการแจ้งเตือนใหม่ที่ยังไม่เคยแสดง
          if (!shownNotifications.current.has(latest.id)) {
            console.log('Showing notification:', latest.id, latest.title);
            setCurrentNotification(latest);
            setOpen(true);
            
            // เพิ่มการแจ้งเตือนที่แสดงแล้วเข้า useRef
            shownNotifications.current.add(latest.id);
            
            // เล่นเสียงเมื่อมีการแจ้งเตือนใหม่
            console.log('Notification details:', {
              id: latest.id,
              type: latest.type,
              soundFile: latest.soundFile,
              hasPlayed: hasPlayedSound.has(latest.id),
              isInitialLoad
            });
            
            if (latest.soundFile && !hasPlayedSound.has(latest.id)) {
              console.log('Playing notification sound for:', latest.id, latest.soundFile);
              playNotificationSound(latest.soundFile);
              setHasPlayedSound(prev => new Set(prev).add(latest.id));
            } else {
              console.log('Sound conditions not met:', {
                 hasSoundFile: !!latest.soundFile,
                 isInitialLoad,
                 hasPlayed: hasPlayedSound.has(latest.id)
               });
            }
          } else {
            console.log('Notification already shown, skipping:', latest.id);
          }
        } else {
          console.warn('Notification without ID, skipping:', latest);
        }
      } else {
        console.log('Skipping old notification:', latest.title, 'created', timeDiff / 1000, 'seconds ago');
      }
    }
  }, [notifications, user, isInitialLoad]); // ลบ open, isClosing, currentNotification ออก

  // จัดการ initial load - ไม่แสดงการแจ้งเตือนเก่าเมื่อรีเฟรชหน้า
  useEffect(() => {
    if (user && notifications.length > 0) {
      // รอ 2 วินาทีแล้วค่อยตั้งค่า isInitialLoad เป็น false
      const timer = setTimeout(() => {
        setIsInitialLoad(false);
        console.log('Initial load completed, notifications will now play sound');
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [user, notifications.length]);

  const handleClose = () => {
    console.log('Closing notification, current:', currentNotification);
    
    // ตั้งค่า isClosing เพื่อป้องกัน useEffect ทำงานซ้ำ
    setIsClosing(true);
    
    // เก็บ ID ของการแจ้งเตือนปัจจุบัน
    const notificationId = currentNotification?.id;
    
    // ปิดการแจ้งเตือนทันที
    setOpen(false);
    setCurrentNotification(null);
    
    // ทำเครื่องหมายว่าอ่านแล้วหลังจากปิดแล้ว
    if (notificationId) {
      console.log('Marking notification as read:', notificationId);
      // ใช้ setTimeout เพื่อไม่ให้กระทบกับการแสดงผล
      setTimeout(() => {
        markAsRead(notificationId);
      }, 200);
    }
    
    // ล้าง hasPlayedSound เพื่อให้การแจ้งเตือนถัดไปสามารถเล่นเสียงได้
    setHasPlayedSound(new Set());
    
    // รีเซ็ต isClosing หลังจากปิดแล้ว
    setTimeout(() => {
      setIsClosing(false);
    }, 2000); // เพิ่มเวลาเป็น 2 วินาที
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new-booking':
        return '🏥';
      case 'booking-confirmed':
        return '✅';
      case 'bed-assigned-sicu1':
        return '🛏️';
      case 'bed-assigned-sicu2':
        return '🛏️';
      default:
        return '🔔';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'new-booking':
        return 'error';
      case 'booking-confirmed':
        return 'success';
      case 'bed-assigned-sicu1':
      case 'bed-assigned-sicu2':
        return 'info';
      default:
        return 'warning';
    }
  };

  // ไม่แสดงอะไรถ้ายังไม่ได้ล็อกอิน
  if (!user) return null;
  
  if (!currentNotification) return null;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999
      }}
    >
      <Paper
        elevation={6}
        sx={{
          width: '90%',
          maxWidth: 500,
          fontFamily: 'Kanit',
          borderRadius: 3,
          border: '2px solid',
          borderColor: 'primary.main',
          backgroundColor: 'background.paper',
          p: 3,
          position: 'relative'
        }}
      >
        {/* Close Button */}
        <IconButton
          onClick={handleClose}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: 'text.secondary',
            '&:hover': {
              backgroundColor: 'rgba(0,0,0,0.1)'
            }
          }}
        >
          <CloseIcon />
        </IconButton>

        {/* Content */}
        <Box sx={{ pr: 4 }}> {/* ให้ space สำหรับปุ่มปิด */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <span style={{ fontSize: '2rem' }}>
              {getNotificationIcon(currentNotification.type)}
            </span>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              {currentNotification.title}
            </Typography>
          </Box>
          
          <Typography variant="body1" sx={{ mb: 2, lineHeight: 1.5, fontSize: '1rem' }}>
            {currentNotification.message}
          </Typography>
          
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
              {currentNotification.createdAt.toLocaleString('th-TH')}
            </Typography>
            
            <Chip
              label="ใหม่"
              size="medium"
              color="primary"
              sx={{ 
                fontFamily: 'Kanit',
                fontSize: '0.8rem',
                height: 24,
                fontWeight: 'bold'
              }}
            />
          </Box>
        </Box>
      </Paper>
    </Modal>
  );
};

export default ToastNotification;
