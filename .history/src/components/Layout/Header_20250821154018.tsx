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
  Chip
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Bed as BedIcon,
  Person as PersonIcon,
  Logout as LogoutIcon,
  Settings as SettingsIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useNotification } from '../../contexts/NotificationContext';


const Header: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { newBookings } = useNotification();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  
  const isAdmin = user?.role === 'admin';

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
              backgroundColor: location.pathname === '/admin' ? 'rgba(255,255,255,0.1)' : 'transparent',
              position: 'relative'
            }}
          >
            จัดการเตียง
            {newBookings.length > 0 && (
              <Chip
                label={newBookings.length}
                color="error"
                size="small"
                sx={{
                  position: 'absolute',
                  top: -8,
                  right: -8,
                  minWidth: '20px',
                  height: '20px',
                  fontSize: '0.75rem',
                  fontFamily: 'Kanit',
                  fontWeight: 'bold'
                }}
              />
            )}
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