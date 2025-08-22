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
import BedAssignmentNotification from './BedAssignmentNotification';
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
  
  // State สำหรับการแจ้งเตือนเมื่อได้เตียง
  const [bedAssignmentNotificationOpen, setBedAssignmentNotificationOpen] = useState(false);
  const [bedAssignments, setBedAssignments] = useState<any[]>([]);
  const [readBedAssignments, setReadBedAssignments] = useState<Set<string>>(new Set());
  
  const { user } = useAuth();
  const { allBookings } = useBookingContext();

  // ตรวจสอบการจองที่ได้รับการยืนยันแล้ว
  const confirmedUserBookings = allBookings.filter(booking => 
    booking.userId === user?.uid && 
    booking.status === 'confirmed'
  );

  // ตรวจสอบการจองที่ได้เตียงแล้ว
  const bedAssignedUserBookings = allBookings.filter(booking => 
    booking.userId === user?.uid && 
    booking.status === 'bed-assigned'
  );

  // ตรวจสอบการยืนยันที่ยังไม่ได้อ่าน
  const unreadConfirmations = confirmedUserBookings.filter(booking => 
    !readConfirmations.has(booking.id)
  );

  // ตรวจสอบการได้เตียงที่ยังไม่ได้อ่าน
  const unreadBedAssignments = bedAssignedUserBookings.filter(booking => 
    !readBedAssignments.has(booking.id)
  );

  // อัปเดตจำนวนการแจ้งเตือน (รวมการยืนยันและการได้เตียง)
  useEffect(() => {
    const totalUnread = unreadConfirmations.length + unreadBedAssignments.length;
    console.log('=== UPDATING TOTAL NOTIFICATION COUNT ===');
    console.log('Unread confirmations:', unreadConfirmations.length);
    console.log('Unread bed assignments:', unreadBedAssignments.length);
    console.log('Total unread:', totalUnread);
    
    if (totalUnread !== notificationCount) {
      setNotificationCount(totalUnread);
      console.log('✅ Total notification count updated from', notificationCount, 'to', totalUnread);
    }
  }, [unreadConfirmations, unreadBedAssignments, notificationCount]);

  // โหลดสถานะการอ่านการแจ้งเตือนการยืนยัน
  useEffect(() => {
    if (user?.uid) {
      const loadNotificationStatus = async () => {
        try {
          setIsLoadingNotifications(true);
          console.log('=== LOADING NOTIFICATION STATUS ===');
          console.log('User ID:', user.uid);
          console.log('Current read confirmations count:', readConfirmations.size);
          console.log('Current read bed assignments count:', readBedAssignments.size);
          
          const status = await getNotificationStatus(user.uid);
          if (status) {
            console.log('✅ โหลดสถานะการอ่านสำเร็จ:', status.readBookings.length, 'รายการ');
            console.log('Read booking IDs from DB:', status.readBookings);
            
            // แยกการจองที่ยืนยันแล้วและการจองที่ได้เตียงแล้ว
            const confirmedIds = new Set<string>();
            const bedAssignedIds = new Set<string>();
            
            // ตรวจสอบแต่ละการจองว่าอยู่ในสถานะไหน
            status.readBookings.forEach(bookingId => {
              const booking = allBookings.find(b => b.id === bookingId);
              if (booking) {
                if (booking.status === 'confirmed') {
                  confirmedIds.add(bookingId);
                } else if (booking.status === 'bed-assigned') {
                  bedAssignedIds.add(bookingId);
                }
              }
            });
            
            setReadConfirmations(confirmedIds);
            setReadBedAssignments(bedAssignedIds);
            
            console.log('✅ อัปเดต local state สำเร็จ');
            console.log('Read confirmations count:', confirmedIds.size);
            console.log('Read bed assignments count:', bedAssignedIds.size);
          } else {
            console.log('ℹ️ ไม่พบสถานะการอ่านการแจ้งเตือน');
            setReadConfirmations(new Set());
            setReadBedAssignments(new Set());
          }
        } catch (error) {
          console.error('❌ Error loading notification status:', error);
          setReadConfirmations(new Set());
          setReadBedAssignments(new Set());
        } finally {
          setIsLoadingNotifications(false);
          console.log('=== LOADING COMPLETED ===');
        }
      };

      loadNotificationStatus();

      // ตั้งค่า real-time listener
      console.log('=== SETTING UP REAL-TIME LISTENER ===');
      const unsubscribe = onNotificationStatusChange(user.uid, (status) => {
        if (status) {
          console.log('✅ Real-time update - สถานะการอ่านการแจ้งเตือน:', status.readBookings.length, 'รายการ');
          console.log('Read booking IDs from real-time:', status.readBookings);
          
          // แยกการจองที่ยืนยันแล้วและการจองที่ได้เตียงแล้ว
          const confirmedIds = new Set<string>();
          const bedAssignedIds = new Set<string>();
          
          status.readBookings.forEach(bookingId => {
            const booking = allBookings.find(b => b.id === bookingId);
            if (booking) {
              if (booking.status === 'confirmed') {
                confirmedIds.add(bookingId);
              } else if (booking.status === 'bed-assigned') {
                bedAssignedIds.add(bookingId);
              }
            }
          });
          
          setReadConfirmations(confirmedIds);
          setReadBedAssignments(bedAssignedIds);
          
          console.log('✅ อัปเดต local state จาก real-time สำเร็จ');
          console.log('Read confirmations count:', confirmedIds.size);
          console.log('Read bed assignments count:', bedAssignedIds.size);
        } else {
          console.log('ℹ️ Real-time update - ไม่พบสถานะการอ่านการแจ้งเตือน');
          setReadConfirmations(new Set());
          setReadBedAssignments(new Set());
        }
      });

      return () => {
        console.log('=== CLEANING UP REAL-TIME LISTENER ===');
        unsubscribe();
      };
    }
  }, [user?.uid, allBookings]);

  // ตรวจสอบการยืนยันการจองใหม่ - รอให้โหลดข้อมูลเสร็จก่อน
  useEffect(() => {
    console.log('=== CHECKING FOR NEW NOTIFICATIONS ===');
    console.log('Is loading notifications:', isLoadingNotifications);
    console.log('Read confirmations count:', readConfirmations.size);
    console.log('Read bed assignments count:', readBedAssignments.size);
    console.log('Unread confirmations:', unreadConfirmations.length);
    console.log('Unread bed assignments:', unreadBedAssignments.length);
    
    // รอให้โหลดข้อมูลเสร็จก่อนแสดงการแจ้งเตือน
    if (!isLoadingNotifications && readConfirmations.size > 0 && readBedAssignments.size > 0) {
      console.log('✅ ข้อมูลการแจ้งเตือนโหลดเสร็จแล้ว');
      
      // ตรวจสอบการยืนยันการจองใหม่
      if (unreadConfirmations.length > 0 && !confirmationNotificationOpen) {
        console.log('🔔 แสดงการแจ้งเตือนการยืนยันการจอง:', unreadConfirmations.length, 'รายการ');
        setConfirmedBookings(unreadConfirmations);
        setConfirmationNotificationOpen(true);
      }
      
      // ตรวจสอบการได้เตียงใหม่
      if (unreadBedAssignments.length > 0 && !bedAssignmentNotificationOpen) {
        console.log('🏥 แสดงการแจ้งเตือนการได้เตียง:', unreadBedAssignments.length, 'รายการ');
        setBedAssignments(unreadBedAssignments);
        setBedAssignmentNotificationOpen(true);
      }
    } else {
      console.log('⏳ รอการโหลดข้อมูลการแจ้งเตือน...');
    }
  }, [
    isLoadingNotifications, 
    readConfirmations.size, 
    readBedAssignments.size,
    unreadConfirmations, 
    unreadBedAssignments, 
    confirmationNotificationOpen, 
    bedAssignmentNotificationOpen
  ]);

  // ซ่อนการแจ้งเตือนการยืนยันเมื่อไม่มีรายการที่ยังไม่ได้อ่าน
  useEffect(() => {
    if (unreadConfirmations.length === 0 && confirmationNotificationOpen) {
      console.log('🔕 ซ่อนการแจ้งเตือนการยืนยันการจอง - ไม่มีรายการใหม่');
      setConfirmationNotificationOpen(false);
      setConfirmedBookings([]);
    }
  }, [unreadConfirmations, confirmationNotificationOpen]);

  // ซ่อนการแจ้งเตือนการได้เตียงเมื่อไม่มีรายการที่ยังไม่ได้อ่าน
  useEffect(() => {
    if (unreadBedAssignments.length === 0 && bedAssignmentNotificationOpen) {
      console.log('🔕 ซ่อนการแจ้งเตือนการได้เตียง - ไม่มีรายการใหม่');
      setBedAssignmentNotificationOpen(false);
      setBedAssignments([]);
    }
  }, [unreadBedAssignments, bedAssignmentNotificationOpen]);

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
    try {
      console.log('=== CLOSING CONFIRMATION NOTIFICATION ===');
      console.log('Confirmed bookings to mark as read:', confirmedBookings.length);
      console.log('Current read confirmations count:', readConfirmations.size);
      
      // อัปเดตสถานะการอ่านใน Firestore
      const success = await updateNotificationStatus(user?.uid || '', confirmedBookings.map(b => b.id));
      
      if (success) {
        console.log('✅ อัปเดตสถานะการอ่านการยืนยันการจองสำเร็จ');
        
        // อัปเดต local state
        const newReadConfirmations = new Set(readConfirmations);
        confirmedBookings.forEach(booking => {
          newReadConfirmations.add(booking.id);
        });
        setReadConfirmations(newReadConfirmations);
        
        // ปิดการแจ้งเตือน
        setConfirmationNotificationOpen(false);
        setConfirmedBookings([]);
        
        console.log('✅ อัปเดต local state และปิดการแจ้งเตือนสำเร็จ');
        console.log('New read confirmations count:', newReadConfirmations.size);
        
        // อัปเดตจำนวนการแจ้งเตือน
        const remainingUnread = unreadConfirmations.length - confirmedBookings.length;
        console.log('Remaining unread confirmations:', remainingUnread);
      } else {
        console.error('❌ ไม่สามารถอัปเดตสถานะการอ่านได้');
      }
    } catch (error) {
      console.error('❌ Error closing confirmation notification:', error);
    }
  };

  // จัดการการปิดการแจ้งเตือนการได้เตียง
  const handleBedAssignmentNotificationClose = async () => {
    try {
      console.log('=== CLOSING BED ASSIGNMENT NOTIFICATION ===');
      console.log('Bed assignments to mark as read:', bedAssignments.length);
      console.log('Current read bed assignments count:', readBedAssignments.size);
      
      // อัปเดตสถานะการอ่านใน Firestore
      const success = await updateNotificationStatus(user?.uid || '', bedAssignments.map(b => b.id));
      
      if (success) {
        console.log('✅ อัปเดตสถานะการอ่านการได้เตียงสำเร็จ');
        
        // อัปเดต local state
        const newReadBedAssignments = new Set(readBedAssignments);
        bedAssignments.forEach(booking => {
          newReadBedAssignments.add(booking.id);
        });
        setReadBedAssignments(newReadBedAssignments);
        
        // ปิดการแจ้งเตือน
        setBedAssignmentNotificationOpen(false);
        setBedAssignments([]);
        
        console.log('✅ อัปเดต local state และปิดการแจ้งเตือนสำเร็จ');
        console.log('New read bed assignments count:', newReadBedAssignments.size);
        
        // อัปเดตจำนวนการแจ้งเตือน
        const remainingUnread = unreadBedAssignments.length - bedAssignments.length;
        console.log('Remaining unread bed assignments:', remainingUnread);
      } else {
        console.error('❌ ไม่สามารถอัปเดตสถานะการอ่านได้');
      }
    } catch (error) {
      console.error('❌ Error closing bed assignment notification:', error);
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

      {/* การแจ้งเตือนการได้เตียง */}
      <BedAssignmentNotification
        bedAssignments={bedAssignments}
        open={bedAssignmentNotificationOpen}
        onClose={handleBedAssignmentNotificationClose}
        soundEnabled={soundEnabled}
      />
    </Container>
  );
};

export default UserDashboard;
