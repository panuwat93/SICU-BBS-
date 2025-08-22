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
  Info as InfoIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useNotification } from '../../contexts/NotificationContext';
import { Booking } from '../../types';
import { formatDistanceToNow } from 'date-fns';
import { th } from 'date-fns/locale';

interface NotificationPopupProps {
  booking: Booking;
  open: boolean;
  onClose: () => void;
}

const NotificationPopup: React.FC<NotificationPopupProps> = ({ booking, open, onClose }) => {
  const navigate = useNavigate();
  const { dismissBooking } = useNotification();

  const handleClose = () => {
    dismissBooking(booking.id);
    onClose();
  };

  const handleManageNow = () => {
    dismissBooking(booking.id);
    onClose();
    // ไปหน้า QueueTable (รายการจอง)
    navigate('/admin?tab=1');
  };

  const formatTimeAgo = (date: Date) => {
    try {
      return formatDistanceToNow(date, { addSuffix: true, locale: th });
    } catch {
      return 'ไม่นานมานี้';
    }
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
        backgroundColor: '#1976d2', 
        color: 'white',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontFamily: 'Kanit',
        fontWeight: 'bold'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          🆕 การจองใหม่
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
        <Box sx={{ mb: 2 }}>
          <Chip
            label={`จองเมื่อ ${formatTimeAgo(booking.createdAt)}`}
            color="primary"
            variant="outlined"
            sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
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

          {/* การจองเร่งด่วน */}
          {booking.isUrgent && (
            <Grid item xs={12}>
              <Chip
                label="🚨 การจองเร่งด่วน"
                color="error"
                sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
              />
              {booking.urgentReason && (
                <Typography variant="body2" sx={{ fontFamily: 'Kanit', mt: 1, color: 'error.main' }}>
                  เหตุผลเร่งด่วน: {booking.urgentReason}
                </Typography>
              )}
            </Grid>
          )}
        </Grid>
      </DialogContent>

      <DialogActions sx={{ p: 3, gap: 2 }}>
        <Button
          onClick={handleClose}
          variant="outlined"
          sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
        >
          ปิด
        </Button>
        <Button
          onClick={handleManageNow}
          variant="contained"
          color="primary"
          sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
        >
          จัดการทันที
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default NotificationPopup;
