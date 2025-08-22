import React, { useState, useContext } from 'react';
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Button, Typography, Chip, Alert, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, FormControl, InputLabel, Select, MenuItem, RadioGroup, FormControlLabel, Radio
} from '@mui/material';
import {
  CheckCircle as CheckIcon, Cancel as CancelIcon, Person as PersonIcon,
  Bed as BedIcon, Schedule as ScheduleIcon, CheckCircle as CheckCircleIcon
} from '@mui/icons-material';
import { useBedContext } from '../../contexts/BedContext';
import { useBookingContext } from '../../contexts/BookingContext';
import { addDischargedPatient, DEPARTMENTS } from '../../firebase/bedService';
import { useAuth } from '../../contexts/AuthContext';
import { DischargedPatient, Booking } from '../../types';

type AssignedBed = Booking;

const AssignedBedsTable: React.FC<{ soundEnabled: boolean }> = ({ soundEnabled }) => {
  const { beds, updateBed } = useBedContext();
  const { bookings, updateBookingStatus } = useBookingContext();
  const { user } = useAuth();
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [selectedBed, setSelectedBed] = useState<AssignedBed | null>(null);
  const [actionType, setActionType] = useState<'discharge' | 'move' | null>(null);
  const [newBed, setNewBed] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');
  
  // State สำหรับ Dialog จำหน่าย
  const [dischargeDialogOpen, setDischargeDialogOpen] = useState(false);
  const [dischargeType, setDischargeType] = useState<'transfer' | 'discharge' | 'dead'>('discharge');
  const [transferDepartment, setTransferDepartment] = useState<string>('');

  // ใช้ข้อมูลจริงจากฐานข้อมูล - เตียงที่ได้มอบแล้ว
  const assignedBeds = bookings.filter(booking => 
    ['bed-assigned', 'patient-in-bed'].includes(booking.status) && booking.bedCard
  );

  // กรองเตียงที่ได้มอบแล้วจาก BedContext
  const filteredAssignedBeds = assignedBeds.filter(assignedBed => {
    // ตรวจสอบว่าผู้ป่วยคนนี้มีในเตียงหรือไม่
    const isInBed = beds.some(bed => 
      bed.patientName === assignedBed.patientName && 
      bed.hn === assignedBed.hn
    );
    return isInBed; // แสดงเฉพาะผู้ป่วยที่มีในเตียง
  });

  const handleDischarge = (bed: AssignedBed) => {
    setSelectedBed(bed);
    setDischargeDialogOpen(true);
  };

  const handleMoveBed = (bed: AssignedBed) => {
    setSelectedBed(bed);
    setActionType('move');
    setActionDialogOpen(true);
  };

  const handleConfirmDischarge = async () => {
    if (!selectedBed) return;

    try {
      // สร้างข้อมูลผู้ป่วยที่จำหน่ายแล้ว
      const dischargedPatientData: Omit<DischargedPatient, 'id' | 'createdAt'> = {
        patientName: selectedBed.patientName,
        hn: selectedBed.hn,
        diagnosis: selectedBed.diagnosis,
        doctor: selectedBed.doctor,
        ward: selectedBed.ward,
        reason: selectedBed.reason,
        bedCard: selectedBed.bedCard || '',
        bedType: selectedBed.bedType || 'SICU1',
        dischargeType: dischargeType,
        transferDepartment: dischargeType === 'transfer' ? transferDepartment : undefined,
        dischargeDate: new Date(),
        dischargedBy: user?.username || 'ไม่ระบุ',
        adminId: user?.uid || 'ไม่ระบุ'
      };

      // เพิ่มข้อมูลผู้ป่วยที่จำหน่ายแล้ว
      await addDischargedPatient(dischargedPatientData);

      // อัปเดตสถานะเตียงให้ว่าง
      const bedToUpdate = beds.find(bed => bed.bedCard === selectedBed.bedCard);
      if (bedToUpdate) {
        await updateBed(bedToUpdate.id, {
          status: 'empty',
          patientName: undefined,
          hn: undefined,
          diagnosis: undefined,
          doctor: undefined,
          ward: undefined,
          reason: undefined,
          bedInTime: undefined,
          patientBedInTime: undefined,
          bookingId: undefined
        });
      }

      // อัปเดตสถานะการจอง
      await updateBookingStatus(selectedBed.id, 'discharged');

      setSuccessMessage(`ได้จำหน่ายผู้ป่วย ${selectedBed.patientName} ออกจากเตียง ${selectedBed.bedCard} แล้ว`);
      setDischargeDialogOpen(false);
      setSelectedBed(null);
      setDischargeType('discharge');
      setTransferDepartment('');

      // Clear success message after 3 seconds
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      console.error('Error discharging patient:', error);
      setSuccessMessage('เกิดข้อผิดพลาดในการจำหน่ายผู้ป่วย กรุณาลองใหม่อีกครั้ง');
    }
  };

  const handleConfirmAction = () => {
    if (!selectedBed) return;

    if (actionType === 'move') {
      console.log('Moving patient from bed:', selectedBed.bedCard, 'to bed:', newBed);
      setSuccessMessage(`ได้ย้ายผู้ป่วย ${selectedBed.patientName} จากเตียง ${selectedBed.bedCard} ไปเตียง ${newBed} แล้ว`);
    }

    setActionDialogOpen(false);
    setSelectedBed(null);
    setActionType(null);
    setNewBed('');

    // Clear success message after 3 seconds
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const getStatusColor = (status: string) => {
    return status === 'patient-in-bed' ? 'success' : 'warning';
  };

  const getStatusText = (status: string) => {
    return status === 'patient-in-bed' ? 'ผู้ป่วยลงเตียงแล้ว' : 'รอผู้ป่วยลงเตียง';
  };

  const formatDate = (date: Date) => {
    return date.toLocaleString('th-TH', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom sx={{ fontFamily: 'Kanit', mb: 3 }}>
        เตียงที่ได้มอบให้ผู้ป่วยแล้ว
      </Typography>

      {successMessage && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {successMessage}
        </Alert>
      )}

      {filteredAssignedBeds.length === 0 ? (
        <Paper elevation={2} sx={{ p: 4, textAlign: 'center' }}>
          <CheckCircleIcon sx={{ fontSize: 60, color: '#4caf50', mb: 2 }} />
          <Typography variant="h6" sx={{ fontFamily: 'Kanit', color: '#666' }}>
            ไม่มีเตียงที่มอบให้ผู้ป่วยในขณะนี้
          </Typography>
        </Paper>
      ) : (
        <Paper sx={{ width: '100%', overflow: 'hidden' }}>
          <TableContainer>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>เตียง</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>ชื่อผู้ป่วย</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>HN</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>การวินิจฉัย</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>แพทย์</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>สถานะ</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>วันที่มอบเตียง</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>วันที่ลงเตียง</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>การดำเนินการ</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredAssignedBeds.map((bed) => (
                  <TableRow key={bed.id} hover>
                    <TableCell>
                      <Chip
                        label={bed.bedCard}
                        color="primary"
                        size="small"
                        icon={<BedIcon />}
                        sx={{ fontFamily: 'Kanit' }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{bed.patientName}</TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{bed.hn}</TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{bed.diagnosis}</TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{bed.doctor}</TableCell>
                    <TableCell>
                      <Chip
                        label={getStatusText(bed.status)}
                        color={getStatusColor(bed.status)}
                        size="small"
                        icon={bed.status === 'patient-in-bed' ? <PersonIcon /> : <ScheduleIcon />}
                        sx={{ fontFamily: 'Kanit' }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>
                      {bed.bedAssignedAt ? formatDate(bed.bedAssignedAt) : '-'}
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>
                      {bed.patientBedInAt ? formatDate(bed.patientBedInAt) : '-'}
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        <Button
                          size="small"
                          variant="outlined"
                          color="primary"
                          startIcon={<BedIcon />}
                          onClick={() => handleMoveBed(bed)}
                          sx={{ fontFamily: 'Kanit', fontSize: '0.75rem' }}
                        >
                          ย้ายเตียง
                        </Button>
                        <Button
                          size="small"
                          variant="contained"
                          color="error"
                          startIcon={<CancelIcon />}
                          onClick={() => handleDischarge(bed)}
                          sx={{ fontFamily: 'Kanit', fontSize: '0.75rem' }}
                        >
                          จำหน่าย
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Action Dialog */}
      <Dialog open={actionDialogOpen} onClose={() => setActionDialogOpen(false)}>
        <DialogTitle sx={{ fontFamily: 'Kanit' }}>
          {actionType === 'discharge' ? 'จำหน่ายผู้ป่วย' : 'ย้ายเตียง'}
        </DialogTitle>
        <DialogContent>
          {actionType === 'move' && (
            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel sx={{ fontFamily: 'Kanit' }}>เลือกเตียงใหม่</InputLabel>
              <Select
                value={newBed}
                onChange={(e) => setNewBed(e.target.value)}
                label="เลือกเตียงใหม่"
              >
                                 <MenuItem value="SICU1-1">SICU1-1</MenuItem>
                 <MenuItem value="SICU1-2">SICU1-2</MenuItem>
                 <MenuItem value="SICU1-3">SICU1-3</MenuItem>
                 <MenuItem value="SICU1-4">SICU1-4</MenuItem>
                 <MenuItem value="SICU1-5">SICU1-5</MenuItem>
                 <MenuItem value="SICU1-6">SICU1-6</MenuItem>
                 <MenuItem value="SICU1-7">SICU1-7</MenuItem>
                 <MenuItem value="SICU1-Y1">SICU1-Y1</MenuItem>
                 <MenuItem value="SICU1-Y2">SICU1-Y2</MenuItem>
                 <MenuItem value="SICU1-Y3">SICU1-Y3</MenuItem>
                 <MenuItem value="SICU1-Y4">SICU1-Y4</MenuItem>
                 <MenuItem value="SICU2-1">SICU2-1</MenuItem>
                 <MenuItem value="SICU2-2">SICU2-2</MenuItem>
                 <MenuItem value="SICU2-3">SICU2-3</MenuItem>
                 <MenuItem value="SICU2-4">SICU2-4</MenuItem>
                 <MenuItem value="SICU2-5">SICU2-5</MenuItem>
                 <MenuItem value="SICU2-6">SICU2-6</MenuItem>
                 <MenuItem value="SICU2-7">SICU2-7</MenuItem>
                 <MenuItem value="SICU2-8">SICU2-8</MenuItem>
              </Select>
            </FormControl>
          )}
          <Typography sx={{ mt: 2, fontFamily: 'Kanit' }}>
            {actionType === 'discharge' 
              ? `คุณต้องการจำหน่ายผู้ป่วย ${selectedBed?.patientName} ออกจากเตียง ${selectedBed?.bedCard} หรือไม่?`
              : `คุณต้องการย้ายผู้ป่วย ${selectedBed?.patientName} จากเตียง ${selectedBed?.bedCard} ไปเตียง ${newBed} หรือไม่?`
            }
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setActionDialogOpen(false)}
            sx={{ fontFamily: 'Kanit' }}
          >
            ยกเลิก
          </Button>
          <Button 
            onClick={handleConfirmAction}
            variant="contained"
            color={actionType === 'discharge' ? 'error' : 'primary'}
            sx={{ fontFamily: 'Kanit' }}
          >
            {actionType === 'discharge' ? 'จำหน่าย' : 'ย้ายเตียง'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Discharge Dialog */}
      <Dialog open={dischargeDialogOpen} onClose={() => setDischargeDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: 'Kanit', fontWeight: 'bold', textAlign: 'center' }}>
          🏥 จำหน่ายผู้ป่วย
        </DialogTitle>
        <DialogContent>
          <Typography variant="h6" sx={{ fontFamily: 'Kanit', mb: 2, textAlign: 'center' }}>
            {selectedBed?.patientName} (เตียง {selectedBed?.bedCard})
          </Typography>
          
          <RadioGroup
            value={dischargeType}
            onChange={(e) => setDischargeType(e.target.value as 'transfer' | 'discharge' | 'dead')}
            sx={{ mt: 2 }}
          >
            <FormControlLabel
              value="discharge"
              control={<Radio />}
              label="จำหน่าย (Discharge)"
              sx={{ fontFamily: 'Kanit', mb: 1 }}
            />
            <FormControlLabel
              value="transfer"
              control={<Radio />}
              label="ย้ายออก (Transfer)"
              sx={{ fontFamily: 'Kanit', mb: 1 }}
            />
            <FormControlLabel
              value="dead"
              control={<Radio />}
              label="เสียชีวิต (Dead)"
              sx={{ fontFamily: 'Kanit', mb: 1 }}
            />
          </RadioGroup>
          
          {dischargeType === 'transfer' && (
            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel sx={{ fontFamily: 'Kanit' }}>หน่วยงานที่ย้าย</InputLabel>
              <Select
                value={transferDepartment}
                onChange={(e) => setTransferDepartment(e.target.value)}
                label="หน่วยงานที่ย้าย"
                sx={{ fontFamily: 'Kanit' }}
              >
                {DEPARTMENTS.map(dep => (
                  <MenuItem key={dep.id} value={dep.name} sx={{ fontFamily: 'Kanit' }}>
                    {dep.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
          
          <Alert severity="info" sx={{ mt: 2, fontFamily: 'Kanit' }}>
            <strong>หมายเหตุ:</strong> การจำหน่ายจะทำให้เตียงกลับเป็นว่าง และผู้ป่วยจะถูกย้ายไปยังรายการผู้ป่วยที่จำหน่ายแล้ว
          </Alert>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button 
            onClick={() => setDischargeDialogOpen(false)}
            sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
          >
            ยกเลิก
          </Button>
          <Button 
            onClick={handleConfirmDischarge}
            variant="contained"
            color="error"
            disabled={dischargeType === 'transfer' && !transferDepartment}
            sx={{ 
              fontFamily: 'Kanit', 
              fontWeight: 'bold',
              px: 3
            }}
          >
            ยืนยันการจำหน่าย
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AssignedBedsTable;
