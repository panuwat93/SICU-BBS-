import React, { useState, useEffect } from 'react';
import {
  Box,
  Tabs,
  Tab,
  Typography,
  Paper,
  Container,
  Button,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Switch,
  FormControlLabel,
  Chip
} from '@mui/material';
import { Bed } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useBookingContext } from '../../contexts/BookingContext';
import BedStatusView from './BedStatusView';
import BookingForm from './BookingForm';
import UserBookingsTable from './UserBookingsTable';
import BookingConfirmationNotification from './BookingConfirmationNotification';
import { getNotificationStatus, updateNotificationStatus, onNotificationStatusChange } from '../../firebase/notificationService';

// Tab Panel Component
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
      id={`user-tabpanel-${index}`}
      aria-labelledby={`user-tab-${index}`}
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

// Tab Label Props
function a11yProps(index: number) {
  return {
    id: `user-tab-${index}`,
    'aria-controls': `user-tabpanel-${index}`,
  };
}

const UserDashboard: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [confirmationNotificationOpen, setConfirmationNotificationOpen] = useState(false);
  const [confirmedBookings, setConfirmedBookings] = useState<any[]>([]);
  const [readConfirmations, setReadConfirmations] = useState<Set<string>>(new Set());
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  
  const { user } = useAuth();
  const { allBookings } = useBookingContext();

  // ตรวจสอบการจองที่ได้รับการยืนยันแล้ว
  const confirmedUserBookings = allBookings.filter(booking => 
    booking.userId === user?.uid && 
    booking.status === 'confirmed'
  );

  // ตรวจสอบการยืนยันที่ยังไม่ได้อ่าน - เพิ่มการตรวจสอบว่าเป็นการยืนยันใหม่
  const unreadConfirmations = confirmedUserBookings.filter(booking => {
    // ตรวจสอบว่าไม่ได้อ่านแล้ว
    if (readConfirmations.has(booking.id)) {
      return false;
    }
    
    // ตรวจสอบว่าเป็นการยืนยันใหม่ (มี adminAcceptedAt และไม่เกิน 24 ชั่วโมง)
    if (booking.adminAcceptedAt) {
      const acceptedTime = new Date(booking.adminAcceptedAt);
      const now = new Date();
      const timeDiff = now.getTime() - acceptedTime.getTime();
      const hoursDiff = timeDiff / (1000 * 60 * 60);
      
      // ถ้าเป็นการยืนยันเกิน 24 ชั่วโมง ให้ถือว่าเก่าแล้ว
      if (hoursDiff > 24) {
        console.log('การยืนยันเก่าเกินไป:', booking.id, 'ยืนยันเมื่อ', hoursDiff.toFixed(2), 'ชั่วโมงที่แล้ว');
        return false;
      }
    }
    
    return true;
  });

  // อัปเดตจำนวนการแจ้งเตือน
  useEffect(() => {
    setNotificationCount(unreadConfirmations.length);
  }, [unreadConfirmations]);

  // โหลดสถานะการอ่านการแจ้งเตือนการยืนยัน
  useEffect(() => {
    if (user?.uid) {
      const loadNotificationStatus = async () => {
        try {
          setIsLoadingNotifications(true);
          console.log('กำลังโหลดสถานะการอ่านการแจ้งเตือนสำหรับ User:', user.uid);
          
          const status = await getNotificationStatus(user.uid);
          if (status) {
            console.log('โหลดสถานะการอ่านสำเร็จ:', status.readBookings.length, 'รายการ');
            setReadConfirmations(new Set(status.readBookings));
          } else {
            console.log('ไม่พบสถานะการอ่านการแจ้งเตือน');
            setReadConfirmations(new Set());
          }
        } catch (error) {
          console.error('Error loading notification status:', error);
          setReadConfirmations(new Set());
        } finally {
          setIsLoadingNotifications(false);
        }
      };

      loadNotificationStatus();

      // ตั้งค่า real-time listener
      const unsubscribe = onNotificationStatusChange(user.uid, (status) => {
        if (status) {
          console.log('Real-time update - สถานะการอ่านการแจ้งเตือน:', status.readBookings.length, 'รายการ');
          setReadConfirmations(new Set(status.readBookings));
        } else {
          console.log('Real-time update - ไม่พบสถานะการอ่านการแจ้งเตือน');
          setReadConfirmations(new Set());
        }
      });

      return () => unsubscribe();
    }
  }, [user?.uid]);

  // ตรวจสอบการยืนยันการจองใหม่ - รอให้โหลดข้อมูลเสร็จก่อน
  useEffect(() => {
    if (!isLoadingNotifications && unreadConfirmations.length > 0 && !confirmationNotificationOpen) {
      console.log('พบการยืนยันการจองใหม่:', unreadConfirmations.length, 'รายการ');
      console.log('รายละเอียดการยืนยัน:', unreadConfirmations.map(b => ({
        id: b.id,
        patientName: b.patientName,
        status: b.status,
        confirmedAt: b.adminAcceptedAt
      })));
      setConfirmedBookings(unreadConfirmations);
      setConfirmationNotificationOpen(true);
    }
  }, [unreadConfirmations, confirmationNotificationOpen, isLoadingNotifications]);

  // ทำเครื่องหมายการยืนยันเก่าให้เป็น "อ่านแล้ว" โดยอัตโนมัติ
  useEffect(() => {
    if (!isLoadingNotifications && user?.uid) {
      const markOldConfirmationsAsRead = async () => {
        try {
          // หาการยืนยันที่เก่าเกินไป (เกิน 24 ชั่วโมง)
          const oldConfirmations = confirmedUserBookings.filter(booking => {
            if (readConfirmations.has(booking.id)) {
              return false; // อ่านแล้ว
            }
            
            if (booking.adminAcceptedAt) {
              const acceptedTime = new Date(booking.adminAcceptedAt);
              const now = new Date();
              const timeDiff = now.getTime() - acceptedTime.getTime();
              const hoursDiff = timeDiff / (1000 * 60 * 60);
              
              return hoursDiff > 24; // เก่าเกิน 24 ชั่วโมง
            }
            
            return false;
          });
          
          if (oldConfirmations.length > 0) {
            console.log('พบการยืนยันเก่าที่ต้องทำเครื่องหมายเป็นอ่านแล้ว:', oldConfirmations.length, 'รายการ');
            
            const oldBookingIds = oldConfirmations.map(booking => booking.id);
            const success = await updateNotificationStatus(user.uid, oldBookingIds);
            
            if (success) {
              console.log('ทำเครื่องหมายการยืนยันเก่าเป็นอ่านแล้วสำเร็จ');
              // อัปเดต local state
              const newReadConfirmations = new Set(readConfirmations);
              oldBookingIds.forEach(id => newReadConfirmations.add(id));
              setReadConfirmations(newReadConfirmations);
            }
          }
        } catch (error) {
          console.error('Error marking old confirmations as read:', error);
        }
      };
      
      markOldConfirmationsAsRead();
    }
  }, [isLoadingNotifications, user?.uid, confirmedUserBookings, readConfirmations]);

  // Debug log
  useEffect(() => {
    console.log('=== USER DASHBOARD DEBUG ===');
    console.log('User ID:', user?.uid);
    console.log('All bookings count:', allBookings.length);
    console.log('Confirmed user bookings:', confirmedUserBookings.length);
    console.log('Unread confirmations:', unreadConfirmations.length);
    console.log('Notification count:', notificationCount);
    console.log('Sound enabled:', soundEnabled);
    console.log('Is loading notifications:', isLoadingNotifications);
    console.log('Read confirmations count:', readConfirmations.size);
  }, [user?.uid, allBookings, confirmedUserBookings, unreadConfirmations, notificationCount, soundEnabled, isLoadingNotifications, readConfirmations]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleBookingDialogOpen = () => {
    setBookingDialogOpen(true);
  };

  const handleBookingDialogClose = () => {
    setBookingDialogOpen(false);
  };

  // จัดการการแจ้งเตือนการยืนยัน
  const handleConfirmationNotificationClose = async () => {
    if (!user?.uid) return;

    try {
      setIsLoadingNotifications(true);
      
      // บันทึกลง database
      const bookingIds = confirmedBookings.map(booking => booking.id);
      console.log('บันทึกสถานะการอ่านการยืนยัน:', bookingIds);
      
      const success = await updateNotificationStatus(user.uid, bookingIds);
      
      if (success) {
        // อัปเดต local state ทันที
        const newReadConfirmations = new Set(readConfirmations);
        confirmedBookings.forEach(booking => {
          newReadConfirmations.add(booking.id);
        });
        setReadConfirmations(newReadConfirmations);
        
        // รีเซ็ตการแจ้งเตือน
        setConfirmationNotificationOpen(false);
        setConfirmedBookings([]);
        setNotificationCount(0);
        
        console.log('บันทึกสถานะการยืนยันสำเร็จ - อัปเดต local state แล้ว');
        console.log('จำนวนการอ่านการแจ้งเตือนใหม่:', newReadConfirmations.size);
        
        // ตรวจสอบว่าการอัปเดตสำเร็จจริงหรือไม่
        setTimeout(async () => {
          try {
            const verifyStatus = await getNotificationStatus(user.uid);
            if (verifyStatus) {
              console.log('ยืนยันการบันทึกสำเร็จ - จำนวนในฐานข้อมูล:', verifyStatus.readBookings.length);
              console.log('รายการที่อ่านแล้ว:', verifyStatus.readBookings);
            }
          } catch (error) {
            console.error('Error verifying notification status:', error);
          }
        }, 1000);
        
      } else {
        console.error('ไม่สามารถบันทึกสถานะการยืนยันได้');
        alert('เกิดข้อผิดพลาดในการบันทึกสถานะการยืนยัน กรุณาลองใหม่อีกครั้ง');
      }
    } catch (error) {
      console.error('Error saving confirmation status:', error);
      alert('เกิดข้อผิดพลาดในการบันทึกสถานะการยืนยัน กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsLoadingNotifications(false);
    }
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={8}>
            <Typography variant="h4" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 2 }}>
              🏥 User Dashboard
            </Typography>
            <Typography variant="body1" sx={{ fontFamily: 'Kanit', color: '#666' }}>
              ยินดีต้อนรับ {user?.username || 'ผู้ใช้'} จาก {user?.ward || 'ไม่ระบุหน่วยงาน'} เข้าสู่ระบบจองเตียง ICU
            </Typography>
            
            {/* แสดงจำนวนการยืนยันที่ยังไม่ได้อ่าน */}
            {notificationCount > 0 && (
              <Box sx={{ mt: 2 }}>
                <Chip
                  label={`✅ ${notificationCount} การจองได้รับการยืนยันแล้ว`}
                  color="success"
                  size="medium"
                  sx={{ 
                    fontFamily: 'Kanit',
                    fontWeight: 'bold',
                    animation: 'notification-bounce 2s infinite'
                  }}
                />
              </Box>
            )}
          </Grid>
          <Grid item xs={12} md={4} sx={{ textAlign: 'right' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'flex-end' }}>
              {/* ปุ่มเปิด/ปิดเสียงแจ้งเตือน */}
              <FormControlLabel
                control={
                  <Switch
                    checked={soundEnabled}
                    onChange={(e) => setSoundEnabled(e.target.checked)}
                    color="success"
                  />
                }
                label={
                  <Typography sx={{ fontFamily: 'Kanit', color: '#666' }}>
                    🔊 เสียงแจ้งเตือน
                  </Typography>
                }
              />
              
              <Button
                variant="contained"
                startIcon={<Bed />}
                onClick={handleBookingDialogOpen}
                sx={{
                  fontFamily: 'Kanit',
                  fontWeight: 'bold',
                  fontSize: '1rem',
                  py: 1.5,
                  px: 3,
                  backgroundColor: '#1976d2',
                  '&:hover': {
                    backgroundColor: '#1565c0'
                  }
                }}
              >
                จองเตียง
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Booking Dialog */}
      <Dialog 
        open={bookingDialogOpen} 
        onClose={handleBookingDialogClose}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ fontFamily: 'Kanit', fontWeight: 'bold', textAlign: 'center' }}>
          🏥 จองเตียง ICU
        </DialogTitle>
        <DialogContent>
          <BookingForm onSuccess={handleBookingDialogClose} />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button 
            onClick={handleBookingDialogClose}
            sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
          >
            ปิด
          </Button>
        </DialogActions>
      </Dialog>

      <Paper elevation={3}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs 
            value={tabValue} 
            onChange={handleTabChange} 
            aria-label="user dashboard tabs"
            sx={{
              '& .MuiTab-root': {
                fontFamily: 'Kanit',
                fontWeight: 'bold',
                fontSize: '1rem',
                minHeight: 64,
                textTransform: 'none'
              }
            }}
          >
            <Tab label="🏥 สถานะเตียง" {...a11yProps(0)} />
            <Tab label="📋 รายการจอง" {...a11yProps(1)} />
          </Tabs>
        </Box>

        {/* Tab 1: สถานะเตียง */}
        <TabPanel value={tabValue} index={0}>
          <BedStatusView />
        </TabPanel>

        {/* Tab 2: รายการจอง */}
        <TabPanel value={tabValue} index={1}>
          <UserBookingsTable />
        </TabPanel>
      </Paper>

      {/* การแจ้งเตือนการยืนยันการจอง */}
      <BookingConfirmationNotification
        confirmedBookings={confirmedBookings}
        open={confirmationNotificationOpen}
        onClose={handleConfirmationNotificationClose}
        soundEnabled={soundEnabled}
      />
    </Container>
  );
};

export default UserDashboard;
