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

  // จัดการการแจ้งเตือนการยืนยัน
  const handleConfirmationNotificationClose = async () => {
    if (!user?.uid) return;

    try {
      setIsLoadingNotifications(true);
      console.log('=== CLOSING CONFIRMATION NOTIFICATION ===');
      console.log('Confirmed bookings to mark as read:', confirmedBookings.length);
      console.log('Current read confirmations count:', readConfirmations.size);
      
      // บันทึกลง database
      const bookingIds = confirmedBookings.map(booking => booking.id);
      console.log('บันทึกสถานะการอ่านการยืนยัน:', bookingIds);
      
      const success = await updateNotificationStatus(user.uid, bookingIds);
      
      if (success) {
        console.log('✅ บันทึกลงฐานข้อมูลสำเร็จ');
        
        // อัปเดต local state ทันที
        const newReadConfirmations = new Set(readConfirmations);
        confirmedBookings.forEach(booking => {
          newReadConfirmations.add(booking.id);
        });
        setReadConfirmations(newReadConfirmations);
        
        console.log('✅ อัปเดต local state สำเร็จ');
        console.log('จำนวนการอ่านการแจ้งเตือนใหม่:', newReadConfirmations.size);
        console.log('Read booking IDs in local state:', Array.from(newReadConfirmations));
        
        // รีเซ็ตการแจ้งเตือน
        setConfirmationNotificationOpen(false);
        setConfirmedBookings([]);
        
        // อัปเดต notification count
        const newCount = unreadConfirmations.length - confirmedBookings.length;
        setNotificationCount(Math.max(0, newCount));
        
        console.log('✅ รีเซ็ตการแจ้งเตือนสำเร็จ');
        console.log('New notification count:', Math.max(0, newCount));
        
        // ตรวจสอบว่าการอัปเดตสำเร็จจริงหรือไม่
        setTimeout(async () => {
          try {
            const verifyStatus = await getNotificationStatus(user.uid);
            if (verifyStatus) {
              console.log('✅ ยืนยันการบันทึกสำเร็จ - จำนวนในฐานข้อมูล:', verifyStatus.readBookings.length);
              console.log('รายการที่อ่านแล้วในฐานข้อมูล:', verifyStatus.readBookings);
              
              // ตรวจสอบว่า local state ตรงกับฐานข้อมูลหรือไม่
              const localIds = Array.from(newReadConfirmations);
              const dbIds = verifyStatus.readBookings;
              const isSync = localIds.length === dbIds.length && 
                           localIds.every(id => dbIds.includes(id));
              
              console.log('✅ Local state sync with DB:', isSync);
            }
          } catch (error) {
            console.error('Error verifying notification status:', error);
          }
        }, 1000);
        
      } else {
        console.error('❌ ไม่สามารถบันทึกสถานะการยืนยันได้');
        alert('เกิดข้อผิดพลาดในการบันทึกสถานะการยืนยัน กรุณาลองใหม่อีกครั้ง');
      }
    } catch (error) {
      console.error('❌ Error saving confirmation status:', error);
      alert('เกิดข้อผิดพลาดในการบันทึกสถานะการยืนยัน กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsLoadingNotifications(false);
      console.log('=== CLOSING COMPLETED ===');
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
