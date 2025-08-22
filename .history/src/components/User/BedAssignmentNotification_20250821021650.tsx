import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box, Chip, IconButton, Paper
} from '@mui/material';
import {
  Close as CloseIcon, Bed as BedIcon, Person as PersonIcon, CalendarToday as CalendarIcon,
  LocationOn as LocationIcon, VolumeUp as VolumeUpIcon, VolumeOff as VolumeOffIcon
} from '@mui/icons-material';
import { Booking } from '../../types';

interface BedAssignmentNotificationProps {
  bedAssignments: Booking[];
  open: boolean;
  onClose: () => void;
  soundEnabled: boolean;
}

const BedAssignmentNotification: React.FC<BedAssignmentNotificationProps> = ({
  bedAssignments, open, onClose, soundEnabled
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (bedAssignments.length > 0 && !isMuted && soundEnabled && audioRef.current) {
      // เลือกไฟล์เสียงตามประเภทเตียง
      const hasSICU1 = bedAssignments.some(booking => 
        booking.bedCard?.startsWith('SICU1')
      );
      const hasSICU2 = bedAssignments.some(booking => 
        booking.bedCard?.startsWith('SICU2')
      );

      if (hasSICU1 && hasSICU2) {
        // ถ้ามีทั้ง SICU1 และ SICU2 ให้เล่นเสียง SICU1 ก่อน
        audioRef.current.src = '/ได้เตียงหนึ่ง.mp3';
      } else if (hasSICU1) {
        audioRef.current.src = '/ได้เตียงหนึ่ง.mp3';
      } else if (hasSICU2) {
        audioRef.current.src = '/ได้เตียงสอง.mp3';
      }

      audioRef.current.play().catch(error => {
        console.log('ไม่สามารถเล่นเสียงได้:', error);
      });
    }
  }, [bedAssignments, isMuted, soundEnabled]);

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

  const getBedTypeColor = (bedCard: string) => {
    if (bedCard?.startsWith('SICU1')) return '#1976d2'; // สีน้ำเงิน
    if (bedCard?.startsWith('SICU2')) return '#9c27b0'; // สีม่วง
    return '#666'; // สีเทา
  };

  return (
    <>
      <audio ref={audioRef} preload="auto" />
      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 2, boxShadow: '0 8px 32px rgba(0,0,0,0.3)' } }}>
        <DialogTitle sx={{ backgroundColor: '#ff9800', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'Kanit' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <BedIcon />
            <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
              🎉 คุณได้รับเตียงแล้ว! ({bedAssignments.length} รายการ)
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {soundEnabled && (
              <IconButton onClick={() => setIsMuted(!isMuted)} sx={{ color: 'white' }} size="small">
                {isMuted ? <VolumeOffIcon /> : <VolumeUpIcon />}
              </IconButton>
            )}
            <IconButton onClick={handleClose} sx={{ color: 'white' }} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          <Typography variant="body1" sx={{ mb: 3, fontFamily: 'Kanit', color: '#666' }}>
            การจองเตียงของคุณได้รับการมอบหมายจากแอดมินแล้ว จำนวน {bedAssignments.length} รายการ
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {bedAssignments.map((booking, index) => (
              <Paper key={booking.id} elevation={2} sx={{ p: 2, border: '2px solid #ff9800', backgroundColor: '#fff8e1' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                  <PersonIcon color="primary" />
                  <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#333' }}>
                    {booking.patientName}
                  </Typography>
                  <Chip
                    label={booking.hn}
                    size="small"
                    sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
                  />
                </Box>
                
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 2 }}>
                  <Box>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      <strong>การวินิจฉัย:</strong> {booking.diagnosis}
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      <strong>แพทย์:</strong> {booking.doctor}
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      <strong>แผนก:</strong> {booking.ward}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      <strong>วันที่ต้องการเตียง:</strong>
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <CalendarIcon fontSize="small" color="action" />
                      {formatDate(booking.moveDateTime)}
                    </Box>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      <strong>วันที่มอบเตียง:</strong>
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <CalendarIcon fontSize="small" color="action" />
                      {booking.bedAssignedAt ? formatDate(booking.bedAssignedAt) : 'ไม่ระบุ'}
                    </Box>
                  </Box>
                </Box>

                {/* แสดงข้อมูลเตียง */}
                {booking.bedCard && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
                    <BedIcon sx={{ color: getBedTypeColor(booking.bedCard) }} />
                    <Chip
                      label={booking.bedCard}
                      size="medium"
                      sx={{ 
                        fontFamily: 'Kanit',
                        fontWeight: 'bold',
                        backgroundColor: getBedTypeColor(booking.bedCard),
                        color: 'white'
                      }}
                    />
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      {booking.bedCard?.startsWith('SICU1') ? 'หอผู้ป่วยหนักศัลยกรรม 1' : 'หอผู้ป่วยหนักศัลยกรรม 2'}
                    </Typography>
                  </Box>
                )}
              </Paper>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 2 }}>
          <Button onClick={handleClose} variant="outlined" sx={{ fontFamily: 'Kanit' }}>
            ปิด
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default BedAssignmentNotification;
