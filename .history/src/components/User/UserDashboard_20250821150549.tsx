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
  DialogActions
} from '@mui/material';
import { Bed } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useBookingContext } from '../../contexts/BookingContext';
import BedStatusView from './BedStatusView';
import BookingForm from './BookingForm';
import UserBookingsTable from './UserBookingsTable';
import ToastNotification from '../Common/ToastNotification';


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

function a11yProps(index: number) {
  return {
    id: `user-tab-${index}`,
    'aria-controls': `user-tabpanel-${index}`,
  };
}

const UserDashboard: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [notification, setNotification] = useState<{
    open: boolean;
    type: 'success' | 'info' | 'warning' | 'error';
    title: string;
    message: string;
  }>({
    open: false,
    type: 'success',
    title: '',
    message: ''
  });
  
  const { user } = useAuth();
  const { allBookings } = useBookingContext();

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleBookingDialogOpen = () => {
    setBookingDialogOpen(true);
  };

  const handleBookingDialogClose = () => {
    setBookingDialogOpen(false);
  };

  // รับ event การแจ้งเตือนยืนยันการจองจาก notificationUtils
  useEffect(() => {
    const handleBookingConfirmedNotification = (event: CustomEvent) => {
      console.log('🎯 User Dashboard: รับ event ยืนยันการจอง!', event.detail);
      const { patientName, ward } = event.detail;
      setNotification({
        open: true,
        type: 'success',
        title: '✅ ยืนยันการจอง',
        message: `การจองของคุณได้รับการยืนยันแล้ว! ผู้ป่วย: ${patientName} จาก ${ward}`
      });
      console.log('🎯 User Dashboard: แสดงป๊อปแจ้งเตือนยืนยันการจองแล้ว!');
    };

    console.log('🎯 User Dashboard: ตั้งค่า event listener สำหรับยืนยันการจอง');
    window.addEventListener('booking-confirmed-notification', handleBookingConfirmedNotification as EventListener);

    return () => {
      console.log('🎯 User Dashboard: ลบ event listener');
      window.removeEventListener('booking-confirmed-notification', handleBookingConfirmedNotification as EventListener);
    };
  }, []);

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>

      
      {/* Header */}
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
          <Grid item xs={12} md={4} sx={{ textAlign: 'right', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 2 }}>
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

      {/* ป๊อปแจ้งเตือนยืนยันการจอง */}
      <ToastNotification
        open={notification.open}
        onClose={() => setNotification(prev => ({ ...prev, open: false }))}
        type={notification.type}
        title={notification.title}
        message={notification.message}
        autoHideDuration={5000}
      />
    </Container>
  );
};

export default UserDashboard;