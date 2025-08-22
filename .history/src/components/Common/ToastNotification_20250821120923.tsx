import React, { useEffect, useState } from 'react';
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

  // เล่นเสียงแจ้งเตือน
  const playNotificationSound = (soundFile: string) => {
    try {
      const audio = new Audio(`/${soundFile}`);
      audio.volume = 0.7;
      audio.play().catch(console.error);
    } catch (error) {
      console.error('Error playing notification sound:', error);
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
    
    if (unreadNotifications.length > 0 && !open) {
      const latest = unreadNotifications[0];
      
      // ตรวจสอบว่าเป็นการแจ้งเตือนใหม่จริงๆ หรือไม่ (สร้างใน 1 นาทีที่ผ่านมา)
      const now = new Date();
      const notificationTime = latest.createdAt;
      const timeDiff = now.getTime() - notificationTime.getTime();
      
      if (timeDiff < 1 * 60 * 1000) { // 1 นาที
        // ตรวจสอบว่า notification มี id หรือไม่
        if (latest.id) {
          console.log('Showing notification:', latest.id, latest.title);
          setCurrentNotification(latest);
          setOpen(true);
          
          // ไม่เล่นเสียงทันทีเมื่อรีเฟรชหน้า - รอให้ผู้ใช้ interact ก่อน
          // เล่นเสียงเฉพาะเมื่อมีการแจ้งเตือนใหม่จริงๆ
          if (latest.soundFile && !isInitialLoad) {
            playNotificationSound(latest.soundFile);
          }
        } else {
          console.warn('Notification without ID, skipping:', latest);
        }
      } else {
        console.log('Skipping old notification:', latest.title, 'created', timeDiff / 1000, 'seconds ago');
      }
    }
  }, [notifications, open, user, isInitialLoad]);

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
    
    // ทำเครื่องหมายว่าอ่านแล้วเมื่อปิดการแจ้งเตือน
    if (currentNotification && currentNotification.id) {
      console.log('Marking notification as read:', currentNotification.id);
      markAsRead(currentNotification.id);
      
      // รอให้ markAsRead เสร็จก่อนปิด
      setTimeout(() => {
        setOpen(false);
        setCurrentNotification(null);
        console.log('Notification closed and marked as read');
      }, 100);
    } else {
      console.warn('No valid notification ID to mark as read, closing anyway');
      setOpen(false);
      setCurrentNotification(null);
    }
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
    <Snackbar
      open={open}
      autoHideDuration={null} // ไม่ปิดอัตโนมัติ - ต้องกดปิดเอง
      onClose={handleClose}
      anchorOrigin={{ vertical: 'center', horizontal: 'center' }} // ตรงกลางจอ
      sx={{
        '& .MuiSnackbar-root': {
          zIndex: 9999
        }
      }}
    >
      <Alert
        onClose={handleClose}
        severity={getNotificationColor(currentNotification.type)}
        sx={{ 
          width: '100%',
          maxWidth: 500, // เพิ่มขนาดให้ใหญ่ขึ้น
          fontFamily: 'Kanit',
          '& .MuiAlert-message': {
            width: '100%'
          },
          boxShadow: 6, // เพิ่มเงาให้เด่นขึ้น
          borderRadius: 3,
          border: '2px solid',
          borderColor: 'primary.main',
          backgroundColor: 'background.paper'
        }}
        action={
          <IconButton
            color="inherit"
            size="medium" // เพิ่มขนาดปุ่ม
            onClick={handleClose}
            sx={{ 
              '&:hover': {
                backgroundColor: 'rgba(255,255,255,0.2)'
              }
            }}
          >
            <CloseIcon />
          </IconButton>
        }
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <span style={{ fontSize: '2rem' }}> {/* เพิ่มขนาดไอคอน */}
            {getNotificationIcon(currentNotification.type)}
          </span>
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}> {/* เพิ่มขนาดหัวข้อ */}
            {currentNotification.title}
          </Typography>
        </Box>
        
        <Typography variant="body1" sx={{ mb: 2, lineHeight: 1.5, fontSize: '1rem' }}> {/* เพิ่มขนาดข้อความ */}
          {currentNotification.message}
        </Typography>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}> {/* เพิ่มขนาดเวลา */}
            {currentNotification.createdAt.toLocaleString('th-TH')}
          </Typography>
          
          <Chip
            label="ใหม่"
            size="medium" // เพิ่มขนาด chip
            color="primary"
            sx={{ 
              fontFamily: 'Kanit',
              fontSize: '0.8rem',
              height: 24,
              fontWeight: 'bold'
            }}
          />
        </Box>
      </Alert>
    </Snackbar>
  );
};

export default ToastNotification;
