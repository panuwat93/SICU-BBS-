import React, { useState } from 'react';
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Bed as BedIcon,
  Person as PersonIcon,
  Logout as LogoutIcon,
  Settings as SettingsIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import BookingForm from '../User/BookingForm';

const Header: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  
  const isAdmin = user?.role === 'admin';

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleBookingDialogOpen = () => {
    setBookingDialogOpen(true);
  };

  const handleBookingDialogClose = () => {
    setBookingDialogOpen(false);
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
          <Button
            color="inherit"
            startIcon={<DashboardIcon />}
            onClick={() => navigate('/dashboard')}
            sx={{ 
              fontFamily: 'Kanit',
              backgroundColor: location.pathname === '/dashboard' ? 'rgba(255,255,255,0.1)' : 'transparent'
            }}
          >
            สรุปข้อมูล
          </Button>
        </>
      );
    } else {
      return (
        <>
          <Button
            color="inherit"
            startIcon={<BedIcon />}
            onClick={handleBookingDialogOpen}
            sx={{ 
              fontFamily: 'Kanit'
            }}
          >
            จองเตียง
          </Button>
          <Button
            color="inherit"
            startIcon={<DashboardIcon />}
            onClick={() => navigate('/dashboard')}
            sx={{ 
              fontFamily: 'Kanit',
              backgroundColor: location.pathname === '/dashboard' ? 'rgba(255,255,255,0.1)' : 'transparent'
            }}
          >
            สรุปข้อมูล
          </Button>
        </>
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
            cursor: 'pointer'
          }}
          onClick={() => navigate('/')}
        >
          🏥 ICU Booking System
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {getNavigationButtons()}
          
          <Chip
            label={user?.ward || 'ไม่ระบุหน่วยงาน'}
            color="secondary"
            size="small"
            sx={{ fontFamily: 'Kanit' }}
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

      {/* Booking Dialog */}
      <Dialog
        open={bookingDialogOpen}
        onClose={handleBookingDialogClose}
        maxWidth="md"
        fullWidth
        sx={{ fontFamily: 'Kanit' }}
      >
        <DialogTitle sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
          📝 จองเตียง ICU
        </DialogTitle>
        <DialogContent>
          <BookingForm onSuccess={handleBookingDialogClose} />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleBookingDialogClose} sx={{ fontFamily: 'Kanit' }}>
            ปิด
          </Button>
        </DialogActions>
      </Dialog>
    </AppBar>
  );
};

export default Header;
