import React, { useState, useContext } from 'react';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Typography,
  Chip,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material';
import {
  CheckCircle as CheckIcon,
  Cancel as CancelIcon,
  Warning as WarningIcon
} from '@mui/icons-material';
import { useBedContext } from '../../contexts/BedContext';
import { useBookingContext } from '../../contexts/BookingContext';

interface UrgentBooking {
  id: string;
  patientName: string;
  hn: string;
  diagnosis: string;
  doctor: string;
  ward: string;
  reason: string;
  createdAt: Date;
  userName: string;
  status: 'pending' | 'confirmed' | 'bed-assigned' | 'patient-in-bed' | 'canceled-by-user' | 'canceled-by-admin' | 'rejected';
}

const UrgentBookingsTable: React.FC<{ soundEnabled: boolean }> = ({ soundEnabled }) => {
  const { beds } = useBedContext();
  const { bookings, updateBookingStatus } = useBookingContext();
  const [selectedBooking, setSelectedBooking] = useState<UrgentBooking | null>(null);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<'accept' | 'reject'>('accept');
  const [selectedBed, setSelectedBed] = useState('');

  // ใช้ข้อมูลจริงจากฐานข้อมูล
  const urgentBookings = bookings.filter(booking => 
    booking.status === 'pending' && 
    ['Traumatic shock', 'GI bleeding with shock', 'urological emergency', 'Neurogenic shock', 'Anaphylactic shock', 'Ruptured AAA (Abdominal Aortic Aneurysm)', 'Postpartum Hemorrhage (PPH) with shock', 'Eclampsia', 'Septic shock'].includes(booking.diagnosis)
  );

  // กรองผู้ป่วยที่ได้เตียงแล้วออกจากรายการจองเร่งด่วน
  const filteredUrgentBookings = urgentBookings.filter(booking => {
    // ตรวจสอบว่าผู้ป่วยคนนี้มีในเตียงหรือไม่
    const isInBed = beds.some(bed => 
      bed.patientName === booking.patientName && 
      bed.hn === booking.hn
    );
    return !isInBed; // แสดงเฉพาะผู้ป่วยที่ไม่ได้เตียง
  });

  const availableBeds = [
    'SICU1-2', 'SICU1-4', 'SICU1-5', 'SICU1-6', 'SICU1-7', 'SICU1-Y1', 'SICU1-Y2', 'SICU1-Y3', 'SICU1-Y4',
    'SICU2-2', 'SICU2-3', 'SICU2-4', 'SICU2-5', 'SICU2-6', 'SICU2-7', 'SICU2-8'
  ];

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'high': return '#f44336';
      case 'medium': return '#ff9800';
      case 'low': return '#4caf50';
      default: return '#9e9e9e';
    }
  };

  const getUrgencyText = (urgency: string) => {
    switch (urgency) {
      case 'high': return 'สูงมาก';
      case 'medium': return 'ปานกลาง';
      case 'low': return 'ต่ำ';
      default: return 'ไม่ทราบ';
    }
  };

  const handleAction = (booking: UrgentBooking, type: 'accept' | 'reject') => {
    setSelectedBooking(booking);
    setActionType(type);
    setActionDialogOpen(true);
  };

  const confirmAction = async () => {
    if (selectedBooking) {
      try {
        if (actionType === 'accept') {
          // ยอมรับจองเร่งด่วนและเปลี่ยนสถานะเป็น confirmed
          const success = await updateBookingStatus(selectedBooking.id, 'confirmed', {
            bedType: selectedBed.startsWith('SICU1') ? 'SICU1' : 'SICU2',
            bedCard: selectedBed
          });
          
          if (success) {
            console.log(`ยอมรับจองเร่งด่วน ${selectedBooking.id} และเพิ่มเข้าเตียง ${selectedBed}`);
            if (soundEnabled) {
              // TODO: เล่นเสียงแจ้งเตือน
              console.log('🔊 เล่นเสียงแจ้งเตือน');
            }
          }
        } else {
          // ปฏิเสธจองเร่งด่วน
          const success = await updateBookingStatus(selectedBooking.id, 'rejected');
          if (success) {
            console.log(`ปฏิเสธจองเร่งด่วน ${selectedBooking.id}`);
          }
        }
      } catch (error) {
        console.error('Error updating booking status:', error);
      }
      
      setActionDialogOpen(false);
      setSelectedBooking(null);
      setSelectedBed('');
    }
  };

  const playNotificationSound = () => {
    if (soundEnabled) {
      // TODO: เล่นเสียงแจ้งเตือน
      console.log('🔊 เล่นเสียงแจ้งเตือน');
    }
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 3, fontFamily: 'Kanit', fontWeight: 'bold' }}>
        🚨 จองเร่งด่วน
      </Typography>

      <Alert severity="warning" sx={{ mb: 3, fontFamily: 'Kanit' }}>
        ⚠️ <strong>คำเตือน:</strong> จองเร่งด่วนต้องได้รับการตอบสนองภายใน 15 นาที
      </Alert>

      {filteredUrgentBookings.length === 0 ? (
        <Paper elevation={2} sx={{ p: 4, textAlign: 'center' }}>
          <WarningIcon sx={{ fontSize: 60, color: '#4caf50', mb: 2 }} />
          <Typography variant="h6" sx={{ fontFamily: 'Kanit', color: '#666' }}>
            ไม่มีจองเร่งด่วนในขณะนี้
          </Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} elevation={2}>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>ผู้ป่วย</TableCell>
                <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>HN</TableCell>
                <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>การวินิจฉัย</TableCell>
                <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>แพทย์</TableCell>
                <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>วอร์ด</TableCell>
                <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>เหตุผล</TableCell>
                <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>สถานะ</TableCell>
                <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>ผู้จอง</TableCell>
                <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>เวลา</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredUrgentBookings.map((booking) => (
                <TableRow key={booking.id} hover>
                  <TableCell sx={{ fontFamily: 'Kanit' }}>
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                      {booking.patientName}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit' }}>{booking.hn}</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit' }}>{booking.diagnosis}</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit' }}>{booking.doctor}</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit' }}>{booking.ward}</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit' }}>{booking.reason}</TableCell>
                  <TableCell>
                    <Chip
                      label={booking.status === 'pending' ? 'รอการอนุมัติ' : 'อนุมัติแล้ว'}
                      size="small"
                      sx={{
                        backgroundColor: booking.status === 'pending' ? '#ff9800' : '#4caf50',
                        color: 'white',
                        fontFamily: 'Kanit',
                        fontWeight: 'bold'
                      }}
                    />
                  </TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit' }}>{booking.userName}</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit' }}>
                    {new Date(booking.createdAt).toLocaleString('th-TH')}
                  </TableCell>

                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Action Dialog */}
      <Dialog open={actionDialogOpen} onClose={() => setActionDialogOpen(false)}>
        <DialogTitle sx={{ fontFamily: 'Kanit' }}>
          {actionType === 'accept' ? 'ยอมรับจองเร่งด่วน' : 'ปฏิเสธจองเร่งด่วน'}
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2, fontFamily: 'Kanit' }}>
            {actionType === 'accept' 
              ? `ยอมรับจองเร่งด่วนสำหรับ ${selectedBooking?.patientName}`
              : `ปฏิเสธจองเร่งด่วนสำหรับ ${selectedBooking?.patientName}`
            }
          </Typography>
          
          {actionType === 'accept' && (
            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel sx={{ fontFamily: 'Kanit' }}>เลือกเตียง</InputLabel>
              <Select
                value={selectedBed}
                label="เลือกเตียง"
                onChange={(e) => setSelectedBed(e.target.value)}
                sx={{ fontFamily: 'Kanit' }}
              >
                {availableBeds.map((bed) => (
                  <MenuItem key={bed} value={bed} sx={{ fontFamily: 'Kanit' }}>
                    {bed}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setActionDialogOpen(false)} sx={{ fontFamily: 'Kanit' }}>
            ยกเลิก
          </Button>
          <Button 
            onClick={confirmAction} 
            variant="contained" 
            color={actionType === 'accept' ? 'success' : 'error'}
            sx={{ fontFamily: 'Kanit' }}
          >
            {actionType === 'accept' ? 'ยอมรับ' : 'ปฏิเสธ'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default UrgentBookingsTable;
