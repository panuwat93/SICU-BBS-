import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Chip,
  IconButton,
  Paper,
  Divider
} from '@mui/material';
import {
  Close as CloseIcon,
  Person as PersonIcon,
  Bed as BedIcon,
  CalendarToday as CalendarIcon,
  LocationOn as LocationOnIcon,
  Schedule as ScheduleIcon,
  VolumeUp as VolumeUpIcon,
  VolumeOff as VolumeOffIcon
} from '@mui/icons-material';
import { Booking } from '../../types';

interface NewBookingNotificationProps {
  newBookings: Booking[];
  open: boolean;
  onClose: () => void;
  onMarkAsRead: (bookingIds: string[]) => void;
  soundEnabled: boolean;
}

const NewBookingNotification: React.FC<NewBookingNotificationProps> = ({
  newBookings,
  open,
  onClose,
  onMarkAsRead,
  soundEnabled
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // เล่นเสียงแจ้งเตือนเมื่อมีการจองใหม่
  useEffect(() => {
    if (newBookings.length > 0 && !isMuted && soundEnabled && audioRef.current) {
      audioRef.current.play().catch(error => {
        console.log('ไม่สามารถเล่นเสียงได้:', error);
      });
    }
  }, [newBookings, isMuted, soundEnabled]);

  const handleClose = () => {
    // มาร์คการจองทั้งหมดเป็น "อ่านแล้ว"
    const bookingIds = newBookings.map(booking => booking.id);
    onMarkAsRead(bookingIds);
    onClose();
  };

  const handleMarkAsRead = () => {
    // มาร์คการจองทั้งหมดเป็น "อ่านแล้ว"
    const bookingIds = newBookings.map(booking => booking.id);
    onMarkAsRead(bookingIds);
    onClose();
  };

  const formatDate = (date: Date | string) => {
    if (typeof date === 'string') {
      return new Date(date).toLocaleString('th-TH', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
    return date.toLocaleString('th-TH', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <>
      {/* ไฟล์เสียงแจ้งเตือน */}
      <audio
        ref={audioRef}
        src="/มีการจองใหม่.mp3"
        preload="auto"
      />
      
      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
          }
        }}
      >
        <DialogTitle sx={{ 
          backgroundColor: '#1976d2', 
          color: 'white',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontFamily: 'Kanit'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ScheduleIcon />
            <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
              🆕 มีการจองใหม่จาก User ({newBookings.length} รายการ)
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {/* ปุ่มปิดเสียง */}
            {soundEnabled && (
              <IconButton
                onClick={() => setIsMuted(!isMuted)}
                sx={{ color: 'white' }}
                size="small"
              >
                {isMuted ? <VolumeOffIcon /> : <VolumeUpIcon />}
              </IconButton>
            )}
            {/* ปุ่มปิด */}
            <IconButton
              onClick={handleClose}
              sx={{ color: 'white' }}
              size="small"
            >
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ p: 3 }}>
          <Typography variant="body1" sx={{ mb: 3, fontFamily: 'Kanit', color: '#666' }}>
            มีการจองเตียงใหม่จาก User จำนวน {newBookings.length} รายการ กรุณาตรวจสอบและดำเนินการ
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {newBookings.map((booking, index) => (
              <Paper key={booking.id} elevation={2} sx={{ p: 2, border: '1px solid #e0e0e0' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#1976d2' }}>
                    รายการที่ {index + 1}
                  </Typography>
                  <Chip
                    label="ใหม่"
                    color="success"
                    size="small"
                    sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
                  />
                </Box>

                <Divider sx={{ mb: 2 }} />

                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                  {/* ข้อมูลผู้ป่วย */}
                  <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <PersonIcon color="primary" fontSize="small" />
                      <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                        ชื่อผู้ป่วย:
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3 }}>
                      {booking.patientName}
                    </Typography>
                  </Box>

                  <Box>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                      HN:
                    </Typography>
                    <Typography variant="body1" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#1976d2' }}>
                      {booking.hn}
                    </Typography>
                  </Box>

                  {/* การวินิจฉัย */}
                  <Box sx={{ gridColumn: '1 / -1' }}>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                      การวินิจฉัย:
                    </Typography>
                    <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 2 }}>
                      {booking.diagnosis}
                    </Typography>
                  </Box>

                  {/* แพทย์ */}
                  <Box>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                      แพทย์:
                    </Typography>
                    <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 2 }}>
                      {booking.doctor}
                    </Typography>
                  </Box>

                  {/* วอร์ด */}
                  <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <LocationOnIcon color="action" fontSize="small" />
                      <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                        วอร์ด:
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3 }}>
                      {booking.ward}
                    </Typography>
                  </Box>

                  {/* วันที่ต้องการเตียง */}
                  <Box sx={{ gridColumn: '1 / -1' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <CalendarIcon color="action" fontSize="small" />
                      <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                        วันที่ต้องการเตียง:
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3 }}>
                      {formatDate(booking.moveDateTime)}
                    </Typography>
                  </Box>

                  {/* เหตุผล */}
                  <Box sx={{ gridColumn: '1 / -1' }}>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                      เหตุผล:
                    </Typography>
                    <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 2 }}>
                      {booking.reason}
                    </Typography>
                  </Box>

                  {/* วันที่จอง */}
                  <Box sx={{ gridColumn: '1 / -1' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <ScheduleIcon color="action" fontSize="small" />
                      <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                        วันที่จอง:
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3 }}>
                      {formatDate(booking.createdAt)}
                    </Typography>
                  </Box>
                </Box>
              </Paper>
            ))}
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 3, gap: 2 }}>
          <Button
            onClick={handleClose}
            variant="outlined"
            sx={{ fontFamily: 'Kanit' }}
          >
            ปิด
          </Button>
          <Button
            onClick={handleMarkAsRead}
            variant="contained"
            color="primary"
            sx={{ fontFamily: 'Kanit' }}
          >
            มาร์คเป็นอ่านแล้ว
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default NewBookingNotification;
