import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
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
import ToastNotification from '../Common/ToastNotification';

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
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [notification, setNotification] = useState<{
    open: boolean;
    type: 'success' | 'info' | 'warning' | 'error';
    title: string;
    message: string;
  }>({
    open: false,
    type: 'info',
    title: '',
    message: ''
  });

  const { allBookings } = useBookingContext();

  // อ่าน tab จาก URL และเปิดแท็บที่ถูกต้อง
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    console.log('URL tab parameter:', tabParam, 'current tabValue:', tabValue);
    
    if (tabParam) {
      const tabIndex = parseInt(tabParam);
      console.log('Parsed tab index:', tabIndex);
      
      if (tabIndex >= 0 && tabIndex < tabs.length) {
        // เปลี่ยนแท็บเฉพาะเมื่อ URL parameter ต่างจาก tabValue ปัจจุบัน
        if (tabIndex !== tabValue) {
          console.log('Setting tab value from', tabValue, 'to', tabIndex);
          setTabValue(tabIndex);
          console.log('Opening admin tab:', tabIndex, tabs[tabIndex].label);
        } else {
          console.log('Tab already set to', tabIndex, 'no change needed');
        }
      } else {
        console.log('Invalid tab index:', tabIndex, 'tabs length:', tabs.length);
      }
    } else {
      console.log('No tab parameter in URL');
    }
  }, [searchParams, tabValue]);

  // ตรวจสอบการจองที่ยังไม่ได้ยืนยัน
  const pendingBookings = useMemo(() => {
    return allBookings.filter(booking => 
      booking.status === 'pending'
    );
  }, [allBookings]);

  // รับ event การแจ้งเตือนจาก notificationUtils
  useEffect(() => {
    const handleNewBookingNotification = (event: CustomEvent) => {
      console.log('🎯 Admin Dashboard: รับ event การแจ้งเตือนใหม่!', event.detail);
      const { patientName, ward } = event.detail;
      setNotification({
        open: true,
        type: 'info',
        title: '🏥 การจองใหม่',
        message: `ผู้ป่วย: ${patientName} จาก ${ward}`
      });
      console.log('🎯 Admin Dashboard: แสดงป๊อปแจ้งเตือนแล้ว!', { patientName, ward });
    };

    console.log('🎯 Admin Dashboard: ตั้งค่า event listener สำหรับการแจ้งเตือน');
    window.addEventListener('new-booking-notification', handleNewBookingNotification as EventListener);

    // ทดสอบป๊อปอัพทันทีเมื่อโหลดหน้า
    setTimeout(() => {
      console.log('🎯 Admin Dashboard: ทดสอบป๊อปอัพ!');
      setNotification({
        open: true,
        type: 'info',
        title: '🏥 ทดสอบป๊อปอัพ',
        message: 'นี่คือการทดสอบป๊อปอัพในหน้า Admin Dashboard'
      });
    }, 2000);

    return () => {
      console.log('🎯 Admin Dashboard: ลบ event listener');
      window.removeEventListener('new-booking-notification', handleNewBookingNotification as EventListener);
    };
  }, []);

  // ตรวจสอบการจองใหม่และแสดงป๊อปอัพอัตโนมัติ
  useEffect(() => {
    if (allBookings.length > 0) {
      const newPendingBookings = allBookings.filter(booking => 
        booking.status === 'pending' && 
        booking.createdAt && 
        new Date(booking.createdAt.toDate()).getTime() > Date.now() - 30000 // 30 วินาทีที่ผ่านมา
      );

      if (newPendingBookings.length > 0) {
        const latestBooking = newPendingBookings[newPendingBookings.length - 1];
        console.log('🎯 Admin Dashboard: พบการจองใหม่!', latestBooking);
        
        setNotification({
          open: true,
          type: 'info',
          title: '🏥 การจองใหม่',
          message: `ผู้ป่วย: ${latestBooking.patientName} จาก ${latestBooking.ward}`
        });
      }
    }
  }, [allBookings]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    console.log('User manually changed tab from', tabValue, 'to', newValue);
    setTabValue(newValue);
    
    // ลบ tab parameter จาก URL เมื่อผู้ใช้เลือกแท็บด้วยตนเอง
    const currentParams = new URLSearchParams(searchParams);
    if (currentParams.has('tab')) {
      currentParams.delete('tab');
      const newUrl = `/admin${currentParams.toString() ? '?' + currentParams.toString() : ''}`;
      console.log('Removing tab parameter, navigating to:', newUrl);
      navigate(newUrl, { replace: true });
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
      component: <QueueTable />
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

  // Debug: แสดงข้อมูล tabs
  console.log('Tabs array:', tabs.map((tab, index) => `${index}: ${tab.label}`));
  console.log('Current tabValue:', tabValue);

  return (
    <Box>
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
                    fontWeight: 'bold'
                  }}
                />
              )}
            </Typography>
            <Typography variant="body1" sx={{ fontFamily: 'Kanit', opacity: 0.9 }}>
              จัดการเตียง และรายการจอง (รวมการจองเร่งด่วน)
            </Typography>
          </Box>

        </Box>
      </Paper>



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
        {tabs.map((tab, index) => {
          console.log(`Rendering tab ${index}: ${tab.label}, tabValue: ${tabValue}, shouldShow: ${tabValue === index}`);
          return (
            <TabPanel key={index} value={tabValue} index={index}>
              {tab.component}
            </TabPanel>
          );
        })}
      </Paper>

      {/* ป๊อปแจ้งเตือน */}
      <ToastNotification
        open={notification.open}
        onClose={() => setNotification(prev => ({ ...prev, open: false }))}
        type={notification.type}
        title={notification.title}
        message={notification.message}
        autoHideDuration={5000}
      />

    </Box>
  );
};

export default AdminDashboard;
