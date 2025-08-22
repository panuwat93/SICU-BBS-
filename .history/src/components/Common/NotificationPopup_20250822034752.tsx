import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Chip,
  Divider,
  IconButton,
  Paper
} from '@mui/material';
import {
  Close as CloseIcon,
  Person as PersonIcon,
  LocalHospital as HospitalIcon,
  Schedule as ScheduleIcon,
  LocationOn as LocationIcon,
  Warning as WarningIcon,
  Bed as BedIcon
} from '@mui/icons-material';
import { NotificationData } from '../../firebase/notificationService';
import { notificationService } from '../../firebase/notificationService';
import { useNotification } from '../../contexts/NotificationContext';
import { useAuth } from '../../contexts/AuthContext';

const NotificationPopup: React.FC = () => {
  const { currentNotification, showNotification, closeNotificationPopup } = useNotification();
  const { user } = useAuth();
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (showNotification && currentNotification) {
      // เล่นเสียงแจ้งเตือนอัตโนมัติ
      const soundKey = getSoundKey(currentNotification);
      if (soundKey) {
        notificationService.playNotificationSound(soundKey);
      }
    }
  }, [showNotification, currentNotification]);

  const getSoundKey = (notification: NotificationData) => {
    switch (notification.type) {
      case 'new-booking':
        return 'new-booking';
      case 'booking-confirmed':
        return 'booking-confirmed';
      case 'bed-assigned':
        return notification.data.bedType?.startsWith('SICU1') ? 'bed-assigned-sicu1' : 'bed-assigned-sicu2';
      default:
        return null;
    }
  };

  const handleClose = async () => {
    setIsClosing(true);
    
    // อัปเดตสถานะการอ่านก่อนปิด popup
    if (currentNotification?.id) {
      try {
        await notificationService.markAsRead(currentNotification.id);
        console.log('✅ Notification marked as read:', currentNotification.id);
      } catch (error) {
        console.error('❌ Error marking notification as read:', error);
      }
    }
    
    // ปิด popup หลังจาก delay เล็กน้อย
    setTimeout(() => {
      setIsClosing(false);
      closeNotificationPopup();
    }, 200);
  };

  const formatDateTime = (dateTimeString: string) => {
    try {
      const date = new Date(dateTimeString);
      return date.toLocaleString('th-TH', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateTimeString;
    }
  };

  // ตรวจสอบว่าผู้ใช้ล็อกอินแล้วและมีข้อมูลครบถ้วน
  if (!user || !user.uid || !user.role) {
    console.log('🚫 User not authenticated, hiding notification popup');
    return null;
  }

  // ตรวจสอบว่ามีการแจ้งเตือนหรือไม่
  if (!currentNotification || !showNotification) {
    console.log('🚫 No notification to show');
    return null;
  }

  // ตรวจสอบเพิ่มเติมว่าการแจ้งเตือนนี้เป็นของผู้ใช้ที่ล็อกอินอยู่จริง
  // สำหรับแอดมิน: ตรวจสอบทั้ง uid และ role
  // สำหรับ user: ตรวจสอบ uid เท่านั้น
  let shouldShow = false;
  
  if (user.role === 'admin') {
    // แอดมินสามารถรับการแจ้งเตือนที่ส่งไปยัง 'admin' หรือ uid ของตัวเอง
    shouldShow = currentNotification.recipientId === 'admin' || currentNotification.recipientId === user.uid;
    console.log('🔍 Admin popup check:', {
      userRole: user.role,
      userUid: user.uid,
      notificationRecipientId: currentNotification.recipientId,
      shouldShow
    });
  } else {
    // User ธรรมดาตรวจสอบ uid เท่านั้น
    shouldShow = currentNotification.recipientId === user.uid;
    console.log('🔍 User popup check:', {
      userRole: user.role,
      userUid: user.uid,
      notificationRecipientId: currentNotification.recipientId,
      shouldShow
    });
  }
  
  if (!shouldShow) {
    console.log('🚫 Notification does not belong to current user, hiding popup');
    return null;
  }

  const getNotificationIcon = () => {
    switch (currentNotification.type) {
      case 'new-booking':
        return '🆕';
      case 'booking-confirmed':
        return '✅';
      case 'bed-assigned':
        return '🛏️';
      default:
        return '🔔';
    }
  };

  const getNotificationColor = () => {
    switch (currentNotification.type) {
      case 'new-booking':
        return '#1976d2'; // Blue
      case 'booking-confirmed':
        return '#4caf50'; // Green
      case 'bed-assigned':
        return '#ff9800'; // Orange
      default:
        return '#757575'; // Gray
    }
  };

  return (
    <Dialog
      open={showNotification}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
          border: `3px solid ${getNotificationColor()}`,
          overflow: 'hidden'
        }
      }}
      TransitionProps={{
        onExited: () => setIsClosing(false)
      }}
    >
      {/* Header */}
      <DialogTitle
        sx={{
          backgroundColor: getNotificationColor(),
          color: 'white',
          textAlign: 'center',
          py: 2,
          position: 'relative'
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          <Typography variant="h5" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
            {getNotificationIcon()} {currentNotification.title}
          </Typography>
        </Box>
        <IconButton
          onClick={handleClose}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: 'white'
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      {/* Content */}
      <DialogContent sx={{ p: 3 }}>
        <Box sx={{ mb: 2 }}>
          <Typography variant="body1" sx={{ fontFamily: 'Kanit', color: '#666', textAlign: 'center' }}>
            {currentNotification.message}
          </Typography>
        </Box>

        <Divider sx={{ my: 2 }} />

        {/* รายละเอียดผู้ป่วย */}
        <Paper elevation={1} sx={{ p: 2, backgroundColor: '#f8f9fa' }}>
          <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 2, color: '#333' }}>
            📋 รายละเอียดผู้ป่วย
          </Typography>
          
          <Box sx={{ display: 'grid', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <PersonIcon color="primary" />
              <Typography variant="body1" sx={{ fontFamily: 'Kanit', fontWeight: 500 }}>
                ชื่อผู้ป่วย: <span style={{ fontWeight: 'normal', color: '#666' }}>{currentNotification.data.patientName}</span>
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <HospitalIcon color="primary" />
              <Typography variant="body1" sx={{ fontFamily: 'Kanit', fontWeight: 500 }}>
                HN: <span style={{ fontWeight: 'normal', color: '#666' }}>{currentNotification.data.hn}</span>
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <WarningIcon color="primary" />
              <Typography variant="body1" sx={{ fontFamily: 'Kanit', fontWeight: 500 }}>
                การวินิจฉัย: <span style={{ fontWeight: 'normal', color: '#666' }}>{currentNotification.data.diagnosis}</span>
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <PersonIcon color="primary" />
              <Typography variant="body1" sx={{ fontFamily: 'Kanit', fontWeight: 500 }}>
                แพทย์: <span style={{ fontWeight: 'normal', color: '#666' }}>{currentNotification.data.doctor}</span>
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <ScheduleIcon color="primary" />
              <Typography variant="body1" sx={{ fontFamily: 'Kanit', fontWeight: 500 }}>
                วันที่ย้าย: <span style={{ fontWeight: 'normal', color: '#666' }}>{formatDateTime(currentNotification.data.moveDateTime)}</span>
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <LocationIcon color="primary" />
              <Typography variant="body1" sx={{ fontFamily: 'Kanit', fontWeight: 500 }}>
                หน่วยงาน: <span style={{ fontWeight: 'normal', color: '#666' }}>{currentNotification.data.ward}</span>
              </Typography>
            </Box>

            {currentNotification.data.reason && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <WarningIcon color="primary" />
                <Typography variant="body1" sx={{ fontFamily: 'Kanit', fontWeight: 500 }}>
                  เหตุผล: <span style={{ fontWeight: 'normal', color: '#666' }}>{currentNotification.data.reason}</span>
                </Typography>
              </Box>
            )}

            {currentNotification.data.bedType && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <BedIcon color="primary" />
                <Typography variant="body1" sx={{ fontFamily: 'Kanit', fontWeight: 500 }}>
                  เตียง: <span style={{ fontWeight: 'normal', color: '#666' }}>{currentNotification.data.bedType}</span>
                </Typography>
              </Box>
            )}

            {currentNotification.data.bedCard && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <BedIcon color="primary" />
                <Typography variant="body1" sx={{ fontFamily: 'Kanit', fontWeight: 500 }}>
                  เลขเตียง: <span style={{ fontWeight: 'normal', color: '#666' }}>{currentNotification.data.bedCard}</span>
                </Typography>
              </Box>
            )}
          </Box>
        </Paper>

        {/* เวลาที่ได้รับแจ้งเตือน */}
        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: '#999' }}>
            📅 ได้รับแจ้งเตือนเมื่อ: {new Date(currentNotification.timestamp).toLocaleString('th-TH')}
          </Typography>
        </Box>
      </DialogContent>

      {/* Actions */}
      <DialogActions sx={{ p: 3, justifyContent: 'center' }}>
        <Button
          onClick={handleClose}
          variant="contained"
          size="large"
          sx={{
            fontFamily: 'Kanit',
            fontWeight: 'bold',
            px: 4,
            py: 1.5,
            backgroundColor: getNotificationColor(),
            '&:hover': {
              backgroundColor: getNotificationColor(),
              opacity: 0.9
            }
          }}
        >
          ปิด
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default NotificationPopup;
