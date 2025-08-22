import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Box,
  Chip,
  Badge
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Bed as BedIcon,
  Person as PersonIcon,
  Logout as LogoutIcon,
  Settings as SettingsIcon,
  Notifications as NotificationsIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useBookingContext } from '../../contexts/BookingContext';
import { getNotificationStatus, onNotificationStatusChange } from '../../firebase/notificationService';

const Header: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { allBookings } = useBookingContext();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const [readBookings, setReadBookings] = useState<Set<string>>(new Set());
  
  const isAdmin = user?.role === 'admin';

  // คำนวณจำนวนการแจ้งเตือนที่ยังไม่ได้อ่าน
  useEffect(() => {
    if (allBookings.length > 0) {
      if (isAdmin) {
        // สำหรับ Admin: นับการจองใหม่ที่ยังไม่ได้อ่าน
        const unreadCount = allBookings.filter(booking => 
          booking.userId !== 'admin' && 
          !booking.isUrgent && 
          !booking.urgentReason &&
          booking.status === 'pending' &&
          !readBookings.has(booking.id)
        ).length;
        
        console.log('=== ADMIN NOTIFICATION COUNT ===');
        console.log('Total bookings:', allBookings.length);
        console.log('Pending user bookings:', allBookings.filter(b => b.userId !== 'admin' && b.status === 'pending').length);
        console.log('Read bookings count:', readBookings.size);
        console.log('Unread count:', unreadCount);
        
        setNotificationCount(unreadCount);
      } else {
        // สำหรับ User: นับการยืนยันการจองที่ยังไม่ได้อ่าน
        const unreadConfirmations = allBookings.filter(booking => {
          // ตรวจสอบว่าเป็นการจองของผู้ใช้นี้
          if (booking.userId !== user?.uid || booking.status !== 'confirmed') {
            return false;
          }
          
          // ตรวจสอบว่าไม่ได้อ่านแล้ว
          if (readBookings.has(booking.id)) {
            return false;
          }
          
          // ตรวจสอบว่าเป็นการยืนยันใหม่ (ไม่เกิน 24 ชั่วโมง)
          if (booking.adminAcceptedAt) {
            const acceptedTime = new Date(booking.adminAcceptedAt);
            const now = new Date();
            const timeDiff = now.getTime() - acceptedTime.getTime();
            const hoursDiff = timeDiff / (1000 * 60 * 60);
            
            // ถ้าเป็นการยืนยันเกิน 24 ชั่วโมง ให้ถือว่าเก่าแล้ว
            if (hoursDiff > 24) {
              return false;
            }
          }
          
          return true;
        }).length;
        
        console.log('=== USER NOTIFICATION COUNT ===');
        console.log('Total bookings:', allBookings.length);
        console.log('User ID:', user?.uid);
        console.log('Confirmed user bookings:', allBookings.filter(b => b.userId === user?.uid && b.status === 'confirmed').length);
        console.log('Read bookings count:', readBookings.size);
        console.log('Unread confirmations (new only):', unreadConfirmations);
        
        setNotificationCount(unreadConfirmations);
      }
    }
  }, [allBookings, readBookings, isAdmin, user?.uid]);

  // โหลดสถานะการอ่านการแจ้งเตือน
  useEffect(() => {
    if (user?.uid) {
      // โหลดข้อมูลเริ่มต้น
      const loadNotificationStatus = async () => {
        try {
          console.log('=== HEADER: LOADING NOTIFICATION STATUS ===');
          console.log('User ID:', user.uid);
          console.log('User role:', user.role);
          
          const status = await getNotificationStatus(user.uid);
          if (status) {
            console.log('✅ Header: Loaded notification status successfully');
            console.log('Read bookings count:', status.readBookings.length);
            console.log('Read booking IDs:', status.readBookings);
            setReadBookings(new Set(status.readBookings));
          } else {
            console.log('ℹ️ Header: No notification status found');
            setReadBookings(new Set());
          }
        } catch (error) {
          console.error('❌ Header: Error loading notification status:', error);
          setReadBookings(new Set());
        }
      };

      loadNotificationStatus();

      // ตั้งค่า real-time listener
      console.log('=== HEADER: SETTING UP REAL-TIME LISTENER ===');
      const unsubscribe = onNotificationStatusChange(user.uid, (status) => {
        if (status) {
          console.log('✅ Header: Real-time update received');
          console.log('Read bookings count:', status.readBookings.length);
          console.log('Read booking IDs:', status.readBookings);
          setReadBookings(new Set(status.readBookings));
        } else {
          console.log('ℹ️ Header: Real-time update - no status');
          setReadBookings(new Set());
        }
      });

      return () => {
        console.log('=== HEADER: CLEANING UP REAL-TIME LISTENER ===');
        unsubscribe();
      };
    }
  }, [user?.uid]);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleChangePassword = () => {
    // TODO: เปิด dialog เปลี่ยนรหัสผ่าน
    handleMenuClose();
  };

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/admin':
        return 'จัดการเตียง';
      case '/user':
        return 'จองเตียง';
      case '/dashboard':
        return 'สรุปข้อมูล';
      default:
        return 'ICU Booking System';
    }
  };

  const getNavigationButtons = () => {
    if (isAdmin) {
      return (
        <>
          <Button
            color="inherit"
            startIcon={<BedIcon />}
            onClick={() => navigate('/admin')}
            sx={{ 
              fontFamily: 'Kanit',
              backgroundColor: location.pathname === '/admin' ? 'rgba(255,255,255,0.1)' : 'transparent'
            }}
          >
            จัดการเตียง
          </Button>
        </>
      );
    } else {
      return null;
    }
  };

  return (
    <AppBar position="static" sx={{ backgroundColor: '#1976d2' }}>
      <Toolbar>
        <Typography 
          variant="h6" 
          component="div" 
          sx={{ 
            flexGrow: 1, 
            fontFamily: 'Kanit', 
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            gap: 1
          }}
        >
          <img 
            src="/logo512.png" 
            alt="BBS SICU Logo" 
            style={{ 
              width: '32px', 
              height: '32px',
              borderRadius: '4px'
            }} 
          />
          SICU BBS APPLICATION
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {getNavigationButtons()}
          
          {/* แสดงจำนวนการแจ้งเตือนสำหรับแอดมินและผู้ใช้ */}
          {notificationCount > 0 && (
            <Chip
              label={
                isAdmin 
                  ? `🔔 ${notificationCount} การจองใหม่`
                  : `✅ ${notificationCount} การจองได้รับการยืนยันแล้ว`
              }
              color={isAdmin ? "error" : "success"}
              size="medium"
              sx={{ 
                fontFamily: 'Kanit',
                fontSize: '0.9rem',
                fontWeight: 'bold',
                py: 1,
                px: 2,
                height: 'auto',
                minHeight: '40px',
                animation: 'pulse 2s infinite',
                '@keyframes pulse': {
                  '0%': { opacity: 1 },
                  '50%': { opacity: 0.7 },
                  '100%': { opacity: 1 }
                }
              }}
            />
          )}
          
          <Chip
            label={user?.ward || 'ไม่ระบุหน่วยงาน'}
            color="secondary"
            size="medium"
            sx={{ 
              fontFamily: 'Kanit',
              fontSize: '1rem',
              fontWeight: 'bold',
              py: 1,
              px: 2,
              height: 'auto',
              minHeight: '40px'
            }}
          />
          
          <IconButton
            color="inherit"
            onClick={handleMenuOpen}
            sx={{ ml: 1 }}
          >
            <Avatar sx={{ width: 32, height: 32, bgcolor: '#4caf50' }}>
              <PersonIcon />
            </Avatar>
          </IconButton>
        </Box>

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
          sx={{ fontFamily: 'Kanit' }}
        >
          <MenuItem onClick={handleChangePassword}>
            <SettingsIcon sx={{ mr: 1 }} />
            เปลี่ยนรหัสผ่าน
          </MenuItem>
          <MenuItem onClick={handleLogout}>
            <LogoutIcon sx={{ mr: 1 }} />
            ออกจากระบบ
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
