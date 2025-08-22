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
  FormControlLabel
} from '@mui/material';
import { Bed } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useBookingContext } from '../../contexts/BookingContext';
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
  
  // State สำหรับการแจ้งเตือนเมื่อได้เตียง
  const [bedAssignmentOpen, setBedAssignmentOpen] = useState(false);
  const [bedAssignments, setBedAssignments] = useState<any[]>([]);
  const { user } = useAuth();
  const { allBookings, markNotificationAsShown } = useBookingContext();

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
        !booking.notificationShown?.confirmed // ยังไม่เคยแสดงการแจ้งเตือน
      );

      // Debug log
      console.log('=== USER DASHBOARD DEBUG ===');
      console.log('User ID:', user.uid);
      console.log('All bookings count:', allBookings.length);
      console.log('Confirmed bookings:', allBookings.filter(b => b.status === 'confirmed' && b.userId === user.uid));
      console.log('Newly confirmed bookings:', newlyConfirmed);
      console.log('Notification shown status:', allBookings.map(b => ({
        id: b.id,
        status: b.status,
        userId: b.userId,
        notificationShown: b.notificationShown
      })));
      console.log('=== END DEBUG ===');

      if (newlyConfirmed.length > 0) {
        setConfirmedBookings(newlyConfirmed);
        setNotificationOpen(true);
      }
    }
  }, [allBookings, user]);

  // ตรวจสอบการได้เตียงใหม่
  useEffect(() => {
    if (user && allBookings.length > 0) {
      // กรองการจองที่เพิ่งได้เตียงจากแอดมิน
      const newlyAssignedBeds = allBookings.filter(booking => 
        booking.userId === user.uid && 
        booking.status === 'bed-assigned' &&
        booking.bedCard && // มีข้อมูลเตียง
        booking.bedAssignedAt && // มี timestamp การมอบเตียง
        !booking.notificationShown?.bedAssigned // ยังไม่เคยแสดงการแจ้งเตือน
      );

      // Debug log
      console.log('=== BED ASSIGNMENT DEBUG ===');
      console.log('Bed assigned bookings:', allBookings.filter(b => b.status === 'bed-assigned' && b.userId === user.uid));
      console.log('Newly assigned beds:', newlyAssignedBeds);
      console.log('=== END DEBUG ===');

      if (newlyAssignedBeds.length > 0) {
        setBedAssignments(newlyAssignedBeds);
        setBedAssignmentOpen(true);
      }
    }
  }, [allBookings, user]);

  const handleNotificationClose = async () => {
    try {
      console.log('=== CLOSING CONFIRMATION NOTIFICATION ===');
      console.log('Confirmed bookings to mark:', confirmedBookings.map(b => ({ id: b.id, patientName: b.patientName })));
      
      // มาร์คว่าการจองเหล่านี้ได้รับการแจ้งเตือนแล้ว
      for (const booking of confirmedBookings) {
        console.log('Marking booking as shown:', booking.id);
        const success = await markNotificationAsShown(booking.id, 'confirmed');
        console.log('Mark result:', success);
      }
      
      setNotificationOpen(false);
      setConfirmedBookings([]);
      console.log('=== NOTIFICATION CLOSED ===');
    } catch (error) {
      console.error('Error marking notifications as shown:', error);
    }
  };

  const handleBedAssignmentClose = async () => {
    try {
      console.log('=== CLOSING BED ASSIGNMENT NOTIFICATION ===');
      console.log('Bed assignments to mark:', bedAssignments.map(b => ({ id: b.id, patientName: b.patientName, bedCard: b.bedCard })));
      
      // มาร์คว่าการมอบเตียงเหล่านี้ได้รับการแจ้งเตือนแล้ว
      for (const booking of bedAssignments) {
        console.log('Marking bed assignment as shown:', booking.id);
        const success = await markNotificationAsShown(booking.id, 'bedAssigned');
        console.log('Mark result:', success);
      }
      
      setBedAssignmentOpen(false);
      setBedAssignments([]);
      console.log('=== BED ASSIGNMENT NOTIFICATION CLOSED ===');
    } catch (error) {
      console.error('Error marking bed assignments as shown:', error);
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
    </Container>
  );
};

export default UserDashboard;
