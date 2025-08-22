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
    !readConfirmations.has(booking.id) && 
    booking.status === 'confirmed' // เฉพาะการจองที่ยืนยันแล้ว
  );

  // ตรวจสอบการได้เตียงที่ยังไม่ได้อ่าน
  const unreadBedAssignments = bedAssignedUserBookings.filter(booking => 
    !readBedAssignments.has(booking.id) && 
    booking.status === 'bed-assigned' // เฉพาะการจองที่ได้เตียงแล้ว
  );

  // อัปเดตจำนวนการแจ้งเตือน - รอให้โหลดข้อมูลเสร็จก่อน
  useEffect(() => {
    // รอให้โหลดข้อมูลเสร็จก่อนอัปเดต notification count
    if (!isLoadingNotifications) {
      const totalUnread = unreadConfirmations.length + unreadBedAssignments.length;
      console.log('=== UPDATING NOTIFICATION COUNT ===');
      console.log('Unread confirmations:', unreadConfirmations.length);
      console.log('Unread bed assignments:', unreadBedAssignments.length);
      console.log('Total unread:', totalUnread);
      console.log('Current notification count:', notificationCount);
      console.log('Is loading notifications:', isLoadingNotifications);
      console.log('Read confirmations count:', readConfirmations.size);
      console.log('Read bed assignments count:', readBedAssignments.size);
      
      if (totalUnread !== notificationCount) {
        setNotificationCount(totalUnread);
        console.log('✅ Notification count updated from', notificationCount, 'to', totalUnread);
      } else {
        console.log('ℹ️ Notification count unchanged:', totalUnread);
      }
    } else {
      console.log('⏳ Skipping notification count update - still loading');
    }
  }, [unreadConfirmations, unreadBedAssignments, notificationCount, isLoadingNotifications, readConfirmations.size, readBedAssignments.size]);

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
            
            // แยกแยะระหว่างการยืนยันและการได้เตียง
            const newReadConfirmations = new Set<string>();
            const newReadBedAssignments = new Set<string>();
            
            // ตรวจสอบการจองแต่ละรายการว่าอยู่ในสถานะไหน
            for (const bookingId of status.readBookings) {
              const booking = allBookings.find(b => b.id === bookingId);
              if (booking) {
                // การจองที่ยืนยันแล้ว (ยังไม่ได้เตียง)
                if (booking.status === 'confirmed') {
                  newReadConfirmations.add(bookingId);
                }
                // การจองที่ได้เตียงแล้ว (รวมถึงที่เคยยืนยันแล้ว)
                if (booking.status === 'bed-assigned') {
                  newReadBedAssignments.add(bookingId);
                  // ถ้าได้เตียงแล้ว ให้ลบออกจากการยืนยัน
                  newReadConfirmations.delete(bookingId);
                }
              }
            }
            
            // ตรวจสอบการจองที่ไม่ได้อยู่ใน readBookings
            for (const booking of allBookings) {
              if (booking.userId === user?.uid && !status.readBookings.includes(booking.id)) {
                // การจองที่ยืนยันแล้วแต่ยังไม่ได้อ่าน
                if (booking.status === 'confirmed') {
                  console.log(`Found unread confirmation: ${booking.id} - ${booking.patientName}`);
                }
                // การจองที่ได้เตียงแล้วแต่ยังไม่ได้อ่าน
                if (booking.status === 'bed-assigned') {
                  console.log(`Found unread bed assignment: ${booking.id} - ${booking.patientName}`);
                }
              }
            }
            
            setReadConfirmations(newReadConfirmations);
            setReadBedAssignments(newReadBedAssignments);
            
            console.log('✅ อัปเดต local state สำเร็จ');
            console.log('New read confirmations count:', newReadConfirmations.size);
            console.log('New read bed assignments count:', newReadBedAssignments.size);
            console.log('Read confirmations IDs:', Array.from(newReadConfirmations));
            console.log('Read bed assignments IDs:', Array.from(newReadBedAssignments));
            
            // Debug: ตรวจสอบการจองแต่ละรายการ
            console.log('=== DEBUG: BOOKING STATUS ANALYSIS ===');
            for (const bookingId of status.readBookings) {
              const booking = allBookings.find(b => b.id === bookingId);
              if (booking) {
                console.log(`Booking ${bookingId}:`, {
                  patientName: booking.patientName,
                  status: booking.status,
                  isConfirmed: booking.status === 'confirmed',
                  isBedAssigned: booking.status === 'bed-assigned',
                  inReadConfirmations: newReadConfirmations.has(bookingId),
                  inReadBedAssignments: newReadBedAssignments.has(bookingId)
                });
              } else {
                console.log(`Booking ${bookingId}: ไม่พบใน allBookings`);
              }
            }
            console.log('=== END DEBUG ===');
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
          
          const newReadConfirmations = new Set<string>();
          const newReadBedAssignments = new Set<string>();
          
          for (const bookingId of status.readBookings) {
            const booking = allBookings.find(b => b.id === bookingId);
            if (booking) {
              // การจองที่ยืนยันแล้ว (ยังไม่ได้เตียง)
              if (booking.status === 'confirmed') {
                newReadConfirmations.add(bookingId);
              }
              // การจองที่ได้เตียงแล้ว (รวมถึงที่เคยยืนยันแล้ว)
              if (booking.status === 'bed-assigned') {
                newReadBedAssignments.add(bookingId);
                // ถ้าได้เตียงแล้ว ให้ลบออกจากการยืนยัน
                newReadConfirmations.delete(bookingId);
              }
            }
          }
          
          // ตรวจสอบการจองที่ไม่ได้อยู่ใน readBookings (real-time)
          for (const booking of allBookings) {
            if (booking.userId === user?.uid && !status.readBookings.includes(booking.id)) {
              // การจองที่ยืนยันแล้วแต่ยังไม่ได้อ่าน
              if (booking.status === 'confirmed') {
                console.log(`Real-time: Found unread confirmation: ${booking.id} - ${booking.patientName}`);
              }
              // การจองที่ได้เตียงแล้วแต่ยังไม่ได้อ่าน
              if (booking.status === 'bed-assigned') {
                console.log(`Real-time: Found unread bed assignment: ${booking.id} - ${booking.patientName}`);
              }
            }
          }
          
          setReadConfirmations(newReadConfirmations);
          setReadBedAssignments(newReadBedAssignments);
          
          console.log('✅ อัปเดต local state จาก real-time สำเร็จ');
          console.log('New read confirmations count:', newReadConfirmations.size);
          console.log('New read bed assignments count:', newReadBedAssignments.size);
          
          // Debug: ตรวจสอบการจองแต่ละรายการใน real-time
          console.log('=== DEBUG: REAL-TIME BOOKING STATUS ANALYSIS ===');
          for (const bookingId of status.readBookings) {
            const booking = allBookings.find(b => b.id === bookingId);
            if (booking) {
              console.log(`Real-time Booking ${bookingId}:`, {
                patientName: booking.patientName,
                status: booking.status,
                isConfirmed: booking.status === 'confirmed',
                isBedAssigned: booking.status === 'bed-assigned',
                inReadConfirmations: newReadConfirmations.has(bookingId),
                inReadBedAssignments: newReadBedAssignments.has(bookingId)
              });
            } else {
              console.log(`Real-time Booking ${bookingId}: ไม่พบใน allBookings`);
            }
          }
          console.log('=== END REAL-TIME DEBUG ===');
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
  }, [user?.uid]);

  // ตรวจสอบการยืนยันการจองใหม่ - รอให้โหลดข้อมูลเสร็จก่อน
  useEffect(() => {
    // รอให้โหลดข้อมูลเสร็จและไม่มีรายการที่ยังไม่ได้อ่าน
    if (!isLoadingNotifications && unreadConfirmations.length === 0 && confirmationNotificationOpen) {
      console.log('=== HIDING CONFIRMATION NOTIFICATION ===');
      console.log('No unread confirmations, hiding notification');
      setConfirmationNotificationOpen(false);
      setConfirmedBookings([]);
    }
  }, [unreadConfirmations, confirmationNotificationOpen, isLoadingNotifications]);

  // แสดงการแจ้งเตือนเฉพาะเมื่อโหลดข้อมูลเสร็จและมีรายการที่ยังไม่ได้อ่าน
  useEffect(() => {
    // ตรวจสอบว่าโหลดข้อมูลเสร็จแล้วและมีรายการที่ยังไม่ได้อ่านจริงๆ
    if (!isLoadingNotifications && 
        unreadConfirmations.length > 0 && 
        !confirmationNotificationOpen) {
        
      console.log('=== SHOWING CONFIRMATION NOTIFICATION ===');
      console.log('Unread confirmations:', unreadConfirmations.length);
      console.log('Notification open:', confirmationNotificationOpen);
      console.log('Is loading:', isLoadingNotifications);
      console.log('Read confirmations count:', readConfirmations.size);
      console.log('Total confirmed bookings:', confirmedUserBookings.length);
      
      // ตรวจสอบรายละเอียดเพิ่มเติม
      console.log('รายละเอียดการยืนยัน:', unreadConfirmations.map(b => ({
        id: b.id,
        patientName: b.patientName,
        status: b.status,
        confirmedAt: b.adminAcceptedAt
      })));
      
      console.log('รายการที่อ่านแล้ว:', Array.from(readConfirmations));
      
      setConfirmedBookings(unreadConfirmations);
      setConfirmationNotificationOpen(true);
    } else if (!isLoadingNotifications && unreadConfirmations.length === 0) {
      console.log('=== NO CONFIRMATION NOTIFICATIONS TO SHOW ===');
      console.log('Unread confirmations:', unreadConfirmations.length);
      console.log('Is loading:', isLoadingNotifications);
      console.log('Read confirmations count:', readConfirmations.size);
      console.log('Total confirmed bookings:', confirmedUserBookings.length);
    }
  }, [unreadConfirmations, confirmationNotificationOpen, isLoadingNotifications, readConfirmations.size, confirmedUserBookings.length]);

  // แสดงการแจ้งเตือนได้เตียงเฉพาะเมื่อโหลดข้อมูลเสร็จและมีรายการที่ยังไม่ได้อ่าน
  useEffect(() => {
    // ตรวจสอบว่าโหลดข้อมูลเสร็จแล้วและมีรายการที่ยังไม่ได้อ่านจริงๆ
    if (!isLoadingNotifications && 
        unreadBedAssignments.length > 0 && 
        !bedAssignmentNotificationOpen) {
        
      console.log('=== SHOWING BED ASSIGNMENT NOTIFICATION ===');
      console.log('Unread bed assignments:', unreadBedAssignments.length);
      console.log('Notification open:', bedAssignmentNotificationOpen);
      console.log('Is loading:', isLoadingNotifications);
      console.log('Read bed assignments count:', readBedAssignments.size);
      console.log('Total bed assigned bookings:', bedAssignedUserBookings.length);
      
      // ตรวจสอบรายละเอียดเพิ่มเติม
      console.log('รายละเอียดการได้เตียง:', unreadBedAssignments.map(b => ({
        id: b.id,
        patientName: b.patientName,
        status: b.status,
        bedCard: b.bedCard,
        bedType: b.bedType,
        bedAssignedAt: b.bedAssignedAt
      })));
      
      console.log('รายการที่อ่านแล้ว:', Array.from(readBedAssignments));
      
      setBedAssignments(unreadBedAssignments);
      setBedAssignmentNotificationOpen(true);
    } else if (!isLoadingNotifications && unreadBedAssignments.length === 0) {
      console.log('=== NO BED ASSIGNMENT NOTIFICATIONS TO SHOW ===');
      console.log('Unread bed assignments:', unreadBedAssignments.length);
      console.log('Is loading:', isLoadingNotifications);
      console.log('Read bed assignments count:', readBedAssignments.size);
      console.log('Total bed assigned bookings:', bedAssignedUserBookings.length);
    }
  }, [unreadBedAssignments, bedAssignmentNotificationOpen, isLoadingNotifications, readBedAssignments.size, bedAssignedUserBookings.length]);

  // Debug log
  useEffect(() => {
    console.log('=== USER DASHBOARD DEBUG ===');
    console.log('User ID:', user?.uid);
    console.log('All bookings count:', allBookings.length);
    console.log('Confirmed user bookings:', confirmedUserBookings.length);
    console.log('Bed assigned user bookings:', bedAssignedUserBookings.length);
    console.log('Unread confirmations:', unreadConfirmations.length);
    console.log('Unread bed assignments:', unreadBedAssignments.length);
    console.log('Notification count:', notificationCount);
    console.log('Sound enabled:', soundEnabled);
    console.log('Is loading notifications:', isLoadingNotifications);
    console.log('Read confirmations count:', readConfirmations.size);
    console.log('Read bed assignments count:', readBedAssignments.size);
    
    // แสดงรายละเอียดการจองที่ได้เตียง
    if (bedAssignedUserBookings.length > 0) {
      console.log('รายละเอียดการจองที่ได้เตียง:', bedAssignedUserBookings.map(b => ({
        id: b.id,
        patientName: b.patientName,
        status: b.status,
        bedCard: b.bedCard,
        bedType: b.bedType,
        bedAssignedAt: b.bedAssignedAt
      })));
    }
    
    // แสดงรายละเอียดการจองที่ยืนยันแล้ว (เฉพาะที่ยังไม่ได้เตียง)
    if (confirmedUserBookings.length > 0) {
      const confirmedOnly = confirmedUserBookings.filter(b => b.status === 'confirmed');
      console.log('รายละเอียดการจองที่ยืนยันแล้ว (ยังไม่ได้เตียง):', confirmedOnly.map(b => ({
        id: b.id,
        patientName: b.patientName,
        status: b.status,
        adminAcceptedAt: b.adminAcceptedAt
      })));
    }
    
    // แสดงรายละเอียดการจองที่ได้เตียงแล้ว
    if (bedAssignedUserBookings.length > 0) {
      console.log('รายละเอียดการจองที่ได้เตียงแล้ว:', bedAssignedUserBookings.map(b => ({
        id: b.id,
        patientName: b.patientName,
        status: b.status,
        bedCard: b.bedCard,
        bedType: b.bedType,
        bedAssignedAt: b.bedAssignedAt
      })));
    }
    
    // แสดงรายละเอียดการจองทั้งหมด
    if (allBookings.length > 0) {
      console.log('รายละเอียดการจองทั้งหมด:', allBookings.map(b => ({
        id: b.id,
        patientName: b.patientName,
        status: b.status,
        userId: b.userId,
        isUrgent: (b as any).isUrgent
      })));
    }
    
    // แสดงรายละเอียดการจองที่ยังไม่ได้อ่าน
    console.log('=== UNREAD BOOKINGS ANALYSIS ===');
    console.log('Unread confirmations (confirmed but not bed-assigned):', unreadConfirmations.map(b => ({
      id: b.id,
      patientName: b.patientName,
      status: b.status,
      adminAcceptedAt: b.adminAcceptedAt
    })));
    console.log('Unread bed assignments (bed-assigned):', unreadBedAssignments.map(b => ({
      id: b.id,
      patientName: b.patientName,
      status: b.status,
      bedCard: b.bedCard,
      bedType: b.bedType
    })));
    console.log('=== END UNREAD ANALYSIS ===');
  }, [user?.uid, allBookings, confirmedUserBookings, bedAssignedUserBookings, unreadConfirmations, unreadBedAssignments, notificationCount, soundEnabled, isLoadingNotifications, readConfirmations, readBedAssignments]);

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

  // จัดการการแจ้งเตือนได้เตียง
  const handleBedAssignmentNotificationClose = async () => {
    if (!user?.uid) return;

    try {
      setIsLoadingNotifications(true);
      console.log('=== CLOSING BED ASSIGNMENT NOTIFICATION ===');
      console.log('Bed assignments to mark as read:', bedAssignments.length);
      console.log('Current read bed assignments count:', readBedAssignments.size);
      
      // บันทึกลง database
      const bookingIds = bedAssignments.map(booking => booking.id);
      console.log('บันทึกสถานะการอ่านการได้เตียง:', bookingIds);
      
      const success = await updateNotificationStatus(user.uid, bookingIds);
      
      if (success) {
        console.log('✅ บันทึกลงฐานข้อมูลสำเร็จ');
        
        // อัปเดต local state ทันที
        const newReadBedAssignments = new Set(readBedAssignments);
        bedAssignments.forEach(booking => {
          newReadBedAssignments.add(booking.id);
        });
        setReadBedAssignments(newReadBedAssignments);
        
        console.log('✅ อัปเดต local state สำเร็จ');
        console.log('จำนวนการอ่านการแจ้งเตือนได้เตียงใหม่:', newReadBedAssignments.size);
        console.log('Read booking IDs in local state:', Array.from(newReadBedAssignments));
        
        // รีเซ็ตการแจ้งเตือน
        setBedAssignmentNotificationOpen(false);
        setBedAssignments([]);
        
        // อัปเดต notification count
        const newCount = unreadBedAssignments.length - bedAssignments.length;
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
              const localIds = Array.from(newReadBedAssignments);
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
        console.error('❌ ไม่สามารถบันทึกสถานะการได้เตียงได้');
        alert('เกิดข้อผิดพลาดในการบันทึกสถานะการได้เตียง กรุณาลองใหม่อีกครั้ง');
      }
    } catch (error) {
      console.error('❌ Error saving bed assignment status:', error);
      alert('เกิดข้อผิดพลาดในการบันทึกสถานะการได้เตียง กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsLoadingNotifications(false);
      console.log('=== BED ASSIGNMENT CLOSING COMPLETED ===');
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
                  label={`🔔 ${notificationCount} การแจ้งเตือนใหม่`}
                  color="info"
                  size="medium"
                  sx={{ 
                    fontFamily: 'Kanit',
                    fontWeight: 'bold',
                    animation: 'notification-bounce 2s infinite'
                  }}
                />
                {unreadConfirmations.length > 0 && (
                  <Chip
                    label={`✅ ${unreadConfirmations.length} การจองได้รับการยืนยันแล้ว`}
                    color="success"
                    size="small"
                    sx={{ 
                      ml: 1,
                      fontFamily: 'Kanit',
                      fontWeight: 'bold'
                    }}
                  />
                )}
                {unreadBedAssignments.length > 0 && (
                  <Chip
                    label={`🏥 ${unreadBedAssignments.length} การจองได้เตียงแล้ว`}
                    color="warning"
                    size="small"
                    sx={{ 
                      ml: 1,
                      fontFamily: 'Kanit',
                      fontWeight: 'bold'
                    }}
                  />
                )}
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

      {/* การแจ้งเตือนได้เตียง */}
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
