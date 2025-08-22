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
  Divider,
  Alert,
  Snackbar
} from '@mui/material';
import {
  Close as CloseIcon,
  Person as PersonIcon,
  Bed as BedIcon,
  CalendarToday as CalendarIcon,
  LocationOn as LocationOnIcon,
  Schedule as ScheduleIcon,
  VolumeUp as VolumeUpIcon,
  VolumeOff as VolumeOffIcon,
  CheckCircle as CheckIcon
} from '@mui/icons-material';
import { Booking } from '../../types';

interface BookingConfirmationNotificationProps {
  confirmedBookings: Booking[];
  open: boolean;
  onClose: () => void;
  soundEnabled: boolean;
}

const BookingConfirmationNotification: React.FC<BookingConfirmationNotificationProps> = ({
  confirmedBookings,
  open,
  onClose,
  soundEnabled
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // แสดง toast เมื่อมีการยืนยันการจอง
  useEffect(() => {
    if (confirmedBookings.length > 0 && open) {
      setShowToast(true);
      // ซ่อน toast หลังจาก 5 วินาที
      const timer = setTimeout(() => {
        setShowToast(false);
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [confirmedBookings, open]);

  // เล่นเสียงแจ้งเตือนเมื่อมีการยืนยันการจอง
  useEffect(() => {
    if (confirmedBookings.length > 0 && !isMuted && soundEnabled && open) {
      playNotificationSound();
    }
  }, [confirmedBookings, isMuted, soundEnabled, open]);

  // ฟังก์ชันเล่นเสียงแจ้งเตือน
  const playNotificationSound = async () => {
    try {
      if (audioRef.current) {
        // รีเซ็ตเสียงก่อนเล่นใหม่
        audioRef.current.currentTime = 0;
        
        // ลองเล่นเสียง
        const playPromise = audioRef.current.play();
        
        if (playPromise !== undefined) {
          await playPromise;
          console.log('✅ เล่นเสียงแจ้งเตือนการยืนยันสำเร็จ');
          setAudioError(null);
        }
      } else {
        throw new Error('ไม่พบ element audio');
      }
    } catch (error) {
      console.error('❌ ไม่สามารถเล่นเสียงได้:', error);
      
      // แสดงข้อความ error ที่เฉพาะเจาะจง
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          setAudioError('เบราว์เซอร์ไม่อนุญาตให้เล่นเสียง กรุณาคลิกที่หน้าเว็บก่อน');
        } else if (error.name === 'NotSupportedError') {
          setAudioError('เบราว์เซอร์ไม่รองรับการเล่นไฟล์เสียงนี้');
        } else {
          setAudioError(`ไม่สามารถเล่นเสียงแจ้งเตือนได้: ${error.message}`);
        }
      } else {
        setAudioError('ไม่สามารถเล่นเสียงแจ้งเตือนได้ กรุณาตรวจสอบการตั้งค่าเสียง');
      }
    }
  };

  // ทดสอบเสียง
  const testSound = async () => {
    console.log('🔊 ทดสอบเสียงแจ้งเตือนการยืนยัน...');
    try {
      await playNotificationSound();
      console.log('✅ ทดสอบเสียงสำเร็จ');
    } catch (error) {
      console.error('❌ ทดสอบเสียงล้มเหลว:', error);
    }
  };

  // ตรวจสอบการโหลดไฟล์เสียง
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.addEventListener('canplaythrough', () => {
        console.log('✅ ไฟล์เสียงการยืนยันโหลดเสร็จแล้ว');
        setAudioError(null);
      });
      
      audioRef.current.addEventListener('error', (e) => {
        console.error('❌ เกิดข้อผิดพลาดในการโหลดไฟล์เสียง:', e);
        setAudioError('ไม่สามารถโหลดไฟล์เสียงได้ กรุณาตรวจสอบไฟล์เสียง');
      });
    }
  }, []);

  const handleClose = () => {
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
        src="/ยืนยันการจอง.mp3"
        preload="auto"
        onError={() => setAudioError('ไม่สามารถโหลดไฟล์เสียงได้')}
        onLoadStart={() => setAudioError(null)}
      />
      
      {/* Toast แจ้งเตือน */}
      <Snackbar
        open={showToast}
        autoHideDuration={5000}
        onClose={() => setShowToast(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ mt: 8 }}
      >
        <Alert
          onClose={() => setShowToast(false)}
          severity="success"
          sx={{ 
            width: '100%',
            fontFamily: 'Kanit',
            fontWeight: 'bold',
            fontSize: '1rem',
            backgroundColor: '#4caf50',
            color: 'white',
            '& .MuiAlert-icon': {
              color: 'white'
            }
          }}
          icon={<CheckIcon />}
        >
          ✅ การจองของคุณได้รับการยืนยันแล้ว! ({confirmedBookings.length} รายการ)
        </Alert>
      </Snackbar>
      
      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            maxHeight: '90vh'
          }
        }}
      >
        <DialogTitle sx={{ 
          backgroundColor: '#4caf50', 
          color: 'white',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontFamily: 'Kanit'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CheckIcon sx={{ animation: 'pulse 2s infinite' }} />
            <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
              ✅ การจองได้รับการยืนยันแล้ว ({confirmedBookings.length} รายการ)
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {/* ปุ่มทดสอบเสียง */}
            {soundEnabled && (
              <IconButton
                onClick={testSound}
                sx={{ color: 'white' }}
                size="small"
                title="ทดสอบเสียง"
              >
                <VolumeUpIcon />
              </IconButton>
            )}
            {/* ปุ่มปิดเสียง */}
            {soundEnabled && (
              <IconButton
                onClick={() => setIsMuted(!isMuted)}
                sx={{ color: 'white' }}
                size="small"
                title={isMuted ? "เปิดเสียง" : "ปิดเสียง"}
              >
                {isMuted ? <VolumeOffIcon /> : <VolumeUpIcon />}
              </IconButton>
            )}
            {/* ปุ่มปิด */}
            <IconButton
              onClick={handleClose}
              sx={{ color: 'white' }}
              size="small"
              title="ปิดการแจ้งเตือน"
            >
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ p: 3 }}>
          {/* แสดงข้อความแจ้งเตือน */}
          <Alert 
            severity="success" 
            sx={{ mb: 3, fontFamily: 'Kanit' }}
            icon={<CheckIcon />}
          >
            <Typography variant="body1" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
              การจองเตียงของคุณได้รับการยืนยันแล้วจากแอดมิน จำนวน {confirmedBookings.length} รายการ
            </Typography>
            <Typography variant="body2" sx={{ fontFamily: 'Kanit', mt: 1 }}>
              กรุณาตรวจสอบรายละเอียดด้านล่าง และเตรียมตัวตามกำหนดการ
            </Typography>
          </Alert>

          {/* แสดงข้อผิดพลาดเสียง (ถ้ามี) */}
          {audioError && (
            <Alert severity="warning" sx={{ mb: 3, fontFamily: 'Kanit' }}>
              ⚠️ {audioError}
            </Alert>
          )}

          {/* แสดงรายการจองที่ยืนยันแล้ว */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {confirmedBookings.map((booking, index) => (
              <Paper key={booking.id} elevation={2} sx={{ p: 2, border: '2px solid #4caf50', backgroundColor: '#f8fff8' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#4caf50' }}>
                    รายการที่ {index + 1}
                  </Typography>
                  <Chip
                    label="ยืนยันแล้ว"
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

                  {/* สถานะการยืนยัน */}
                  <Box sx={{ gridColumn: '1 / -1' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <CheckIcon color="success" fontSize="small" />
                      <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#4caf50' }}>
                        สถานะ: ยืนยันแล้ว
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3, color: '#4caf50', fontWeight: 'bold' }}>
                      ✅ การจองของคุณได้รับการยืนยันแล้วจากแอดมิน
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
            variant="contained"
            color="success"
            sx={{ 
              fontFamily: 'Kanit',
              fontWeight: 'bold',
              px: 4,
              py: 1.5,
              backgroundColor: '#4caf50',
              '&:hover': {
                backgroundColor: '#45a049'
              }
            }}
          >
            รับทราบ ({confirmedBookings.length} รายการ)
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default BookingConfirmationNotification;
