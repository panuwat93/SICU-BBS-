import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  IconButton,
  Typography,
  Box,
  Badge,
  Button,
  Divider,
  CircularProgress,
  Alert
} from '@mui/material';
import {
  Notifications as NotificationIcon,
  Close as CloseIcon,
  Delete as DeleteIcon,
  CheckCircle as CheckIcon,
  ClearAll as ClearAllIcon
} from '@mui/icons-material';
import { useNotification } from '../../contexts/NotificationContext';

const NotificationPanel: React.FC = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { 
    notifications, 
    unreadCount, 
    markAsRead, 
    removeNotification, 
    clearAll, 
    isLoading, 
    error 
  } = useNotification();

  const handleNotificationClick = async (notification: any) => {
    try {
      console.log('Notification clicked:', notification.type, 'for user role:', user?.role);
      
      // ทำเครื่องหมายว่าอ่านแล้ว
      await markAsRead(notification.id);
      
      // ปิด notification panel
      setOpen(false);
      
      // รอสักครู่แล้วค่อยนำทาง
      setTimeout(() => {
        // ไปยังหน้าที่เกี่ยวข้องตามประเภทการแจ้งเตือน
        if (notification.type === 'new-booking') {
          // สำหรับ Admin: ไปหน้า Queue Table (แท็บที่ 1)
          if (user?.role === 'admin') {
            const targetUrl = '/admin?tab=1';
            console.log('Navigating admin to:', targetUrl, '(รายการจอง)');
            navigate(targetUrl, { replace: true });
          } else {
            console.log('Navigating user to /user for new-booking');
            navigate('/user', { replace: true });
          }
        } else if (notification.type === 'booking-confirmed' || 
                   notification.type === 'bed-assigned-sicu1' || 
                   notification.type === 'bed-assigned-sicu2') {
          // สำหรับ User: ไปหน้า User Bookings
          console.log('Navigating user to /user for user notification');
          navigate('/user', { replace: true });
        } else {
          // กรณีอื่นๆ: ไปหน้า Dashboard ตาม role
          if (user?.role === 'admin') {
            console.log('Navigating admin to /admin for other notification');
            navigate('/admin', { replace: true });
          } else {
            console.log('Navigating user to /user for other notification');
            navigate('/user', { replace: true });
          }
        }
      }, 100);
      
    } catch (error) {
      console.error('Error handling notification click:', error);
      // กรณีเกิดข้อผิดพลาด ให้ไปหน้า Dashboard ตาม role
      setTimeout(() => {
        if (user?.role === 'admin') {
          navigate('/admin', { replace: true });
        } else {
          navigate('/user', { replace: true });
        }
      }, 100);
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
        return '#f44336'; // แดง
      case 'booking-confirmed':
        return '#4caf50'; // เขียว
      case 'bed-assigned-sicu1':
      case 'bed-assigned-sicu2':
        return '#2196f3'; // น้ำเงิน
      default:
        return '#ff9800'; // ส้ม
    }
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'เมื่อสักครู่';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} นาทีที่แล้ว`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} ชั่วโมงที่แล้ว`;
    return `${Math.floor(diffInSeconds / 86400)} วันที่แล้ว`;
  };

  return (
    <>
      <IconButton
        color="inherit"
        onClick={() => setOpen(true)}
        sx={{ position: 'relative' }}
      >
        <Badge badgeContent={unreadCount} color="error">
          <NotificationIcon />
        </Badge>
      </IconButton>

      <Drawer
        anchor="right"
        open={open}
        onClose={() => setOpen(false)}
        PaperProps={{
          sx: { 
            width: { xs: '100%', sm: 450 }, 
            fontFamily: 'Kanit',
            backgroundColor: '#fafafa'
          }
        }}
      >
        <Box sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
          {/* Header */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1 }}>
              <NotificationIcon color="primary" />
              การแจ้งเตือน ({unreadCount})
            </Typography>
            <IconButton onClick={() => setOpen(false)}>
              <CloseIcon />
            </IconButton>
          </Box>

          {/* Error Alert */}
          {error && (
            <Alert severity="error" sx={{ mb: 2, fontFamily: 'Kanit' }}>
              {error}
            </Alert>
          )}

          {/* Action Buttons */}
          <Box sx={{ mb: 2, display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<ClearAllIcon />}
              onClick={clearAll}
              disabled={notifications.length === 0}
              sx={{ fontFamily: 'Kanit' }}
            >
              ลบทั้งหมด
            </Button>
          </Box>

          <Divider sx={{ mb: 2 }} />

          {/* Content */}
          <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
            {isLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            ) : notifications.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <NotificationIcon sx={{ fontSize: 60, color: '#ccc', mb: 2 }} />
                <Box 
                  component="span"
                  sx={{ 
                    fontFamily: 'Kanit',
                    fontSize: '0.875rem',
                    color: 'text.secondary',
                    lineHeight: 1.43
                  }}
                >
                  ไม่มีการแจ้งเตือน
                </Box>
              </Box>
            ) : (
              <List sx={{ p: 0 }}>
                {notifications.map((notification) => (
                  <ListItem
                    key={notification.id}
                    sx={{
                      backgroundColor: notification.isRead ? '#f8f9fa' : '#fff',
                      border: notification.isRead ? '1px solid #e9ecef' : '2px solid #007bff',
                      borderRadius: 2,
                      mb: 1,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        backgroundColor: notification.isRead ? '#e9ecef' : '#f8f9fa',
                        transform: 'translateY(-1px)',
                        boxShadow: 2
                      }
                    }}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <ListItemIcon>
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: '50%',
                          backgroundColor: getNotificationColor(notification.type),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white',
                          fontSize: '1.2rem'
                        }}
                      >
                        {getNotificationIcon(notification.type)}
                      </Box>
                    </ListItemIcon>
                    
                                         {/* Content Area - แทน ListItemText */}
                     <Box sx={{ flexGrow: 1, minWidth: 0, mr: 1 }}>
                       {/* Title */}
                       <Box 
                         sx={{ 
                           fontWeight: notification.isRead ? 'normal' : 'bold',
                           color: notification.isRead ? '#6c757d' : '#212529',
                           fontSize: '0.875rem',
                           lineHeight: 1.43,
                           mb: 0.5,
                           overflow: 'hidden',
                           textOverflow: 'ellipsis',
                           whiteSpace: 'nowrap'
                         }}
                       >
                         {notification.title}
                       </Box>
                       
                       {/* Message */}
                       <Box 
                         sx={{ 
                           color: notification.isRead ? '#6c757d' : '#495057',
                           fontSize: '0.875rem',
                           lineHeight: 1.43,
                           mb: 0.5,
                           overflow: 'hidden',
                           textOverflow: 'ellipsis',
                           whiteSpace: 'nowrap'
                         }}
                       >
                         {notification.message}
                       </Box>
                       
                       {/* Time */}
                       <Box 
                         sx={{ 
                           color: 'text.secondary',
                           fontStyle: 'italic',
                           fontSize: '0.75rem',
                           lineHeight: 1.66
                         }}
                       >
                         {formatTimeAgo(notification.createdAt)}
                       </Box>
                     </Box>

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      {!notification.isRead && (
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(notification.id);
                          }}
                          sx={{ 
                            color: 'success.main',
                            '&:hover': { backgroundColor: 'rgba(76, 175, 80, 0.1)' }
                          }}
                          title="ทำเครื่องหมายว่าอ่านแล้ว"
                        >
                          <CheckIcon fontSize="small" />
                        </IconButton>
                      )}
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeNotification(notification.id);
                        }}
                        sx={{ 
                          color: 'error.main',
                          '&:hover': { backgroundColor: 'rgba(244, 67, 54, 0.1)' }
                        }}
                        title="ลบการแจ้งเตือน"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </ListItem>
                ))}
              </List>
            )}
          </Box>
        </Box>
      </Drawer>
    </>
  );
};

export default NotificationPanel;
