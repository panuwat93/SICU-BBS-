import React, { useState } from 'react';
import {
  Box,
  Tabs,
  Tab,
  Typography,
  Paper,
  Container,
  Button,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Snackbar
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
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error'>('success');
  const { user } = useAuth();

  // Form state
  const [bookingForm, setBookingForm] = useState({
    patientName: '',
    hn: '',
    diagnosis: '',
    doctor: '',
    ward: user?.ward || '',
    urgentReason: '',
    moveDateTime: '',
    notes: ''
  });

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleBookingDialogOpen = () => {
    setBookingDialogOpen(true);
  };

  const handleBookingDialogClose = () => {
    setBookingDialogOpen(false);
    // Reset form
    setBookingForm({
      patientName: '',
      hn: '',
      diagnosis: '',
      doctor: '',
      ward: user?.ward || '',
      urgentReason: '',
      moveDateTime: '',
      notes: ''
    });
  };

  const handleFormChange = (field: string, value: string) => {
    setBookingForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmitBooking = async () => {
    try {
      // Validate required fields
      if (!bookingForm.patientName || !bookingForm.hn || !bookingForm.diagnosis || !bookingForm.doctor) {
        setSnackbarMessage('กรุณากรอกข้อมูลให้ครบถ้วน');
        setSnackbarSeverity('error');
        setSnackbarOpen(true);
        return;
      }

      // Create booking object
      const newBooking = {
        ...bookingForm,
        status: 'pending',
        createdAt: new Date().toISOString(),
        createdBy: user?.username || 'unknown',
        userId: user?.uid || 'unknown'
      };

      // TODO: Call booking service to create booking
      console.log('Creating booking:', newBooking);
      
      // Simulate success
      setSnackbarMessage('จองเตียงสำเร็จ! กรุณารอการอนุมัติจากผู้ดูแลระบบ');
      setSnackbarSeverity('success');
      setSnackbarOpen(true);
      
      handleBookingDialogClose();
    } catch (error) {
      console.error('Error creating booking:', error);
      setSnackbarMessage('เกิดข้อผิดพลาดในการจองเตียง กรุณาลองใหม่อีกครั้ง');
      setSnackbarSeverity('error');
      setSnackbarOpen(true);
    }
  };

  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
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

      {/* Booking Dialog */}
      <Dialog 
        open={bookingDialogOpen} 
        onClose={handleBookingDialogClose}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ fontFamily: 'Kanit', fontWeight: 'bold', textAlign: 'center' }}>
          🏥 จองเตียง ICU
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="ชื่อผู้ป่วย"
                value={bookingForm.patientName}
                onChange={(e) => handleFormChange('patientName', e.target.value)}
                required
                sx={{ fontFamily: 'Kanit' }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="HN"
                value={bookingForm.hn}
                onChange={(e) => handleFormChange('hn', e.target.value)}
                required
                sx={{ fontFamily: 'Kanit' }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="การวินิจฉัย"
                value={bookingForm.diagnosis}
                onChange={(e) => handleFormChange('diagnosis', e.target.value)}
                required
                multiline
                rows={2}
                sx={{ fontFamily: 'Kanit' }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="แพทย์"
                value={bookingForm.doctor}
                onChange={(e) => handleFormChange('doctor', e.target.value)}
                required
                sx={{ fontFamily: 'Kanit' }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>หอผู้ป่วย</InputLabel>
                <Select
                  value={bookingForm.ward}
                  onChange={(e) => handleFormChange('ward', e.target.value)}
                  label="หอผู้ป่วย"
                  sx={{ fontFamily: 'Kanit' }}
                >
                  <MenuItem value="SICU">SICU</MenuItem>
                  <MenuItem value="MICU">MICU</MenuItem>
                  <MenuItem value="CCU">CCU</MenuItem>
                  <MenuItem value="NICU">NICU</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="วันที่ต้องการเตียง"
                type="datetime-local"
                value={bookingForm.moveDateTime}
                onChange={(e) => handleFormChange('moveDateTime', e.target.value)}
                InputLabelProps={{
                  shrink: true,
                }}
                sx={{ fontFamily: 'Kanit' }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="เหตุผลเร่งด่วน (ถ้ามี)"
                value={bookingForm.urgentReason}
                onChange={(e) => handleFormChange('urgentReason', e.target.value)}
                multiline
                rows={3}
                placeholder="ระบุเหตุผลความเร่งด่วนในการใช้เตียง ICU"
                sx={{ fontFamily: 'Kanit' }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="หมายเหตุเพิ่มเติม"
                value={bookingForm.notes}
                onChange={(e) => handleFormChange('notes', e.target.value)}
                multiline
                rows={2}
                sx={{ fontFamily: 'Kanit' }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button 
            onClick={handleBookingDialogClose}
            sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
          >
            ยกเลิก
          </Button>
          <Button 
            onClick={handleSubmitBooking}
            variant="contained"
            sx={{ 
              fontFamily: 'Kanit', 
              fontWeight: 'bold',
              backgroundColor: '#1976d2',
              '&:hover': {
                backgroundColor: '#1565c0'
              }
            }}
          >
            ยืนยันการจอง
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert 
          onClose={handleSnackbarClose} 
          severity={snackbarSeverity}
          sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>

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
