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
  const [notificationStatus, setNotificationStatus] = useState<any>(null);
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
      const loadNotificationStatus = async () => {
        try {
          const status = await getNotificationStatus(user.uid);
          if (status) {
            setNotificationStatus(status);
            setReadBookings(new Set(status.readBookings));
          }
        } catch (error) {
          console.error('Error loading notification status:', error);
        }
      };

      loadNotificationStatus();

      // ตั้งค่า real-time listener
      const unsubscribe = onNotificationStatusChange(user.uid, (status) => {
        if (status) {
          setNotificationStatus(status);
          setReadBookings(new Set(status.readBookings));
        }
      });

      return () => unsubscribe();
    }
  }, [user?.uid]);

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleClose();
  };

  const handleChangePassword = () => {
    // TODO: เปิด dialog เปลี่ยนรหัสผ่าน
    handleClose();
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
    if (!user) return null;

    if (isAdmin) {
      return (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            color="inherit"
            startIcon={<DashboardIcon />}
            onClick={() => navigate('/admin')}
            sx={{ fontFamily: 'Kanit' }}
          >
            แอดมิน
          </Button>
          <Button
            color="inherit"
            startIcon={<BedIcon />}
            onClick={() => navigate('/admin/beds')}
            sx={{ fontFamily: 'Kanit' }}
          >
            จัดการเตียง
          </Button>
        </Box>
      );
    } else {
      return (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            color="inherit"
            startIcon={<DashboardIcon />}
            onClick={() => navigate('/dashboard')}
            sx={{ fontFamily: 'Kanit' }}
          >
            แดชบอร์ด
          </Button>
          <Button
            color="inherit"
            startIcon={<PersonIcon />}
            onClick={() => navigate('/bookings')}
            sx={{ fontFamily: 'Kanit' }}
          >
            การจองของฉัน
          </Button>
        </Box>
      );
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
            onClick={handleMenu}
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
          onClose={handleClose}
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
