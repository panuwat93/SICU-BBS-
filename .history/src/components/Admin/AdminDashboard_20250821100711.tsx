import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Tabs,
  Tab,
  Typography,
  Paper,
  Switch,
  FormControlLabel,
  Alert,
  Chip
} from '@mui/material';
import {
  Bed as BedIcon,
  Queue as QueueIcon,
  Person as PersonIcon,
  Cancel as CancelIcon
} from '@mui/icons-material';
import BedManagement from './BedManagement';
import QueueTable from './QueueTable';
import DischargedPatientsTable from './DischargedPatientsTable';
import CanceledPatientsTable from './CanceledPatientsTable';
import { useBookingContext } from '../../contexts/BookingContext';
import { useAuth } from '../../contexts/AuthContext';
import { Booking } from '../../types';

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
      id={`admin-tabpanel-${index}`}
      aria-labelledby={`admin-tab-${index}`}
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

const AdminDashboard: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const { user } = useAuth();

  const { allBookings } = useBookingContext();





  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  // จัดการการแจ้งเตือน
  const handleNotificationClose = async () => {
    if (!user?.uid) return;

    try {
      setIsLoadingNotifications(true);
      
      // บันทึกลง database
      const bookingIds = newBookings.map(booking => booking.id);
      console.log('บันทึกสถานะการอ่านการแจ้งเตือน:', bookingIds);
      
      const success = await updateNotificationStatus(user.uid, bookingIds);
      
      if (success) {
        // อัปเดต local state
        const newReadBookings = new Set(readBookings);
        newBookings.forEach(booking => {
          newReadBookings.add(booking.id);
        });
        setReadBookings(newReadBookings);
        
        // รีเซ็ตการแจ้งเตือน
        setNotificationOpen(false);
        setNewBookings([]);
        setNotificationCount(0);
        
        console.log('บันทึกสถานะการแจ้งเตือนสำเร็จ');
      } else {
        console.error('ไม่สามารถบันทึกสถานะการแจ้งเตือนได้');
        alert('เกิดข้อผิดพลาดในการบันทึกสถานะการแจ้งเตือน กรุณาลองใหม่อีกครั้ง');
      }
    } catch (error) {
      console.error('Error saving notification status:', error);
      alert('เกิดข้อผิดพลาดในการบันทึกสถานะการแจ้งเตือน กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsLoadingNotifications(false);
    }
  };



  const tabs = [
    {
      label: 'จัดการเตียง',
      icon: <BedIcon />,
      component: <BedManagement />
    },
    {
      label: 'รายการจอง',
      icon: <QueueIcon />,
      component: <QueueTable soundEnabled={soundEnabled} />
    },
    {
      label: 'ผู้ป่วยที่จำหน่ายแล้ว',
      icon: <PersonIcon />,
      component: <DischargedPatientsTable />
    },
    {
      label: 'รายการผู้ป่วยยกเลิก',
      icon: <CancelIcon />,
      component: <CanceledPatientsTable />
    }
  ];

  return (
    <Box sx={{
      '@keyframes pulse': {
        '0%': {
          transform: 'scale(1)',
          opacity: 1
        },
        '50%': {
          transform: 'scale(1.05)',
          opacity: 0.8
        },
        '100%': {
          transform: 'scale(1)',
          opacity: 1
        }
      },
      '@keyframes notification-bounce': {
        '0%, 100%': {
          transform: 'translateY(0)',
          opacity: 0.8
        },
        '50%': {
          transform: 'translateY(-5px)',
          opacity: 1
        }
      }
    }}>
      {/* Header */}
      <Paper elevation={2} sx={{ p: 3, mb: 3, backgroundColor: '#1976d2', color: 'white' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h4" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
              🏥 จัดการเตียงไอซียู
              {pendingBookings.length > 0 && (
                <Chip
                  label={`⏳ ${pendingBookings.length} รายการที่ยังไม่ยืนยันการจอง`}
                  color="warning"
                  size="small"
                  sx={{ 
                    ml: 2, 
                    fontFamily: 'Kanit', 
                    fontWeight: 'bold',
                    animation: 'pulse 2s infinite'
                  }}
                />
              )}
              {notificationCount > 0 && (
                <Chip
                  label={`🔔 ${notificationCount} การจองใหม่`}
                  color="error"
                  size="small"
                  sx={{ 
                    ml: 2, 
                    fontFamily: 'Kanit', 
                    fontWeight: 'bold',
                    animation: 'notification-bounce 2s infinite'
                  }}
                />
              )}
            </Typography>
            <Typography variant="body1" sx={{ fontFamily: 'Kanit', opacity: 0.9 }}>
              จัดการเตียง และรายการจอง (รวมการจองเร่งด่วน)
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                  color="secondary"
                />
              }
              label={
                <Typography sx={{ fontFamily: 'Kanit', color: 'white' }}>
                  🔊 เสียงแจ้งเตือน
                </Typography>
              }
            />
            
            {/* แสดงสถานะการแจ้งเตือน */}
            {isLoadingNotifications && (
              <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: 'rgba(255,255,255,0.8)' }}>
                🔄 กำลังโหลดสถานะการแจ้งเตือน...
              </Typography>
            )}
            
            {!isLoadingNotifications && notificationCount > 0 && (
              <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: 'rgba(255,255,255,0.9)' }}>
                📢 มีการจองใหม่ {notificationCount} รายการที่ยังไม่ได้อ่าน
              </Typography>
            )}
          </Box>
        </Box>
      </Paper>

      {/* Notification */}
      <Alert severity="info" sx={{ mb: 3, fontFamily: 'Kanit' }}>
        💡 <strong>คำแนะนำ:</strong> ใช้แท็บด้านล่างเพื่อจัดการฟีเจอร์ต่างๆ ของระบบ
        {notificationCount > 0 && (
          <Box sx={{ mt: 1 }}>
            🔔 <strong>การแจ้งเตือน:</strong> มีการจองใหม่ {notificationCount} รายการที่รอการตรวจสอบ
          </Box>
        )}
      </Alert>

      {/* Tabs */}
      <Paper elevation={2}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            aria-label="admin dashboard tabs"
            sx={{
              '& .MuiTab-root': {
                fontFamily: 'Kanit',
                fontWeight: 'bold',
                minHeight: 64,
                fontSize: '1rem'
              }
            }}
          >
            {tabs.map((tab, index) => (
              <Tab
                key={index}
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {tab.icon}
                    {tab.label}
                  </Box>
                }
                id={`admin-tab-${index}`}
                aria-controls={`admin-tabpanel-${index}`}
              />
            ))}
          </Tabs>
        </Box>

        {/* Tab Panels */}
        {tabs.map((tab, index) => (
          <TabPanel key={index} value={tabValue} index={index}>
            {tab.component}
          </TabPanel>
        ))}
      </Paper>

      {/* การแจ้งเตือนการจองใหม่ */}
      <NewBookingNotification
        newBookings={newBookings}
        open={notificationOpen}
        onClose={handleNotificationClose}
        soundEnabled={soundEnabled}
      />
    </Box>
  );
};

export default AdminDashboard;
