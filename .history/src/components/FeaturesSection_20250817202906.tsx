import React from 'react';
import { Box, Typography, Grid, Card, CardContent, useTheme } from '@mui/material';
import {
  LocalHospital as HospitalIcon,
  BarChart as BarChartIcon,
  AdminPanelSettings as AdminIcon,
  Lock as LockIcon,
} from '@mui/icons-material';

interface FeatureItemProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const FeatureItem: React.FC<FeatureItemProps> = ({ icon, title, description }) => {
  const theme = useTheme();
  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
        textAlign: 'center',
        borderRadius: theme.shape.borderRadius,
        boxShadow: theme.shadows[3],
        transition: 'transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out',
        '&:hover': {
          transform: 'translateY(-5px)',
          boxShadow: theme.shadows[6],
        },
        backgroundColor: theme.palette.background.paper,
        border: `1px solid ${theme.palette.divider}`,
      }}
    >
      <Box sx={{ fontSize: 60, color: theme.palette.primary.main, mb: 2 }}>
        {icon}
      </Box>
      <Typography 
        variant="h6" 
        component="div" 
        sx={{ 
          fontFamily: 'Kanit', 
          mb: 1, 
          color: theme.palette.text.primary,
          fontWeight: 600
        }}
      >
        {title}
      </Typography>
      <Typography 
        variant="body2" 
        sx={{ 
          fontFamily: 'Kanit', 
          color: theme.palette.text.secondary,
          lineHeight: 1.6
        }}
      >
        {description}
      </Typography>
    </Card>
  );
};

const FeaturesSection: React.FC = () => {
  const theme = useTheme();

  const features = [
    {
      icon: <HospitalIcon color="error" sx={{ fontSize: 'inherit' }} />,
      title: 'จองเตียง ICU แบบ Real-time',
      description: 'ระบบจองเตียงผู้ป่วยหนักแบบทันที ช่วยให้การจัดการเตียงมีประสิทธิภาพสูงสุด',
    },
    {
      icon: <BarChartIcon color="info" sx={{ fontSize: 'inherit' }} />,
      title: 'แสดงสถานะเตียงแบบ Live',
      description: 'ดูสถานะเตียงว่าง/ไม่ว่างได้แบบเรียลไทม์ อัปเดตข้อมูลตลอดเวลา',
    },
    {
      icon: <AdminIcon color="success" sx={{ fontSize: 'inherit' }} />,
      title: 'จัดการเตียงสำหรับ Admin',
      description: 'ผู้ดูแลระบบสามารถจัดการข้อมูลเตียงและผู้ป่วยได้อย่างง่ายดายและรวดเร็ว',
    },
    {
      icon: <LockIcon color="warning" sx={{ fontSize: 'inherit' }} />,
      title: 'ระบบความปลอดภัยแบบ Role-based',
      description: 'กำหนดสิทธิ์การเข้าถึงตามบทบาท (User/Admin) เพื่อความปลอดภัยของข้อมูลผู้ป่วย',
    },
  ];

  return (
    <Box
      sx={{
        py: 6,
        px: 2,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: theme.shape.borderRadius * 2,
        textAlign: 'center',
        color: 'white',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255,255,255,0.2)',
      }}
    >
      <Typography
        variant="h4"
        component="h2"
        sx={{
          fontFamily: 'Kanit',
          fontWeight: 'bold',
          mb: 5,
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
        }}
      >
        <Box component="span" sx={{ mr: 1, color: 'gold', fontSize: '0.8em' }}>✨</Box>
        ฟีเจอร์หลัก
        <Box component="span" sx={{ ml: 1, color: 'orange', fontSize: '0.8em' }}>✨</Box>
      </Typography>

      <Grid container spacing={4} justifyContent="center">
        {features.map((feature, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <FeatureItem
              icon={feature.icon}
              title={feature.title}
              description={feature.description}
            />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default FeaturesSection;
