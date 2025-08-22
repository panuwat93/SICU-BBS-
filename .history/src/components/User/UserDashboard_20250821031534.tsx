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
            console.log('Database readBookings count:', status.readBookings.length);
            console.log('Database readBookings:', status.readBookings);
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
          console.log('Real-time readBookings count:', status.readBookings.length);
          console.log('Real-time readBookings:', status.readBookings);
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

  // ตรวจสอบการได้เตียงใหม่ - แจ้งเตือนทันทีเมื่อได้เตียง (ไม่ต้องรอ timestamp)
  useEffect(() => {
    if (user && allBookings.length > 0) {
      // กรองการจองที่เพิ่งได้เตียงจากแอดมิน และยังไม่เคยแจ้งเตือน
      // เงื่อนไข: status = 'bed-assigned' + มี bedCard + ยังไม่เคยแจ้งเตือน
      const newlyAssignedBeds = allBookings.filter(booking => 
        booking.userId === user.uid && 
        booking.status === 'bed-assigned' &&
        booking.bedCard && // มีข้อมูลเตียง (ไม่ต้องรอ bedAssignedAt)
        !shownNotifications.has(booking.id) // ยังไม่เคยแจ้งเตือน
      );

      console.log('=== BED ASSIGNMENT CHECK ===');
      console.log('User ID:', user.uid);
      console.log('All bed-assigned bookings:', allBookings.filter(b => b.userId === user.uid && b.status === 'bed-assigned'));
      console.log('Shown notifications:', Array.from(shownNotifications));
      console.log('Newly assigned beds (will show notification):', newlyAssignedBeds.map(b => ({ id: b.id, patientName: b.patientName, bedCard: b.bedCard })));
      console.log('⚠️ เปลี่ยนเงื่อนไข: ไม่ต้องรอ bedAssignedAt timestamp แล้ว แจ้งเตือนทันทีเมื่อได้เตียง');
      
      // Debug: แสดงรายละเอียดการจองที่ได้เตียง
      const bedAssignedBookings = allBookings.filter(booking => 
        booking.userId === user.uid && 
        booking.status === 'bed-assigned'
      );
      console.log('Bed assigned bookings details:', bedAssignedBookings.map(b => ({
        id: b.id,
        patientName: b.patientName,
        bedCard: b.bedCard,
        hasBedCard: !!b.bedCard, // มีข้อมูลเตียงหรือไม่
        isShown: shownNotifications.has(b.id),
        willShowNotification: !shownNotifications.has(b.id) // จะแสดงการแจ้งเตือนหรือไม่
      })));
      
      // Debug: แสดงการจองที่จะแจ้งเตือน
      const unacknowledgedBedBookings = bedAssignedBookings.filter(b => !shownNotifications.has(b.id));
      console.log('Unacknowledged bed bookings (will show notification):', unacknowledgedBedBookings.length);
      
      // Debug: แสดงการเปรียบเทียบเงื่อนไขเก่าและใหม่
      const oldConditionBookings = bedAssignedBookings.filter(b => 
        b.bedAssignedAt && !shownNotifications.has(b.id)
      );
      const newConditionBookings = bedAssignedBookings.filter(b => 
        b.bedCard && !shownNotifications.has(b.id)
      );
      console.log('Bookings with OLD condition (bedAssignedAt):', oldConditionBookings.length);
      console.log('Bookings with NEW condition (bedCard):', newConditionBookings.length);
      console.log('Difference:', newConditionBookings.length - oldConditionBookings.length, 'bookings');

      if (newlyAssignedBeds.length > 0) {
        setBedAssignments(newlyAssignedBeds);
        setBedAssignmentOpen(true);
        console.log('Opening bed assignment notification for', newlyAssignedBeds.length, 'bookings');
      }
    }
  }, [allBookings, user, shownNotifications]);

  const handleNotificationClose = async () => {
    if (!user?.uid) return;

    console.log('=== USER ACKNOWLEDGED BOOKING CONFIRMATION ===');
    console.log('User ID:', user.uid);
    console.log('Confirmed bookings to acknowledge:', confirmedBookings.map(b => ({ id: b.id, patientName: b.patientName })));
    console.log('Current shownNotifications before:', Array.from(shownNotifications));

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
        
        console.log('Updated shownNotifications after:', Array.from(newShownNotifications));
        console.log('Booking confirmation notification status saved to database successfully');
        console.log('These notifications will NEVER show again for these bookings');
      } else {
        console.error('Failed to save notification status to database');
      }
    } catch (error) {
      console.error('Error saving notification status:', error);
    } finally {
      setIsLoadingNotifications(false);
    }
  };

    const handleBedAssignmentClose = async () => {
    if (!user?.uid) return;

    console.log('=== USER ACKNOWLEDGED BED ASSIGNMENT ===');
    console.log('User ID:', user.uid);
    console.log('Bed assignments to acknowledge:', bedAssignments.map(b => ({ id: b.id, patientName: b.patientName, bedCard: b.bedCard })));
    console.log('Current shownNotifications before:', Array.from(shownNotifications));

    try {
      setIsLoadingNotifications(true);
      
      // บันทึกลง database
      const bookingIds = bedAssignments.map(booking => booking.id);
      const success = await updateNotificationStatus(user.uid, bookingIds);
      
      if (success) {
        // อัปเดต local state
        const newShownNotifications = new Set(shownNotifications);
        bedAssignments.forEach(booking => {
          newShownNotifications.add(booking.id);
        });
        setShownNotifications(newShownNotifications);
        
        setBedAssignmentOpen(false);
        setBedAssignments([]);
        
        console.log('Updated shownNotifications after:', Array.from(newShownNotifications));
        console.log('Bed assignment notification status saved to database successfully');
        console.log('These notifications will NEVER show again for these bookings');
        
        // Debug: ตรวจสอบว่าการจองเหล่านี้จะไม่ถูกแจ้งเตือนอีก
        console.log('Future notification check for these bookings:');
        bedAssignments.forEach(booking => {
          console.log(`- ${booking.patientName} (${booking.id}): will NOT show notification again`);
        });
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

      {/* Debug info - แสดงเฉพาะใน development mode */}
      {process.env.NODE_ENV === 'development' && (
        <Box sx={{ 
          position: 'fixed', 
          bottom: 10, 
          right: 10, 
          p: 2, 
          bgcolor: 'rgba(0,0,0,0.8)', 
          color: 'white', 
          borderRadius: 2, 
          fontSize: '12px',
          maxWidth: 300,
          zIndex: 9999
        }}>
          <div><strong>🔍 Debug Info:</strong></div>
          <div>Bed Assignment Popup: {bedAssignmentOpen ? '🟢 Open' : '🔴 Closed'}</div>
          <div>Bed Assignments: {bedAssignments.length}</div>
          <div>Shown Notifications: {shownNotifications.size}</div>
          <div>All Bookings: {allBookings.length}</div>
          <div>Bed Status Count: {allBookings.filter(b => b.status === 'bed-assigned').length}</div>
          <div>Unacknowledged: {allBookings.filter(b => b.status === 'bed-assigned' && !shownNotifications.has(b.id)).length}</div>
        </Box>
      )}
    </Container>
  );
};

export default UserDashboard;
