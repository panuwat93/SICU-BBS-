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
  
  // State สำหรับการแจ้งเตือนได้เตียง
  const [bedAssignmentNotificationOpen, setBedAssignmentNotificationOpen] = useState(false);
  const [bedAssignedBookings, setBedAssignedBookings] = useState<any[]>([]);
  const [readBedAssignments, setReadBedAssignments] = useState<Set<string>>(new Set());
  const [bedAssignmentNotificationCount, setBedAssignmentNotificationCount] = useState(0);
  
  // State เพื่อติดตามว่าแสดงการแจ้งเตือนแล้วหรือยัง
  const [hasShownConfirmation, setHasShownConfirmation] = useState(false);
  const [hasShownBedAssignment, setHasShownBedAssignment] = useState(false);
  
  // State เพื่อติดตามการจองที่เพิ่งได้เตียงใหม่
  const [pendingBedAssignments, setPendingBedAssignments] = useState<Set<string>>(new Set());
  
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

  // ตรวจสอบการมอบเตียงที่ยังไม่ได้อ่าน
  const unreadBedAssignments = bedAssignedUserBookings.filter(booking => 
    !readBedAssignments.has(booking.id)
  );

  // อัปเดตจำนวนการแจ้งเตือน - รอให้โหลดข้อมูลเสร็จก่อน
  useEffect(() => {
    // รอให้โหลดข้อมูลเสร็จก่อนอัปเดต notification count
    if (!isLoadingNotifications) {
      // ใช้ข้อมูลเดียวกันกับการแสดงการแจ้งเตือน
      const confirmationCount = confirmedUserBookings.filter(booking => 
        !readConfirmations.has(booking.id)
      ).length;
      
      const bedAssignmentCount = bedAssignedUserBookings.filter(booking => 
        !readBedAssignments.has(booking.id)
      ).length;
      
      const totalCount = confirmationCount + bedAssignmentCount;
      
      console.log('=== UPDATING NOTIFICATION COUNT ===');
      console.log('Unread confirmations:', confirmationCount);
      console.log('Unread bed assignments:', bedAssignmentCount);
      console.log('Current notification count:', notificationCount);
      console.log('New total count to set:', totalCount);
      console.log('Is loading notifications:', isLoadingNotifications);
      console.log('Read confirmations count:', readConfirmations.size);
      console.log('Read bed assignments count:', readBedAssignments.size);
      
      if (totalCount !== notificationCount) {
        setNotificationCount(totalCount);
        console.log('✅ Notification count updated from', notificationCount, 'to', totalCount);
      } else {
        console.log('ℹ️ Notification count unchanged:', totalCount);
      }
      
      // อัปเดตจำนวนการแจ้งเตือนได้เตียงแยก
      setBedAssignmentNotificationCount(bedAssignmentCount);
    } else {
      console.log('⏳ Skipping notification count update - still loading');
    }
  }, [confirmedUserBookings, bedAssignedUserBookings, notificationCount, isLoadingNotifications, readConfirmations.size, readBedAssignments.size]);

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
            
            // แยกการจองที่อ่านแล้วตามประเภท
            const confirmedIds = new Set<string>();
            const bedAssignedIds = new Set<string>();
            
            // ตรวจสอบการจองแต่ละรายการว่าอยู่ในประเภทไหน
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
            console.log('New read confirmations count:', confirmedIds.size);
            console.log('New read bed assignments count:', bedAssignedIds.size);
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
          
          // แยกการจองที่อ่านแล้วตามประเภท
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
          console.log('New read confirmations count:', confirmedIds.size);
          console.log('New read bed assignments count:', bedAssignedIds.size);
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
    // รอให้โหลดข้อมูลเสร็จ แสดงการแจ้งเตือน และมีข้อมูลการจองก่อนแสดง
    if (!isLoadingNotifications && 
        readConfirmations.size > 0 && 
        allBookings.length > 0) {
      console.log('=== CHECKING FOR NEW CONFIRMATIONS ===');
      console.log('Unread confirmations:', unreadConfirmations.length);
      console.log('Confirmation notification open:', confirmationNotificationOpen);
      console.log('Is loading notifications:', isLoadingNotifications);
      console.log('Read confirmations count:', readConfirmations.size);
      console.log('Total bookings:', allBookings.length);
      
      if (unreadConfirmations.length > 0 && !confirmationNotificationOpen) {
        // ตรวจสอบเพิ่มเติมว่ามีข้อมูลจริงหรือไม่
        const validConfirmations = unreadConfirmations.filter(booking => 
          booking && booking.id && booking.status === 'confirmed'
        );
        
        if (validConfirmations.length > 0) {
          console.log('✅ แสดงการแจ้งเตือนการยืนยันการจอง');
          setConfirmedBookings(validConfirmations);
          setConfirmationNotificationOpen(true);
          setHasShownConfirmation(true);
        } else {
          console.log('⚠️ ไม่มีข้อมูลการยืนยันที่ถูกต้อง');
        }
      } else {
        console.log('ℹ️ ไม่แสดงการแจ้งเตือนการยืนยันการจอง');
        console.log('- Unread confirmations > 0:', unreadConfirmations.length > 0);
        console.log('- Notification not open:', !confirmationNotificationOpen);
      }
    } else {
      console.log('⏳ Skipping confirmation check - still loading or no read data');
      console.log('- Is loading notifications:', isLoadingNotifications);
      console.log('- Read confirmations count:', readConfirmations.size);
      console.log('- Total bookings:', allBookings.length);
    }
  }, [unreadConfirmations, confirmationNotificationOpen, isLoadingNotifications, readConfirmations.size, allBookings.length]);

  // ตรวจสอบการมอบเตียงใหม่ - รอให้โหลดข้อมูลเสร็จก่อน
  useEffect(() => {
    // รอให้โหลดข้อมูลเสร็จ แสดงการแจ้งเตือน และมีข้อมูลการจองก่อนแสดง
    if (!isLoadingNotifications && 
        readBedAssignments.size > 0 && 
        allBookings.length > 0) {
      console.log('=== CHECKING FOR NEW BED ASSIGNMENTS ===');
      console.log('Unread bed assignments:', unreadBedAssignments.length);
      console.log('Bed assignment notification open:', bedAssignmentNotificationOpen);
      console.log('Is loading notifications:', isLoadingNotifications);
      console.log('Read bed assignments count:', readBedAssignments.size);
      console.log('Total bookings:', allBookings.length);
      
      // ตรวจสอบว่ามีการจองที่ได้เตียงแล้วที่ยังไม่ได้อ่านหรือไม่
      const newBedAssignments = bedAssignedUserBookings.filter(booking => 
        !readBedAssignments.has(booking.id) && 
        !hasShownBedAssignment &&
        !pendingBedAssignments.has(booking.id)
      );
      
      if (newBedAssignments.length > 0 && !bedAssignmentNotificationOpen) {
        // ตรวจสอบเพิ่มเติมว่ามีข้อมูลจริงหรือไม่
        const validBedAssignments = newBedAssignments.filter(booking => 
          booking && booking.id && booking.status === 'bed-assigned'
        );
        
        if (validBedAssignments.length > 0) {
          console.log('✅ แสดงการแจ้งเตือนการมอบเตียง');
          console.log('Valid bed assignments:', validBedAssignments.length);
          console.log('Bed assignment details:', validBedAssignments.map(b => ({
            id: b.id,
            patientName: b.patientName,
            bedCard: b.bedCard,
            status: b.status
          })));
          
          // เพิ่มการตรวจสอบข้อมูลก่อนแสดง
          console.log('=== BED ASSIGNMENT DATA VERIFICATION ===');
          console.log('Total bed assigned user bookings:', bedAssignedUserBookings.length);
          console.log('Read bed assignments:', Array.from(readBedAssignments));
          console.log('Valid bed assignments to show:', validBedAssignments.length);
          console.log('Current bedAssignedBookings state:', bedAssignedBookings.length);
          
          // เพิ่มการจองเหล่านี้เข้า pendingBedAssignments
          const newPendingIds = new Set(pendingBedAssignments);
          validBedAssignments.forEach(booking => {
            newPendingIds.add(booking.id);
          });
          setPendingBedAssignments(newPendingIds);
          
          // ตรวจสอบว่าข้อมูลถูกต้องก่อน set state
          if (validBedAssignments.length > 0) {
            setBedAssignedBookings([...validBedAssignments]); // ใช้ spread operator เพื่อสร้าง array ใหม่
            setBedAssignmentNotificationOpen(true);
            setHasShownBedAssignment(true);
            
            console.log('✅ State updated successfully');
            console.log('New bedAssignedBookings length:', validBedAssignments.length);
            console.log('Notification open set to:', true);
            
            // เพิ่มการป้องกัน - ตรวจสอบว่าการแจ้งเตือนเปิดจริงหรือไม่
            setTimeout(() => {
              console.log('=== VERIFICATION AFTER TIMEOUT ===');
              console.log('Current bedAssignedBookings length:', bedAssignedBookings.length);
              console.log('Current notification open:', bedAssignmentNotificationOpen);
              if (!bedAssignmentNotificationOpen) {
                console.log('⚠️ การแจ้งเตือนถูกปิดไปเอง - เปิดใหม่');
                setBedAssignmentNotificationOpen(true);
              }
            }, 100);
          } else {
            console.log('❌ ไม่มีข้อมูลที่ถูกต้องสำหรับการแสดง');
          }
        } else {
          console.log('⚠️ ไม่มีข้อมูลการมอบเตียงที่ถูกต้อง');
        }
      } else {
        console.log('ℹ️ ไม่แสดงการแจ้งเตือนการมอบเตียง');
        console.log('- New bed assignments > 0:', newBedAssignments.length > 0);
        console.log('- Has shown before:', hasShownBedAssignment);
        console.log('- Pending assignments:', pendingBedAssignments.size);
        console.log('- Notification not open:', !bedAssignmentNotificationOpen);
      }
    } else {
      console.log('⏳ Skipping bed assignment check - still loading or no read data');
      console.log('- Is loading notifications:', isLoadingNotifications);
      console.log('- Read bed assignments count:', readBedAssignments.size);
      console.log('- Total bookings:', allBookings.length);
    }
  }, [bedAssignedUserBookings, bedAssignmentNotificationOpen, isLoadingNotifications, readBedAssignments.size, allBookings.length, hasShownBedAssignment, pendingBedAssignments.size]);

  // ซ่อนการแจ้งเตือนการยืนยันเมื่อไม่มีรายการที่ยังไม่ได้อ่าน
  useEffect(() => {
    // รอให้โหลดข้อมูลเสร็จ แสดงการแจ้งเตือนแล้ว และไม่มีรายการที่ยังไม่ได้อ่านก่อนซ่อน
    if (!isLoadingNotifications && 
        readConfirmations.size > 0 && 
        hasShownConfirmation &&
        unreadConfirmations.length === 0 && 
        confirmationNotificationOpen) {
      console.log('=== HIDING CONFIRMATION NOTIFICATION ===');
      console.log('No unread confirmations, hiding notification');
      console.log('Read confirmations count:', readConfirmations.size);
      console.log('Unread confirmations:', unreadConfirmations.length);
      console.log('Notification open:', confirmationNotificationOpen);
      console.log('Has shown confirmation:', hasShownConfirmation);
      setConfirmationNotificationOpen(false);
      setConfirmedBookings([]);
      setHasShownConfirmation(false);
    }
  }, [unreadConfirmations, confirmationNotificationOpen, isLoadingNotifications, readConfirmations.size, hasShownConfirmation]);

  // ซ่อนการแจ้งเตือนการมอบเตียงเมื่อไม่มีรายการที่ยังไม่ได้อ่าน
  useEffect(() => {
    // รอให้โหลดข้อมูลเสร็จ แสดงการแจ้งเตือนแล้ว และไม่มีรายการที่ยังไม่ได้อ่านก่อนซ่อน
    if (!isLoadingNotifications && 
        readBedAssignments.size > 0 && 
        hasShownBedAssignment &&
        allBookings.length > 0) {
      
      // ตรวจสอบว่ามีการจองที่ได้เตียงแล้วที่ยังไม่ได้อ่านหรือไม่
      const remainingBedAssignments = bedAssignedUserBookings.filter(booking => 
        !readBedAssignments.has(booking.id)
      );
      
      if (remainingBedAssignments.length === 0 && bedAssignmentNotificationOpen) {
        console.log('=== HIDING BED ASSIGNMENT NOTIFICATION ===');
        console.log('No remaining unread bed assignments, hiding notification');
        console.log('Read bed assignments count:', readBedAssignments.size);
        console.log('Remaining bed assignments:', remainingBedAssignments.length);
        console.log('Notification open:', bedAssignmentNotificationOpen);
        console.log('Has shown bed assignment:', hasShownBedAssignment);
        setBedAssignmentNotificationOpen(false);
        setBedAssignedBookings([]);
        setHasShownBedAssignment(false);
        
        // รีเซ็ต pending assignments
        setPendingBedAssignments(new Set());
      }
    }
  }, [bedAssignedUserBookings, bedAssignmentNotificationOpen, isLoadingNotifications, readBedAssignments.size, hasShownBedAssignment, allBookings.length]);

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
      
      // อัปเดตสถานะการอ่านใน Firebase
      const success = await updateNotificationStatus(user?.uid || '', confirmedBookings.map(b => b.id));
      
      if (success) {
        console.log('✅ อัปเดตสถานะการอ่านการยืนยันใน Firebase สำเร็จ');
        
        // อัปเดต local state
        const newReadConfirmations = new Set(readConfirmations);
        confirmedBookings.forEach(booking => {
          newReadConfirmations.add(booking.id);
        });
        setReadConfirmations(newReadConfirmations);
        
        // ปิดการแจ้งเตือน
        setConfirmationNotificationOpen(false);
        setConfirmedBookings([]);
        setHasShownConfirmation(false);
        
        // อัปเดตจำนวนการแจ้งเตือน
        const remainingUnread = unreadConfirmations.filter(b => !confirmedBookings.some(cb => cb.id === b.id));
        const newCount = remainingUnread.length + unreadBedAssignments.length;
        setNotificationCount(newCount);
        
        console.log('✅ อัปเดต local state สำเร็จ');
        console.log('New read confirmations count:', newReadConfirmations.size);
        console.log('Remaining unread confirmations:', remainingUnread.length);
        console.log('New total notification count:', newCount);
      } else {
        console.error('❌ ไม่สามารถอัปเดตสถานะการอ่านการยืนยันได้');
      }
    } catch (error) {
      console.error('❌ Error closing confirmation notification:', error);
    }
  };

  // จัดการการปิดการแจ้งเตือนการมอบเตียง
  const handleBedAssignmentNotificationClose = async () => {
    try {
      console.log('=== CLOSING BED ASSIGNMENT NOTIFICATION ===');
      console.log('Bed assigned bookings to mark as read:', bedAssignedBookings.length);
      console.log('Current read bed assignments count:', readBedAssignments.size);
      
      // อัปเดตสถานะการอ่านใน Firebase
      const success = await updateNotificationStatus(user?.uid || '', bedAssignedBookings.map(b => b.id));
      
      if (success) {
        console.log('✅ อัปเดตสถานะการอ่านการมอบเตียงใน Firebase สำเร็จ');
        
        // อัปเดต local state
        const newReadBedAssignments = new Set(readBedAssignments);
        bedAssignedBookings.forEach(booking => {
          newReadBedAssignments.add(booking.id);
        });
        setReadBedAssignments(newReadBedAssignments);
        
        // ปิดการแจ้งเตือน
        setBedAssignmentNotificationOpen(false);
        setBedAssignedBookings([]);
        setHasShownBedAssignment(false);
        
        // รีเซ็ต pending assignments
        setPendingBedAssignments(new Set());
        
        // อัปเดตจำนวนการแจ้งเตือน
        const remainingUnread = unreadBedAssignments.filter(b => !bedAssignedBookings.some(cb => cb.id === b.id));
        const newCount = unreadConfirmations.length + remainingUnread.length;
        setNotificationCount(newCount);
        
        console.log('✅ อัปเดต local state สำเร็จ');
        console.log('New read bed assignments count:', newReadBedAssignments.size);
        console.log('Remaining unread bed assignments:', remainingUnread.length);
        console.log('New total notification count:', newCount);
      } else {
        console.error('❌ ไม่สามารถอัปเดตสถานะการอ่านการมอบเตียงได้');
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
            
            {/* แสดงจำนวนการแจ้งเตือนรวม */}
            {notificationCount > 0 && (
              <Chip
                label={`การแจ้งเตือน: ${notificationCount}`}
                color="primary"
                size="small"
                sx={{ 
                  fontFamily: 'Kanit',
                  fontWeight: 'bold',
                  animation: 'notification-bounce 2s infinite'
                }}
              />
            )}

            {/* แสดงจำนวนการแจ้งเตือนการยืนยัน */}
            {unreadConfirmations.length > 0 && (
              <Chip
                label={`ยืนยันแล้ว: ${unreadConfirmations.length}`}
                color="success"
                size="small"
                sx={{ 
                  fontFamily: 'Kanit',
                  fontWeight: 'bold',
                  animation: 'notification-bounce 2s infinite'
                }}
              />
            )}

            {/* แสดงจำนวนการแจ้งเตือนได้เตียง */}
            {unreadBedAssignments.length > 0 && (
              <Chip
                label={`ได้เตียงแล้ว: ${unreadBedAssignments.length}`}
                color="warning"
                size="small"
                sx={{ 
                  fontFamily: 'Kanit',
                  fontWeight: 'bold',
                  animation: 'notification-bounce 2s infinite'
                }}
              />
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

      {/* การแจ้งเตือนการมอบเตียง */}
      <BedAssignmentNotification
        bedAssignedBookings={bedAssignedBookings}
        open={bedAssignmentNotificationOpen}
        onClose={handleBedAssignmentNotificationClose}
        soundEnabled={soundEnabled}
      />
    </Container>
  );
};

export default UserDashboard;
