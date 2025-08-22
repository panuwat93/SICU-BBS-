import React, { useState, useEffect, useContext } from 'react';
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
  const { user, logout } = useAuth();
  const { allBookings } = useBookingContext();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [notificationCount, setNotificationCount] = useState(0);
import React, { useState, useEffect, useContext } from 'react';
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

  // คำนวณจำนวนการแจ้งเตือน
  useEffect(() => {
    if (user?.uid && notificationStatus) {
      if (isAdmin) {
        // สำหรับแอดมิน: นับการจองที่รอการยืนยัน
        const pendingBookings = allBookings.filter(booking => 
          booking.status === 'pending' && 
          !notificationStatus.readBookings.includes(booking.id)
        );
        setNotificationCount(pendingBookings.length);
        console.log('=== ADMIN NOTIFICATION COUNT ===');
        console.log('Pending bookings:', pendingBookings.length);
        console.log('Read bookings in DB:', notificationStatus.readBookings.length);
        console.log('Total bookings:', allBookings.length);
      } else {
        // สำหรับ User: นับการยืนยันการจองและการได้เตียงที่ยังไม่ได้อ่าน
        const confirmedBookings = allBookings.filter(booking => 
          booking.userId === user.uid && 
          booking.status === 'confirmed' && 
          !notificationStatus.readBookings.includes(booking.id)
        );
        
        const bedAssignedBookings = allBookings.filter(booking => 
          booking.userId === user.uid && 
          booking.status === 'bed-assigned' && 
          !notificationStatus.readBookings.includes(booking.id)
        );
        
        const totalUnread = confirmedBookings.length + bedAssignedBookings.length;
        setNotificationCount(totalUnread);
        
        console.log('=== USER NOTIFICATION COUNT ===');
        console.log('Confirmed bookings (unread):', confirmedBookings.length);
        console.log('Bed assigned bookings (unread):', bedAssignedBookings.length);
        console.log('Total unread:', totalUnread);
        console.log('Read bookings in DB:', notificationStatus.readBookings.length);
        console.log('User ID:', user.uid);
      }
    }
  }, [user?.uid, notificationStatus, allBookings, isAdmin]);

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
          
          {/* แสดงจำนวนการแจ้งเตือน */}
          {notificationCount > 0 && (
            <Chip
              label={isAdmin ? 
                `การจองใหม่: ${notificationCount}` : 
                `การแจ้งเตือน: ${notificationCount}`
              }
              color={isAdmin ? "error" : "warning"}
              size="small"
              sx={{ 
                fontFamily: 'Kanit',
                fontWeight: 'bold',
                animation: 'notification-bounce 2s infinite',
                cursor: 'pointer'
              }}
              onClick={() => {
                if (isAdmin) {
                  // สำหรับแอดมิน: ไปที่หน้า Admin Dashboard
                  navigate('/admin');
                } else {
                  // สำหรับ User: ไปที่หน้า User Dashboard
                  navigate('/dashboard');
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
