import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Chip,
  Grid,
  IconButton,
  Divider
} from '@mui/material';
import {
  Close as CloseIcon,
  Person as PersonIcon,
  LocalHospital as HospitalIcon,
  Schedule as ScheduleIcon,
  LocationOn as LocationIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon
} from '@mui/icons-material';
import { useNotification } from '../../contexts/NotificationContext';
import { Booking } from '../../types';

interface ConfirmationPopupProps {
  booking: Booking;
  open: boolean;
  onClose: () => void;
}

const ConfirmationPopup: React.FC<ConfirmationPopupProps> = ({ booking, open, onClose }) => {
  const { dismissConfirmation } = useNotification();

  const handleClose = () => {
    dismissConfirmation(booking.id);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)'
        }
      }}
    >
      <DialogTitle sx={{ 
        backgroundColor: '#4caf50', 
        color: 'white',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontFamily: 'Kanit',
        fontWeight: 'bold'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CheckCircleIcon />
          ✅ การจองได้รับการยืนยันแล้ว
        </Box>
        <IconButton
          onClick={handleClose}
          sx={{ color: 'white' }}
          size="small"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        <Box sx={{ mb: 2, textAlign: 'center' }}>
          <Chip
            label="🎉 การจองของคุณได้รับการยืนยันแล้ว!"
            color="success"
            variant="outlined"
            sx={{ fontFamily: 'Kanit', fontWeight: 'bold', fontSize: '1rem' }}
          />
        </Box>

        <Grid container spacing={2}>
          {/* ข้อมูลผู้ป่วย */}
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <PersonIcon color="primary" />
              <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                {booking.patientName}
              </Typography>
              <Chip
                label={`HN: ${booking.hn}`}
                size="small"
                color="secondary"
                sx={{ fontFamily: 'Kanit' }}
              />
            </Box>
          </Grid>

          <Grid item xs={12}>
            <Divider sx={{ my: 1 }} />
          </Grid>

          {/* การวินิจฉัย */}
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <HospitalIcon color="error" fontSize="small" />
              <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                การวินิจฉัย:
              </Typography>
            </Box>
            <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3 }}>
              {booking.diagnosis}
            </Typography>
          </Grid>

          {/* แพทย์ */}
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <PersonIcon color="info" fontSize="small" />
              <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                แพทย์:
              </Typography>
            </Box>
            <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3 }}>
              {booking.doctor}
            </Typography>
          </Grid>

          {/* หน่วยงาน */}
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <LocationIcon color="success" fontSize="small" />
              <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                หน่วยงาน:
              </Typography>
            </Box>
            <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3 }}>
              {booking.ward}
            </Typography>
          </Grid>

          {/* เวลาที่จะย้าย */}
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <ScheduleIcon color="warning" fontSize="small" />
              <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                เวลาย้าย:
              </Typography>
            </Box>
            <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3 }}>
              {new Date(booking.moveDateTime).toLocaleString('th-TH')}
            </Typography>
          </Grid>

          {/* เหตุผล */}
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <InfoIcon color="primary" fontSize="small" />
              <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                เหตุผล:
              </Typography>
            </Box>
            <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3 }}>
              {booking.reason}
            </Typography>
          </Grid>

          {/* สถานะการยืนยัน */}
          <Grid item xs={12}>
            <Box sx={{ textAlign: 'center', mt: 2 }}>
              <Chip
                label="✅ ยืนยันแล้ว"
                color="success"
                sx={{ 
                  fontFamily: 'Kanit', 
                  fontWeight: 'bold',
                  fontSize: '1.1rem',
                  py: 1
                }}
              />
            </Box>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ p: 3, justifyContent: 'center' }}>
        <Button
          onClick={handleClose}
          variant="contained"
          color="success"
          sx={{ fontFamily: 'Kanit', fontWeight: 'bold', px: 4 }}
        >
          เข้าใจแล้ว
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmationPopup;
