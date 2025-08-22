import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Tabs,
  Tab,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions
} from '@mui/material';
import {
  Bed as BedIcon,
  Dashboard as DashboardIcon,
  Person as PersonIcon,
  AdminPanelSettings as AdminIcon
} from '@mui/icons-material';

import { useAuth } from '../../contexts/AuthContext';
import BedStatusView from '../User/BedStatusView';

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
      id={`home-tabpanel-${index}`}
      aria-labelledby={`home-tab-${index}`}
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
    id: `home-tab-${index}`,
    'aria-controls': `home-tabpanel-${index}`,
  };
}

const Home: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tabValue, setTabValue] = useState(0);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const isAdmin = user?.role === 'admin';

  return (
    <Box>
      {/* Welcome Section */}
      <Paper elevation={2} sx={{ p: 4, mb: 4, textAlign: 'center', backgroundColor: '#1976d2', color: 'white' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
          <img 
            src="/logo512.png" 
            alt="BBS SICU Logo" 
            style={{ 
              width: '48px', 
              height: '48px',
              borderRadius: '6px',
              marginRight: '16px'
            }} 
          />
          <Typography variant="h3" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
            BBS SICU APPLICATION
          </Typography>
        </Box>
        <Typography variant="h6" sx={{ fontFamily: 'Kanit', opacity: 0.9 }}>
          ระบบจองเตียง ICU ศัลยกรรม โรงพยาบาลสมุทรปราการ
        </Typography>
        <Typography variant="body1" sx={{ mt: 2, fontFamily: 'Kanit', opacity: 0.8 }}>
          สวัสดีคุณ {user?.username || 'ผู้ใช้'} จาก {user?.ward || 'ไม่ระบุหน่วยงาน'} ({user?.role === 'admin' ? 'ผู้ดูแลระบบ' : 'ผู้ใช้งาน'})
        </Typography>
      </Paper>

      {/* Quick Actions */}
      <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
        <Typography variant="h5" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 3 }}>
          🚀 ฟีเจอร์หลัก
        </Typography>
        
        <Grid container spacing={3}>
          {isAdmin ? (
            // Admin Quick Actions
            <>
              <Grid item xs={12} md={4}>
                <Card elevation={2}>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <AdminIcon sx={{ fontSize: 48, color: '#1976d2', mb: 2 }} />
                    <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                      จัดการเตียง
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', mb: 2 }}>
                      จัดการเตียง ICU จองเร่งด่วน และคิวรอเตียง
                    </Typography>
                  </CardContent>
                  <CardActions sx={{ justifyContent: 'center', pb: 2 }}>
                    <Button 
                      variant="contained" 
                      startIcon={<BedIcon />}
                      onClick={() => navigate('/admin')}
                      sx={{ fontFamily: 'Kanit' }}
                    >
                      เข้าสู่ระบบจัดการ
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
              
              <Grid item xs={12} md={4}>
                <Card elevation={2}>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <DashboardIcon sx={{ fontSize: 48, color: '#4caf50', mb: 2 }} />
                    <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                      สรุปข้อมูล
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', mb: 2 }}>
                      ดูสถิติและรายงานการใช้งานระบบ
                    </Typography>
                  </CardContent>
                  <CardActions sx={{ justifyContent: 'center', pb: 2 }}>
                    <Button 
                      variant="contained" 
                      startIcon={<DashboardIcon />}
                      onClick={() => navigate('/dashboard')}
                      sx={{ fontFamily: 'Kanit' }}
                    >
                      ดูสรุปข้อมูล
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            </>
          ) : (
            // User Quick Actions
            <>
              <Grid item xs={12} md={4}>
                <Card elevation={2}>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <BedIcon sx={{ fontSize: 48, color: '#1976d2', mb: 2 }} />
                    <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                      จองเตียง
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', mb: 2 }}>
                      จองเตียง ICU สำหรับผู้ป่วย
                    </Typography>
                  </CardContent>
                  <CardActions sx={{ justifyContent: 'center', pb: 2 }}>
                    <Button 
                      variant="contained" 
                      startIcon={<BedIcon />}
                      onClick={() => navigate('/user')}
                      sx={{ fontFamily: 'Kanit' }}
                    >
                      จองเตียง
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
              
              <Grid item xs={12} md={4}>
                <Card elevation={2}>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <DashboardIcon sx={{ fontSize: 48, color: '#4caf50', mb: 2 }} />
                    <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                      สรุปข้อมูล
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', mb: 2 }}>
                      ดูสถานะการจองและประวัติ
                    </Typography>
                  </CardContent>
                  <CardActions sx={{ justifyContent: 'center', pb: 2 }}>
                    <Button 
                      variant="contained" 
                      startIcon={<DashboardIcon />}
                      onClick={() => navigate('/dashboard')}
                      sx={{ fontFamily: 'Kanit' }}
                    >
                      ดูสรุปข้อมูล
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            </>
          )}
          
          <Grid item xs={12} md={4}>
            <Card elevation={2}>
              <CardContent sx={{ textAlign: 'center' }}>
                <PersonIcon sx={{ fontSize: 48, color: '#ff9800', mb: 2 }} />
                <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                  โปรไฟล์
                </Typography>
                <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', mb: 2 }}>
                  จัดการข้อมูลส่วนตัวและเปลี่ยนรหัสผ่าน
                </Typography>
              </CardContent>
              <CardActions sx={{ justifyContent: 'center', pb: 2 }}>
                <Button 
                  variant="outlined" 
                  startIcon={<PersonIcon />}
                  sx={{ fontFamily: 'Kanit' }}
                >
                  จัดการโปรไฟล์
                </Button>
              </CardActions>
            </Card>
          </Grid>
        </Grid>
      </Paper>

      {/* Main Content with Tabs */}
      <Paper elevation={3}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            aria-label="home dashboard tabs"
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
    </Box>
  );
};

export default Home;
