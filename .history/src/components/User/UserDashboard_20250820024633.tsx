import React, { useState } from 'react';
import {
  Box,
  Tabs,
  Tab,
  Typography,
  Paper,
  Container,
  Button,
  Grid
} from '@mui/material';
import { Bed } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import BedStatusView from './BedStatusView';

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
  const { user } = useAuth();

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleBookingDialogOpen = () => {
    // เปิด Dialog จองเตียง (จะต้องเพิ่ม Dialog component ภายหลัง)
    console.log('เปิด Dialog จองเตียง');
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
          </Grid>
          <Grid item xs={12} md={4} sx={{ textAlign: 'right' }}>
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
          </Grid>
        </Grid>
      </Paper>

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
          <Typography variant="h5" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 3 }}>
            📋 รายการจอง
          </Typography>
          <Typography variant="body1" sx={{ fontFamily: 'Kanit', color: '#666' }}>
            รายการจองทั้งหมดจะอยู่ที่นี่
          </Typography>
        </TabPanel>
      </Paper>
    </Container>
  );
};

export default UserDashboard;
