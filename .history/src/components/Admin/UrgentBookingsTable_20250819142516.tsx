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
  MenuItem,
  Autocomplete
} from '@mui/material';
import {
  CheckCircle as CheckIcon,
  Cancel as CancelIcon,
  Warning as WarningIcon
} from '@mui/icons-material';
import { useBedContext } from '../../contexts/BedContext';
import { useBookingContext } from '../../contexts/BookingContext';
import { createBooking } from '../../firebase/bookingService';

import { Booking } from '../../types';

type UrgentBooking = Booking;

const UrgentBookingsTable: React.FC<{ soundEnabled: boolean }> = ({ soundEnabled }) => {
  const { beds } = useBedContext();
  const { bookings, updateBookingStatus } = useBookingContext();
  const [selectedBooking, setSelectedBooking] = useState<UrgentBooking | null>(null);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<'accept' | 'reject'>('accept');
  const [selectedBed, setSelectedBed] = useState('');
  const [urgentBookingDialogOpen, setUrgentBookingDialogOpen] = useState(false);
  const [urgentBookingForm, setUrgentBookingForm] = useState({
    patientName: '',
    hn: '',
    diagnosis: '',
    otherDiagnosis: '',
    diagnosisDetail: '',
    surgeryType: '',
    doctor: '',
    otherDoctor: '',
    moveDateTime: null as Date | null,
    ward: '',
    reason: '',
    urgentReason: ''
  });
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // ใช้ข้อมูลจริงจากฐานข้อมูล - รายการจองเร่งด่วนคือการจองที่มี urgentReason
  const urgentBookings = bookings.filter(booking => 
    booking.status === 'pending' && 
    (booking as any).urgentReason // แสดงการจองที่มี urgentReason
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



  const handleAction = (booking: UrgentBooking, type: 'accept' | 'reject') => {
    setSelectedBooking(booking);
    setActionType(type);
    setActionDialogOpen(true);
  };

  const handleUrgentBookingSubmit = async () => {
    try {
      // สร้างการจองเร่งด่วนใหม่
      const urgentBookingData = {
        patientName: urgentBookingForm.patientName,
        hn: urgentBookingForm.hn,
        diagnosis: urgentBookingForm.diagnosis === 'อื่นๆ' ? urgentBookingForm.otherDiagnosis : urgentBookingForm.diagnosis,
        doctor: urgentBookingForm.doctor === 'อื่นๆ' ? urgentBookingForm.otherDoctor : urgentBookingForm.doctor,
        moveDateTime: urgentBookingForm.moveDateTime?.toISOString() || new Date().toISOString(),
        ward: urgentBookingForm.ward,
        reason: urgentBookingForm.diagnosis === 'Post-major surgery' ? urgentBookingForm.surgeryType : urgentBookingForm.diagnosis,
        urgentReason: urgentBookingForm.urgentReason,
        userId: 'admin', // แอดมินเป็นคนจอง
        userName: 'แอดมิน',
        bedType: null,
        bedCard: null,
        bedAssignedAt: null,
        patientBedInAt: null,
        adminAcceptedAt: null,
        bedInHistory: []
      };

      // เรียกใช้ฟังก์ชันสร้างการจองเร่งด่วนจริง
      const success = await createBooking(urgentBookingData);
      
      if (success) {
        console.log('สร้างการจองเร่งด่วนสำเร็จ:', urgentBookingData);
        
        // แสดงข้อความสำเร็จ
        setSubmitSuccess(true);
        setSubmitError('');
        
        // รีเซ็ตฟอร์ม
        setUrgentBookingForm({
          patientName: '',
          hn: '',
          diagnosis: '',
          otherDiagnosis: '',
          diagnosisDetail: '',
          surgeryType: '',
          doctor: '',
          otherDoctor: '',
          moveDateTime: null,
          ward: '',
          reason: '',
          urgentReason: ''
        });
        
        // ปิด Dialog หลังจาก 2 วินาที
        setTimeout(() => {
          setUrgentBookingDialogOpen(false);
          setSubmitSuccess(false);
        }, 2000);
        
      } else {
        setSubmitError('ไม่สามารถสร้างการจองเร่งด่วนได้ กรุณาลองใหม่อีกครั้ง');
        setSubmitSuccess(false);
      }
      
    } catch (error) {
      console.error('Error creating urgent booking:', error);
      alert('เกิดข้อผิดพลาดในการสร้างการจองเร่งด่วน');
    }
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
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h5" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
            🚨 รายการจองเร่งด่วน
          </Typography>
          <Button
            variant="contained"
            color="error"
            size="large"
            startIcon={<WarningIcon />}
            sx={{ 
              fontFamily: 'Kanit', 
              fontWeight: 'bold',
              px: 3,
              py: 1.5,
              fontSize: '1.1rem',
              boxShadow: 3,
              '&:hover': {
                boxShadow: 6,
                transform: 'translateY(-2px)'
              }
            }}
            onClick={() => {
              setUrgentBookingDialogOpen(true);
              setSubmitSuccess(false);
              setSubmitError('');
            }}
          >
            จองเตียงเร่งด่วน
          </Button>
        </Box>

        <Alert severity="info" sx={{ mb: 3, fontFamily: 'Kanit' }}>
          ℹ️ <strong>ข้อมูล:</strong> การจองเร่งด่วนจากแอดมินจะแสดงในหน้านี้ การจองทั่วไปจาก User จะแสดงในแท็บ "รายการจอง"
        </Alert>
        <Alert severity="warning" sx={{ mb: 3, fontFamily: 'Kanit' }}>
          ⚠️ <strong>คำเตือน:</strong> การจองเร่งด่วนต้องได้รับการตอบสนองภายใน 15 นาที
        </Alert>

      {filteredUrgentBookings.length === 0 ? (
        <Paper elevation={2} sx={{ p: 4, textAlign: 'center' }}>
          <WarningIcon sx={{ fontSize: 60, color: '#4caf50', mb: 2 }} />
          <Typography variant="h6" sx={{ fontFamily: 'Kanit', color: '#666' }}>
            ไม่มีรายการจองเร่งด่วนในขณะนี้
          </Typography>
          <Typography variant="body1" sx={{ fontFamily: 'Kanit', color: '#888', mt: 1 }}>
            ใช้ปุ่ม "จองเตียงเร่งด่วน" ด้านบนเพื่อสร้างการจองเร่งด่วนใหม่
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

      {/* Urgent Booking Dialog */}
      <Dialog open={urgentBookingDialogOpen} onClose={() => setUrgentBookingDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: 'error.main' }}>
          🚨 จองเตียงเร่งด่วน
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            {submitSuccess && (
              <Alert severity="success" sx={{ mb: 3, fontFamily: 'Kanit' }}>
                ✅ <strong>สำเร็จ:</strong> การจองเตียงเร่งด่วนได้รับการบันทึกแล้ว
              </Alert>
            )}

            {submitError && (
              <Alert severity="error" sx={{ mb: 3, fontFamily: 'Kanit' }}>
                ❌ <strong>ข้อผิดพลาด:</strong> {submitError}
              </Alert>
            )}

            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
              <TextField
                label="ชื่อผู้ป่วย"
                value={urgentBookingForm.patientName}
                onChange={(e) => setUrgentBookingForm({...urgentBookingForm, patientName: e.target.value})}
                fullWidth
                required
                sx={{ fontFamily: 'Kanit' }}
              />
              <TextField
                label="HN"
                value={urgentBookingForm.hn}
                onChange={(e) => setUrgentBookingForm({...urgentBookingForm, hn: e.target.value})}
                fullWidth
                required
                sx={{ fontFamily: 'Kanit' }}
              />
              <FormControl fullWidth>
                <InputLabel sx={{ fontFamily: 'Kanit' }}>สาเหตุการจอง</InputLabel>
                <Select
                  value={urgentBookingForm.diagnosis}
                  onChange={(e) => setUrgentBookingForm({...urgentBookingForm, diagnosis: e.target.value})}
                  label="สาเหตุการจอง"
                  sx={{ fontFamily: 'Kanit' }}
                >
                  <MenuItem value="Traumatic shock" sx={{ fontFamily: 'Kanit' }}>Traumatic shock</MenuItem>
                  <MenuItem value="GI bleeding with shock" sx={{ fontFamily: 'Kanit' }}>GI bleeding with shock</MenuItem>
                  <MenuItem value="urological emergency" sx={{ fontFamily: 'Kanit' }}>urological emergency</MenuItem>
                  <MenuItem value="Neurogenic shock" sx={{ fontFamily: 'Kanit' }}>Neurogenic shock</MenuItem>
                  <MenuItem value="Anaphylactic shock" sx={{ fontFamily: 'Kanit' }}>Anaphylactic shock</MenuItem>
                  <MenuItem value="Ruptured AAA (Abdominal Aortic Aneurysm)" sx={{ fontFamily: 'Kanit' }}>Ruptured AAA (Abdominal Aortic Aneurysm)</MenuItem>
                  <MenuItem value="Postpartum Hemorrhage (PPH) with shock" sx={{ fontFamily: 'Kanit' }}>Postpartum Hemorrhage (PPH) with shock</MenuItem>
                  <MenuItem value="Eclampsia" sx={{ fontFamily: 'Kanit' }}>Eclampsia</MenuItem>
                  <MenuItem value="Septic shock" sx={{ fontFamily: 'Kanit' }}>Septic shock</MenuItem>
                  <MenuItem value="Post-major surgery" sx={{ fontFamily: 'Kanit' }}>Post-major surgery</MenuItem>
                  <MenuItem value="อื่นๆ" sx={{ fontFamily: 'Kanit' }}>อื่นๆ</MenuItem>
                </Select>
              </FormControl>
              {urgentBookingForm.diagnosis === 'อื่นๆ' && (
                <TextField
                  label="ระบุสาเหตุ"
                  value={urgentBookingForm.otherDiagnosis}
                  onChange={(e) => setUrgentBookingForm({...urgentBookingForm, otherDiagnosis: e.target.value})}
                  fullWidth
                  required
                  sx={{ fontFamily: 'Kanit' }}
                />
              )}
              {urgentBookingForm.diagnosis === 'Post-major surgery' && (
                <TextField
                  label="ประเภทการผ่าตัด"
                  value={urgentBookingForm.surgeryType}
                  onChange={(e) => setUrgentBookingForm({...urgentBookingForm, surgeryType: e.target.value})}
                  fullWidth
                  required
                  sx={{ fontFamily: 'Kanit' }}
                />
              )}
              <Autocomplete
                value={urgentBookingForm.doctor}
                onChange={(event, newValue) => {
                  if (newValue === 'อื่นๆ') {
                    setUrgentBookingForm({...urgentBookingForm, doctor: 'อื่นๆ', otherDoctor: ''});
                  } else {
                    setUrgentBookingForm({...urgentBookingForm, doctor: newValue || '', otherDoctor: ''});
                  }
                }}
                options={[
                  'นพ.ชวลิต รุ่งนฤทัย',
                  'นพ.รณชัย บุพพันเหรัญ',
                  'นพ.กำพล เติมอัครถาวร',
                  'นพ.สันติ เลิศวรรณวิทย์',
                  'นพ.นิธิ ชาญปรีชากุล',
                  'นพ.ทฤทธิ์ โล่เพชรัตน์',
                  'นพ.ธีรภัทร์ พุ่มพวง',
                  'นพ.กัมปนาท หัสจินดา',
                  'นพ.วราห์ เชี่ยวชาญเวชกุล',
                  'นพ.ชัยวัฒน์ พิสุทธิ์ไพศาล',
                  'นพ.นภันต์ บัวรับพร',
                  'นพ.วศิน สกลวิภาส',
                  'นพ.ปริญญา วิจิตรวรวงศ์',
                  'นพ.ชินวัฒน์ ธรรมพาเลิศ',
                  'นพ.สิทธิชัย วชิรธาราภาดร',
                  'นพ.วีรศักดิ์ เดชานุวงษ์',
                  'นพ.วีรวัฒน์ ฉัตรสุภางค์',
                  'นพ.อธิคม เบญจเวชไพศาล',
                  'อื่นๆ'
                ]}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="แพทย์ผู้รักษา"
                    required
                    sx={{ fontFamily: 'Kanit' }}
                  />
                )}
                sx={{ fontFamily: 'Kanit' }}
              />
              {urgentBookingForm.doctor === 'อื่นๆ' && (
                <TextField
                  label="ระบุแพทย์"
                  value={urgentBookingForm.otherDoctor}
                  onChange={(e) => setUrgentBookingForm({...urgentBookingForm, otherDoctor: e.target.value})}
                  fullWidth
                  required
                  sx={{ fontFamily: 'Kanit' }}
                />
              )}
              <TextField
                label="แผนกที่ทำการจอง"
                value={urgentBookingForm.ward}
                onChange={(e) => setUrgentBookingForm({...urgentBookingForm, ward: e.target.value})}
                fullWidth
                required
                placeholder="เช่น หอผู้ป่วยทดสอบ, หอผู้ป่วยใน, หอผู้ป่วยนอก"
                sx={{ fontFamily: 'Kanit' }}
              />
              <TextField
                label="เหตุผลเร่งด่วน"
                value={urgentBookingForm.urgentReason}
                onChange={(e) => setUrgentBookingForm({...urgentBookingForm, urgentReason: e.target.value})}
                fullWidth
                required
                multiline
                rows={3}
                placeholder="ระบุเหตุผลที่ต้องจองเตียงเร่งด่วน เช่น อาการหนัก, ต้องผ่าตัดทันที, ภาวะวิกฤต"
                sx={{ fontFamily: 'Kanit' }}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUrgentBookingDialogOpen(false)} sx={{ fontFamily: 'Kanit' }}>
            ยกเลิก
          </Button>
          <Button 
            onClick={handleUrgentBookingSubmit} 
            variant="contained" 
            color="error"
            sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
          >
            สร้างการจองเร่งด่วน
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default UrgentBookingsTable;
