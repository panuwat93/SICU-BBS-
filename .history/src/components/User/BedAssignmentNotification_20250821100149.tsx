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
  Hotel as HotelIcon
} from '@mui/icons-material';
import { Booking } from '../../types';

interface BedAssignmentNotificationProps {
  bedAssignedBookings: Booking[];
  open: boolean;
  onClose: () => void;
  soundEnabled: boolean;
}

const BedAssignmentNotification: React.FC<BedAssignmentNotificationProps> = ({
  bedAssignedBookings,
  open,
  onClose,
  soundEnabled
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Debug logging
  useEffect(() => {
    console.log('=== BED ASSIGNMENT NOTIFICATION DEBUG ===');
    console.log('Props received:');
    console.log('- bedAssignedBookings:', bedAssignedBookings);
    console.log('- bedAssignedBookings.length:', bedAssignedBookings?.length || 0);
    console.log('- open:', open);
    console.log('- soundEnabled:', soundEnabled);
    console.log('Current state:');
    console.log('- isMuted:', isMuted);
    console.log('- audioError:', audioError);
    console.log('- showToast:', showToast);
  }, [bedAssignedBookings, open, soundEnabled, isMuted, audioError, showToast]);

  // แสดง toast เมื่อได้เตียง
  useEffect(() => {
    // ตรวจสอบว่า bedAssignedBookings เป็น array ที่ถูกต้อง
    if (Array.isArray(bedAssignedBookings) && bedAssignedBookings.length > 0 && open) {
      console.log('✅ แสดง toast - bedAssignedBookings valid:', bedAssignedBookings.length, 'รายการ');
      setShowToast(true);
      // ซ่อน toast หลังจาก 5 วินาที
      const timer = setTimeout(() => {
        setShowToast(false);
      }, 5000);
      
      return () => clearTimeout(timer);
    } else {
      console.log('⚠️ ไม่แสดง toast - bedAssignedBookings invalid:', {
        isArray: Array.isArray(bedAssignedBookings),
        length: bedAssignedBookings?.length || 0,
        open: open
      });
    }
  }, [bedAssignedBookings, open]);

  // เล่นเสียงแจ้งเตือนเมื่อได้เตียง
  useEffect(() => {
    // ตรวจสอบว่า bedAssignedBookings เป็น array ที่ถูกต้อง
    if (Array.isArray(bedAssignedBookings) && 
        bedAssignedBookings.length > 0 && 
        !isMuted && 
        soundEnabled && 
        open) {
      console.log('✅ เล่นเสียงแจ้งเตือน - bedAssignedBookings valid:', bedAssignedBookings.length, 'รายการ');
      playNotificationSound();
    } else {
      console.log('⚠️ ไม่เล่นเสียง - bedAssignedBookings invalid:', {
        isArray: Array.isArray(bedAssignedBookings),
        length: bedAssignedBookings?.length || 0,
        isMuted: isMuted,
        soundEnabled: soundEnabled,
        open: open
      });
    }
  }, [bedAssignedBookings, isMuted, soundEnabled, open]);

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
          console.log('✅ เล่นเสียงแจ้งเตือนได้เตียงสำเร็จ');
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
    console.log('🔊 ทดสอบเสียงแจ้งเตือนได้เตียง...');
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
        console.log('✅ ไฟล์เสียงได้เตียงโหลดเสร็จแล้ว');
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

  // ฟังก์ชันเลือกไฟล์เสียงตามเตียง
  const getAudioSource = (bedCard: string) => {
    if (bedCard.includes('SICU1')) {
      return '/ได้เตียงหนึ่ง.mp3';
    } else if (bedCard.includes('SICU2')) {
      return '/ได้เตียงสอง.mp3';
    }
    // fallback ใช้เสียงเตียงหนึ่ง
    return '/ได้เตียงหนึ่ง.mp3';
  };

  // ฟังก์ชันเลือกชื่อเตียงภาษาไทย
  const getBedName = (bedCard: string) => {
    if (bedCard.includes('SICU1')) {
      return 'SICU1';
    } else if (bedCard.includes('SICU2')) {
      return 'SICU2';
    }
    return bedCard;
  };

  return (
    <>
      {/* ไฟล์เสียงแจ้งเตือน - สร้างเสมอเพื่อป้องกันการหายไป */}
      <audio
        ref={audioRef}
        src={bedAssignedBookings.length > 0 ? getAudioSource(bedAssignedBookings[0].bedCard || '') : '/ได้เตียงหนึ่ง.mp3'}
        preload="auto"
        onError={() => setAudioError('ไม่สามารถโหลดไฟล์เสียงได้')}
        onLoadStart={() => setAudioError(null)}
        style={{ display: 'none' }} // ซ่อน audio element แต่ไม่ลบออก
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
          severity="info"
          sx={{ 
            width: '100%',
            fontFamily: 'Kanit',
            fontWeight: 'bold',
            fontSize: '1rem',
            backgroundColor: '#ff9800',
            color: 'white',
            '& .MuiAlert-icon': {
              color: 'white'
            }
          }}
          icon={<HotelIcon />}
        >
          🏥 คุณได้เตียงแล้ว! ({Array.isArray(bedAssignedBookings) ? bedAssignedBookings.length : 0} รายการ)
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
          backgroundColor: '#ff9800', 
          color: 'white',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontFamily: 'Kanit'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <HotelIcon sx={{ animation: 'pulse 2s infinite' }} />
            <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
              🏥 คุณได้เตียงแล้ว! ({Array.isArray(bedAssignedBookings) ? bedAssignedBookings.length : 0} รายการ)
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
            severity="info" 
            sx={{ mb: 3, fontFamily: 'Kanit' }}
            icon={<HotelIcon />}
          >
            <Typography variant="body1" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
              การจองเตียงของคุณได้รับการมอบเตียงแล้วจากแอดมิน จำนวน {Array.isArray(bedAssignedBookings) ? bedAssignedBookings.length : 0} รายการ
            </Typography>
            <Typography variant="body2" sx={{ fontFamily: 'Kanit', mt: 1 }}>
              กรุณาตรวจสอบรายละเอียดเตียงที่ได้รับ และเตรียมตัวตามกำหนดการ
            </Typography>
          </Alert>

          {/* แสดงข้อผิดพลาดเสียง (ถ้ามี) */}
          {audioError && (
            <Alert severity="warning" sx={{ mb: 3, fontFamily: 'Kanit' }}>
              ⚠️ {audioError}
            </Alert>
          )}

          {/* แสดงรายการจองที่ได้เตียงแล้ว */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {Array.isArray(bedAssignedBookings) && bedAssignedBookings.length > 0 ? (
              bedAssignedBookings.map((booking, index) => (
                <Paper key={booking.id} elevation={2} sx={{ p: 2, border: '2px solid #ff9800', backgroundColor: '#fff8e1' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#ff9800' }}>
                      รายการที่ {index + 1}
                    </Typography>
                    <Chip
                      label="ได้เตียงแล้ว"
                      color="warning"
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

                    {/* เตียงที่ได้รับ */}
                    <Box sx={{ gridColumn: '1 / -1' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <BedIcon color="warning" fontSize="small" />
                        <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#ff9800' }}>
                          เตียงที่ได้รับ:
                        </Typography>
                      </Box>
                      <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3, fontWeight: 'bold', color: '#ff9800' }}>
                        {getBedName(booking.bedCard || '')} - {booking.bedType || 'ไม่ระบุ'}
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

                    {/* วันที่มอบเตียง */}
                    <Box sx={{ gridColumn: '1 / -1' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <ScheduleIcon color="action" fontSize="small" />
                        <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                          วันที่มอบเตียง:
                        </Typography>
                      </Box>
                      <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3 }}>
                        {booking.bedAssignedAt ? formatDate(booking.bedAssignedAt) : 'ไม่ระบุ'}
                      </Typography>
                    </Box>

                    {/* สถานะการมอบเตียง */}
                    <Box sx={{ gridColumn: '1 / -1' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <HotelIcon color="warning" fontSize="small" />
                        <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#ff9800' }}>
                          สถานะ: ได้รับเตียงแล้ว
                        </Typography>
                      </Box>
                      <Typography variant="body1" sx={{ fontFamily: 'Kanit', ml: 3, color: '#ff9800', fontWeight: 'bold' }}>
                        🏥 คุณได้รับเตียงแล้วจากแอดมิน - เตรียมตัวตามกำหนดการได้เลย
                      </Typography>
                    </Box>
                  </Box>
                </Paper>
              ))
            ) : (
              <Alert severity="warning" sx={{ fontFamily: 'Kanit' }}>
                ⚠️ ไม่พบรายการจองที่ได้เตียงแล้ว กรุณาตรวจสอบข้อมูล
              </Alert>
            )}
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 3, gap: 2 }}>
          <Button
            onClick={handleClose}
            variant="contained"
            color="warning"
            sx={{ 
              fontFamily: 'Kanit',
              fontWeight: 'bold',
              px: 4,
              py: 1.5,
              backgroundColor: '#ff9800',
              '&:hover': {
                backgroundColor: '#f57c00'
              }
            }}
          >
            รับทราบ ({Array.isArray(bedAssignedBookings) ? bedAssignedBookings.length : 0} รายการ)
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default BedAssignmentNotification;
