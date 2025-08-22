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
  CircularProgress
} from '@mui/material';
import { Bed } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useBookingContext } from '../../contexts/BookingContext';
import { 
  updateNotificationStatus, 
  getNotificationStatus, 
  onNotificationStatusChange,
  NotificationStatusWithDate 
} from '../../firebase/notificationService';
import BedStatusView from './BedStatusView';
import BookingForm from './BookingForm';
import UserBookingsTable from './UserBookingsTable';
import BookingConfirmationNotification from './BookingConfirmationNotification';
import BedAssignmentNotification from './BedAssignmentNotification';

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
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [confirmedBookings, setConfirmedBookings] = useState<any[]>([]);
  const [shownNotifications, setShownNotifications] = useState<Set<string>>(new Set());
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  
  // State สำหรับการแจ้งเตือนเมื่อได้เตียง
  const [bedAssignmentOpen, setBedAssignmentOpen] = useState(false);
  const [bedAssignments, setBedAssignments] = useState<any[]>([]);
  const { user } = useAuth();
  const { allBookings } = useBookingContext();

  // Debug log
  console.log('=== USER DASHBOARD RENDER ===');
  console.log('User ID:', user?.uid);
  console.log('All bookings count:', allBookings.length);
  console.log('Confirmed bookings count:', confirmedBookings.length);
  console.log('Shown notifications count:', shownNotifications.size);
  console.log('Bed assignments count:', bedAssignments.length);
  console.log('Is loading notifications:', isLoadingNotifications);
  
  // Debug: แสดงรายละเอียดการจองที่ได้เตียง
  const bedAssignedBookings = allBookings.filter(booking => 
    booking.userId === user?.uid && 
    booking.status === 'bed-assigned'
  );
  console.log('Bed assigned bookings:', bedAssignedBookings.map(b => ({
    id: b.id,
    patientName: b.patientName,
    bedCard: b.bedCard,
    bedAssignedAt: b.bedAssignedAt,
    isShown: shownNotifications.has(b.id)
  })));

  // โหลดสถานะการอ่านการแจ้งเตือนจาก database
  useEffect(() => {
    if (user?.uid) {
      console.log('=== LOADING NOTIFICATION STATUS ===');
      console.log('User ID:', user.uid);
      
      // โหลดข้อมูลเริ่มต้น
      const loadNotificationStatus = async () => {
        try {
          setIsLoadingNotifications(true);
          console.log('Loading notification status from database...');
          
          const status = await getNotificationStatus(user.uid);
          console.log('Database status result:', status);
          
          if (status) {
            console.log('Setting shownNotifications from database:', status.readBookings);
            setShownNotifications(new Set(status.readBookings));
          } else {
            console.log('No notification status found in database, starting fresh');
            setShownNotifications(new Set());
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
        console.log('Real-time notification status update:', status);
        if (status) {
          console.log('Updating shownNotifications from real-time update:', status.readBookings);
          setShownNotifications(new Set(status.readBookings));
        }
      });

      return () => unsubscribe();
    }
  }, [user?.uid]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleBookingDialogOpen = () => {
    setBookingDialogOpen(true);
  };

  const handleBookingDialogClose = () => {
    setBookingDialogOpen(false);
  };

  // ตรวจสอบการยืนยันการจองใหม่
  useEffect(() => {
    if (user && allBookings.length > 0) {
      // กรองการจองที่เพิ่งได้รับการยืนยันจากแอดมิน
      const newlyConfirmed = allBookings.filter(booking => 
        booking.userId === user.uid && 
        booking.status === 'confirmed' &&
        booking.adminAcceptedAt && // มี timestamp การยืนยัน
        !shownNotifications.has(booking.id) // ยังไม่เคยแสดงการแจ้งเตือน
      );

      if (newlyConfirmed.length > 0) {
        setConfirmedBookings(newlyConfirmed);
        setNotificationOpen(true);
      }
    }
  }, [allBookings, user, shownNotifications]);

  // ตรวจสอบการได้เตียงใหม่ - ใช้ shownNotifications ร่วมกับ confirmed bookings
  useEffect(() => {
    if (user && allBookings.length > 0) {
      console.log('=== CHECKING FOR NEW BED ASSIGNMENTS ===');
      console.log('User ID:', user.uid);
      console.log('All bookings count:', allBookings.length);
      console.log('Current shownNotifications:', Array.from(shownNotifications));
      
      // กรองการจองที่เพิ่งได้เตียงจากแอดมิน
      const newlyAssignedBeds = allBookings.filter(booking => 
        booking.userId === user.uid && 
        booking.status === 'bed-assigned' &&
        booking.bedCard && // มีข้อมูลเตียง
        booking.bedAssignedAt && // มี timestamp การมอบเตียง
        !shownNotifications.has(booking.id) // ใช้ shownNotifications ร่วมกับ confirmed bookings
      );

      console.log('Newly assigned beds found:', newlyAssignedBeds.map(b => ({
        id: b.id,
        patientName: b.patientName,
        bedCard: b.bedCard,
        bedAssignedAt: b.bedAssignedAt,
        isShown: shownNotifications.has(b.id)
      })));

      if (newlyAssignedBeds.length > 0) {
        console.log('Setting bed assignments and opening notification');
        setBedAssignments(newlyAssignedBeds);
        setBedAssignmentOpen(true);
      } else {
        console.log('No new bed assignments to show');
        // ปิด popup ถ้าไม่มีข้อมูลใหม่และ popup เปิดอยู่
        if (bedAssignmentOpen) {
          console.log('Closing bed assignment popup - no new data');
          setBedAssignmentOpen(false);
          setBedAssignments([]);
        }
      }
    }
  }, [allBookings, user, shownNotifications, bedAssignmentOpen]);

  // ปิด popup เมื่อ shownNotifications เปลี่ยนและไม่มีข้อมูลใหม่
  useEffect(() => {
    if (bedAssignmentOpen && bedAssignments.length > 0) {
      console.log('=== CHECKING IF POPUP SHOULD CLOSE ===');
      console.log('Bed assignments in popup:', bedAssignments.map(b => ({ id: b.id, patientName: b.patientName })));
      console.log('Current shownNotifications:', Array.from(shownNotifications));
      
      // ตรวจสอบว่าการจองทั้งหมดใน popup ถูกอ่านแล้วหรือไม่
      const allRead = bedAssignments.every(booking => 
        shownNotifications.has(booking.id)
      );
      
      console.log('All bed assignments read:', allRead);
      
      if (allRead) {
        console.log('All bed assignments are read, closing popup');
        setBedAssignmentOpen(false);
        setBedAssignments([]);
      }
    }
  }, [shownNotifications, bedAssignmentOpen, bedAssignments]);

  const handleNotificationClose = async () => {
    if (!user?.uid) return;

    try {
      setIsLoadingNotifications(true);
      
      // บันทึกลง database
      const bookingIds = confirmedBookings.map(booking => booking.id);
      const success = await updateNotificationStatus(user.uid, bookingIds);
      
      if (success) {
        // อัปเดต local state
        const newShownNotifications = new Set(shownNotifications);
        confirmedBookings.forEach(booking => {
          newShownNotifications.add(booking.id);
        });
        setShownNotifications(newShownNotifications);
        
        setNotificationOpen(false);
        setConfirmedBookings([]);
        
        console.log('Notification status saved to database successfully');
      } else {
        console.error('Failed to save notification status to database');
      }
    } catch (error) {
      console.error('Error saving notification status:', error);
    } finally {
      setIsLoadingNotifications(false);
    }
  };

  // จัดการการแจ้งเตือนเมื่อได้เตียง - บันทึกลง database เหมือน confirmed bookings
  const handleBedAssignmentClose = async () => {
    if (!user?.uid) return;

    console.log('=== HANDLE BED ASSIGNMENT CLOSE ===');
    console.log('User ID:', user.uid);
    console.log('Bed assignments to close:', bedAssignments.map(b => ({ id: b.id, patientName: b.patientName })));
    console.log('Current shownNotifications:', Array.from(shownNotifications));

    try {
      setIsLoadingNotifications(true);
      
      // บันทึกลง database - ใช้ collection เดียวกันกับ confirmed bookings
      const bookingIds = bedAssignments.map(booking => booking.id);
      console.log('Booking IDs to save:', bookingIds);
      
      const success = await updateNotificationStatus(user.uid, bookingIds);
      console.log('Database save result:', success);
      
      if (success) {
        // อัปเดต local state - ใช้ shownNotifications ร่วมกับ confirmed bookings
        const newShownNotifications = new Set(shownNotifications);
        bedAssignments.forEach(booking => {
          newShownNotifications.add(booking.id);
        });
        setShownNotifications(newShownNotifications);
        
        console.log('Updated shownNotifications:', Array.from(newShownNotifications));
        
        setBedAssignmentOpen(false);
        setBedAssignments([]);
        
        console.log('Bed assignment notification status saved to database successfully');
      } else {
        console.error('Failed to save bed assignment notification status to database');
      }
    } catch (error) {
      console.error('Error saving bed assignment notification status:', error);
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
          </Grid>
          <Grid item xs={12} md={4} sx={{ textAlign: 'right' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'flex-end' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {isLoadingNotifications && (
                  <CircularProgress size={20} color="secondary" />
                )}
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
              </Box>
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
        open={notificationOpen}
        onClose={handleNotificationClose}
        soundEnabled={soundEnabled}
      />

      {/* การแจ้งเตือนเมื่อได้เตียง */}
      <BedAssignmentNotification
        bedAssignments={bedAssignments}
        open={bedAssignmentOpen}
        onClose={handleBedAssignmentClose}
        soundEnabled={soundEnabled}
      />
      
      {/* Debug info */}
      {process.env.NODE_ENV === 'development' && (
        <Box sx={{ position: 'fixed', bottom: 10, right: 10, p: 2, bgcolor: 'rgba(0,0,0,0.8)', color: 'white', borderRadius: 2, fontSize: '12px' }}>
          <div>Popup Open: {bedAssignmentOpen ? 'Yes' : 'No'}</div>
          <div>Bed Assignments: {bedAssignments.length}</div>
          <div>Shown Notifications: {shownNotifications.size}</div>
        </Box>
      )}
    </Container>
  );
};

export default UserDashboard;
