import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Tabs,
  Tab,
  Typography,
  Paper,
  Switch,
  FormControlLabel,
  Alert,
  Chip
} from '@mui/material';
import {
  Bed as BedIcon,
  Queue as QueueIcon,
  Person as PersonIcon,
  Cancel as CancelIcon
} from '@mui/icons-material';
import BedManagement from './BedManagement';
import QueueTable from './QueueTable';
import DischargedPatientsTable from './DischargedPatientsTable';
import CanceledPatientsTable from './CanceledPatientsTable';
import NewBookingNotification from './NewBookingNotification';
import { useBookingContext } from '../../contexts/BookingContext';
import { useAuth } from '../../contexts/AuthContext';
import { Booking } from '../../types';
import { 
  updateNotificationStatus, 
  getNotificationStatus, 
  onNotificationStatusChange,
  NotificationStatusWithDate 
} from '../../firebase/notificationService';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`admin-tabpanel-${index}`}
      aria-labelledby={`admin-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const AdminDashboard: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [newBookings, setNewBookings] = useState<Booking[]>([]);
  const [readBookings, setReadBookings] = useState<Set<string>>(new Set());
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const { user } = useAuth();

  const { allBookings } = useBookingContext();

  // ตรวจสอบการจองใหม่จาก User (ไม่รวมการจองเร่งด่วนจากแอดมิน)
  const userBookings = useMemo(() => {
    return allBookings.filter(booking => 
      booking.userId !== 'admin' && 
      !booking.isUrgent && 
      !booking.urgentReason
    );
  }, [allBookings]);

  // ตรวจสอบการจองที่ยังไม่ได้ยืนยัน
  const pendingBookings = useMemo(() => {
    return userBookings.filter(booking => 
      booking.status === 'pending'
    );
  }, [userBookings]);

  // ตรวจสอบการจองใหม่ที่ยังไม่ได้อ่าน
  const unreadBookings = useMemo(() => {
    return userBookings.filter(booking => 
      !readBookings.has(booking.id) && 
      booking.status === 'pending'
    );
  }, [userBookings, readBookings]);

  // อัปเดตจำนวนการแจ้งเตือน
  useEffect(() => {
    setNotificationCount(unreadBookings.length);
  }, [unreadBookings]);

  // โหลดสถานะการอ่านการแจ้งเตือนจาก database
  useEffect(() => {
    if (user?.uid) {
      // โหลดข้อมูลเริ่มต้น
      const loadNotificationStatus = async () => {
        try {
          setIsLoadingNotifications(true);
          const status = await getNotificationStatus(user.uid);
          if (status) {
            setReadBookings(new Set(status.readBookings));
            console.log('โหลดสถานะการแจ้งเตือนสำเร็จ:', status.readBookings.length, 'รายการ');
          } else {
            console.log('ไม่มีสถานะการแจ้งเตือนในฐานข้อมูล');
          }
        } catch (error) {
          console.error('Error loading notification status:', error);
        } finally {
          setIsLoadingNotifications(false);
        }
      };

      loadNotificationStatus();

      // ตั้งค่า real-time listener
      const unsubscribe = onNotificationStatusChange(user.uid, (status) => {
        if (status) {
          setReadBookings(new Set(status.readBookings));
          console.log('อัปเดตสถานะการแจ้งเตือน real-time:', status.readBookings.length, 'รายการ');
        }
      });

      return () => unsubscribe();
    }
  }, [user?.uid]);

  // ตรวจสอบการจองใหม่ (สำหรับ popup แจ้งเตือน)
  useEffect(() => {
    if (unreadBookings.length > 0 && !notificationOpen) {
      console.log('พบการจองใหม่:', unreadBookings.length, 'รายการ');
      setNewBookings(unreadBookings);
      setNotificationOpen(true);
    }
  }, [unreadBookings, notificationOpen]);

  // Debug log
  console.log('=== ADMIN DASHBOARD RENDER ===');
  console.log('tabValue:', tabValue);
  console.log('soundEnabled:', soundEnabled);
  console.log('User bookings count:', userBookings.length);
  console.log('Pending bookings:', pendingBookings.length);
  console.log('Unread bookings:', unreadBookings.length);
  console.log('New bookings for notification:', newBookings.length);
  console.log('Read bookings count:', readBookings.size);
  console.log('Notification count:', notificationCount);
  console.log('Is loading notifications:', isLoadingNotifications);
  console.log('User ID:', user?.uid);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  // จัดการการแจ้งเตือน
  const handleNotificationClose = async () => {
    if (!user?.uid) return;

    try {
      setIsLoadingNotifications(true);
      
      // บันทึกลง database
      const bookingIds = newBookings.map(booking => booking.id);
      console.log('บันทึกสถานะการอ่านการแจ้งเตือน:', bookingIds);
      
      const success = await updateNotificationStatus(user.uid, bookingIds);
      
      if (success) {
        // อัปเดต local state
        const newReadBookings = new Set(readBookings);
        newBookings.forEach(booking => {
          newReadBookings.add(booking.id);
        });
        setReadBookings(newReadBookings);
        
        // รีเซ็ตการแจ้งเตือน
        setNotificationOpen(false);
        setNewBookings([]);
        setNotificationCount(0);
        
        console.log('บันทึกสถานะการแจ้งเตือนสำเร็จ');
      } else {
        console.error('ไม่สามารถบันทึกสถานะการแจ้งเตือนได้');
        alert('เกิดข้อผิดพลาดในการบันทึกสถานะการแจ้งเตือน กรุณาลองใหม่อีกครั้ง');
      }
    } catch (error) {
      console.error('Error saving notification status:', error);
      alert('เกิดข้อผิดพลาดในการบันทึกสถานะการแจ้งเตือน กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsLoadingNotifications(false);
    }
  };



  const tabs = [
    {
      label: 'จัดการเตียง',
      icon: <BedIcon />,
      component: <BedManagement />
    },
    {
      label: 'รายการจอง',
      icon: <QueueIcon />,
      component: <QueueTable soundEnabled={soundEnabled} />
    },
    {
      label: 'ผู้ป่วยที่จำหน่ายแล้ว',
      icon: <PersonIcon />,
      component: <DischargedPatientsTable />
    },
    {
      label: 'รายการผู้ป่วยยกเลิก',
      icon: <CancelIcon />,
      component: <CanceledPatientsTable />
    }
  ];

  return (
    <Box sx={{
      '@keyframes pulse': {
        '0%': {
          transform: 'scale(1)',
          opacity: 1
        },
        '50%': {
          transform: 'scale(1.05)',
          opacity: 0.8
        },
        '100%': {
          transform: 'scale(1)',
          opacity: 1
        }
      },
      '@keyframes notification-bounce': {
        '0%, 100%': {
          transform: 'translateY(0)',
          opacity: 0.8
        },
        '50%': {
          transform: 'translateY(-5px)',
          opacity: 1
        }
      }
    }}>
      {/* Header */}
      <Paper elevation={2} sx={{ p: 3, mb: 3, backgroundColor: '#1976d2', color: 'white' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h4" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
              🏥 จัดการเตียงไอซียู
              {pendingBookings.length > 0 && (
                <Chip
                  label={`⏳ ${pendingBookings.length} รายการที่ยังไม่ยืนยันการจอง`}
                  color="warning"
                  size="small"
                  sx={{ 
                    ml: 2, 
                    fontFamily: 'Kanit', 
                    fontWeight: 'bold',
                    animation: 'pulse 2s infinite'
                  }}
                />
              )}
              {notificationCount > 0 && (
                <Chip
                  label={`🔔 ${notificationCount} การจองใหม่`}
                  color="error"
                  size="small"
                  sx={{ 
                    ml: 2, 
                    fontFamily: 'Kanit', 
                    fontWeight: 'bold',
                    animation: 'notification-bounce 2s infinite'
                  }}
                />
              )}
            </Typography>
            <Typography variant="body1" sx={{ fontFamily: 'Kanit', opacity: 0.9 }}>
              จัดการเตียง และรายการจอง (รวมการจองเร่งด่วน)
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                  color="secondary"
                />
              }
              label={
                <Typography sx={{ fontFamily: 'Kanit', color: 'white' }}>
                  🔊 เสียงแจ้งเตือน
                </Typography>
              }
            />
            
            {/* แสดงสถานะการแจ้งเตือน */}
            {isLoadingNotifications && (
              <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: 'rgba(255,255,255,0.8)' }}>
                🔄 กำลังโหลดสถานะการแจ้งเตือน...
              </Typography>
            )}
            
            {!isLoadingNotifications && notificationCount > 0 && (
              <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: 'rgba(255,255,255,0.9)' }}>
                📢 มีการจองใหม่ {notificationCount} รายการที่ยังไม่ได้อ่าน
              </Typography>
            )}
          </Box>
        </Box>
      </Paper>

      {/* Notification */}
      <Alert severity="info" sx={{ mb: 3, fontFamily: 'Kanit' }}>
        💡 <strong>คำแนะนำ:</strong> ใช้แท็บด้านล่างเพื่อจัดการฟีเจอร์ต่างๆ ของระบบ
        {notificationCount > 0 && (
          <Box sx={{ mt: 1 }}>
            🔔 <strong>การแจ้งเตือน:</strong> มีการจองใหม่ {notificationCount} รายการที่รอการตรวจสอบ
          </Box>
        )}
      </Alert>

      {/* Tabs */}
      <Paper elevation={2}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            aria-label="admin dashboard tabs"
            sx={{
              '& .MuiTab-root': {
                fontFamily: 'Kanit',
                fontWeight: 'bold',
                minHeight: 64,
                fontSize: '1rem'
              }
            }}
          >
            {tabs.map((tab, index) => (
              <Tab
                key={index}
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {tab.icon}
                    {tab.label}
                  </Box>
                }
                id={`admin-tab-${index}`}
                aria-controls={`admin-tabpanel-${index}`}
              />
            ))}
          </Tabs>
        </Box>

        {/* Tab Panels */}
        {tabs.map((tab, index) => (
          <TabPanel key={index} value={tabValue} index={index}>
            {tab.component}
          </TabPanel>
        ))}
      </Paper>

      {/* การแจ้งเตือนการจองใหม่ */}
      <NewBookingNotification
        newBookings={newBookings}
        open={notificationOpen}
        onClose={handleNotificationClose}
        soundEnabled={soundEnabled}
      />
    </Box>
  );
};

export default AdminDashboard;
