import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box, Chip, IconButton, Paper
} from '@mui/material';
import {
  Close as CloseIcon, Bed as BedIcon, Person as PersonIcon, CalendarToday as CalendarIcon,
  VolumeUp as VolumeUpIcon, VolumeOff as VolumeOffIcon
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
      const firstAssignment = bedAssignments[0];
      const bedType = firstAssignment.bedType || 'SICU1';
      
      if (bedType.startsWith('SICU1')) {
        audioRef.current.src = '/ได้เตียงหนึ่ง.mp3';
      } else if (bedType.startsWith('SICU2')) {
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

  const getBedTypeColor = (bedType: string) => {
    if (bedType?.startsWith('SICU1')) {
      return '#1976d2'; // สีน้ำเงิน
    } else if (bedType?.startsWith('SICU2')) {
      return '#9c27b0'; // สีม่วง
    }
    return '#666'; // สีเทา
  };

  return (
    <>
      <audio ref={audioRef} preload="auto" />
      <Dialog 
        open={open} 
        onClose={handleClose} 
        maxWidth="md" 
        fullWidth 
        PaperProps={{ 
          sx: { 
            borderRadius: 3, 
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            border: '2px solid #4caf50'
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
          <Typography variant="body1" sx={{ mb: 3, fontFamily: 'Kanit', color: '#666', textAlign: 'center' }}>
            การจองเตียงของคุณได้รับการมอบหมายจากแอดมินแล้ว จำนวน {bedAssignments.length} รายการ
          </Typography>
          
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {bedAssignments.map((assignment, index) => (
              <Paper key={assignment.id} elevation={2} sx={{ p: 2, border: '2px solid #4caf50', backgroundColor: '#f8fff8' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                  <PersonIcon color="primary" />
                  <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#333' }}>
                    {assignment.patientName}
                  </Typography>
                </Box>
                
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 2 }}>
                  <Box>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      <strong>HN:</strong> {assignment.hn}
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      <strong>การวินิจฉัย:</strong> {assignment.diagnosis}
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      <strong>แพทย์:</strong> {assignment.doctor}
                    </Typography>
                  </Box>
                  
                  <Box>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      <strong>แผนก:</strong> {assignment.ward}
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      <strong>วันที่ต้องการเตียง:</strong> {formatDate(assignment.moveDateTime)}
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      <strong>วันที่จอง:</strong> {formatDate(assignment.createdAt)}
                    </Typography>
                  </Box>
                </Box>
                
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                  <Chip
                    icon={<BedIcon />}
                    label={assignment.bedCard || 'ไม่ระบุ'}
                    size="small"
                    sx={{ 
                      fontFamily: 'Kanit',
                      backgroundColor: getBedTypeColor(assignment.bedType || ''),
                      color: 'white',
                      fontWeight: 'bold'
                    }}
                  />
                  <Chip
                    label="ได้รับเตียงแล้ว"
                    color="warning"
                    size="small"
                    sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
                  />
                </Box>
                
                {assignment.bedAssignedAt && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CalendarIcon fontSize="small" color="action" />
                    <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                      มอบเตียงเมื่อ: {formatDate(assignment.bedAssignedAt)}
                    </Typography>
                  </Box>
                )}
              </Paper>
            ))}
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 3, gap: 2, justifyContent: 'center' }}>
          <Button 
            onClick={handleClose} 
            variant="contained" 
            color="primary"
            sx={{ fontFamily: 'Kanit', fontWeight: 'bold', px: 4, py: 1.5 }}
          >
            เข้าใจแล้ว
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default BedAssignmentNotification;
