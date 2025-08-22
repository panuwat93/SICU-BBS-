import React, { useState, useEffect, useContext } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert
} from '@mui/material';
import {
  Bed as BedIcon,
  Person as PersonIcon,
  DriveFileMove as MoveIcon,
  Cancel as CancelIcon
} from '@mui/icons-material';
import { useBedContext, Bed } from '../../contexts/BedContext';
import { useBookingContext } from '../../contexts/BookingContext';
import { updateBookingStatus, updateUrgentBookingStatus } from '../../firebase/bookingService';
import { Booking } from '../../types';



const BedManagement: React.FC = () => {
  const { beds, updateBed } = useBedContext();
  const { allBookings } = useBookingContext();
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [assignBedDialogOpen, setAssignBedDialogOpen] = useState(false);
  const [bedInTimeDialogOpen, setBedInTimeDialogOpen] = useState(false);
  const [selectedBed, setSelectedBed] = useState<Bed | null>(null);
  const [moveToBed, setMoveToBed] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<string>('');
  const [selectedBedInTime, setSelectedBedInTime] = useState<string>('');

  // ใช้ข้อมูลจริงจากฐานข้อมูล - ผู้ป่วยที่รอคิว
  const queuePatients: Array<{
    urgency: 'high' | 'medium' | 'low';
    queuePosition: number;
  } & Booking> = allBookings.filter(booking => 
    booking.status === 'pending' && !booking.bedCard
  ).map((booking, index) => ({
    ...booking,
    urgency: (booking as any).urgentReason ? 'high' : 'medium',
    queuePosition: index + 1
  }));





  const getBedColor = (status: string) => {
    switch (status) {
      case 'empty': return '#4caf50';
      case 'occupied': return '#f44336';
      case 'reserved': return '#ff9800';
      default: return '#9e9e9e';
    }
  };

  const getBedStatusText = (status: string) => {
    switch (status) {
      case 'empty': return 'ว่าง';
      case 'occupied': return 'มีผู้ป่วย';
      case 'reserved': return 'จองแล้ว';
      default: return 'ไม่ทราบสถานะ';
    }
  };

  // สีสำหรับประเภทเตียง
  const getBedTypeColor = (bedType: 'SICU1' | 'SICU2') => {
    switch (bedType) {
      case 'SICU1': return '#1976d2'; // สีน้ำเงิน
      case 'SICU2': return '#7b1fa2'; // สีม่วง
      default: return '#9e9e9e'; // สีเทา
    }
  };

  const handleMovePatient = () => {
    if (selectedBed && moveToBed) {
      // TODO: อัปเดตข้อมูลใน Firebase
      console.log(`ย้ายผู้ป่วยจากเตียง ${selectedBed.bedCard} ไปเตียง ${moveToBed}`);
      setMoveDialogOpen(false);
      setSelectedBed(null);
      setMoveToBed('');
    }
  };

  const handleCancelBed = (bed: Bed) => {
    // TODO: ยกเลิกเตียงใน Firebase
    console.log(`ยกเลิกเตียง ${bed.bedCard}`);
  };

  const handleEmptyBedClick = (bed: Bed) => {
    setSelectedBed(bed);
    setAssignBedDialogOpen(true);
  };

  const handleAssignPatient = async () => {
    if (selectedBed && selectedPatient) {
      const patient = queuePatients.find(p => p.id === selectedPatient);
      if (patient) {
        try {
          // ตรวจสอบว่าเป็นการจองเร่งด่วนหรือไม่
          const isUrgent = (patient as any).urgentReason;
          
          // อัปเดตสถานะการจองใน Firebase
          const success = isUrgent ? 
            await updateUrgentBookingStatus(patient.id, 'bed-assigned', {
              bedType: selectedBed.bedType,
              bedCard: selectedBed.bedCard,
              bedAssignedAt: new Date()
            }) :
            await updateBookingStatus(patient.id, 'bed-assigned', {
              bedType: selectedBed.bedType,
              bedCard: selectedBed.bedCard,
              bedAssignedAt: new Date()
            });
          
          if (success) {
            // อัปเดตข้อมูลเตียงผ่าน BedContext
            updateBed(selectedBed.id, {
              status: 'reserved',
              patientName: patient.patientName,
              hn: patient.hn,
              diagnosis: patient.diagnosis,
              doctor: patient.doctor,
              ward: patient.ward,
              reason: patient.reason,
              bedInTime: new Date().toLocaleString('th-TH')
            });
            
            console.log(`มอบเตียง ${selectedBed.bedCard} ให้กับ ${patient.patientName}`);
            
            // ปิด dialog และ reset state
            setAssignBedDialogOpen(false);
            setSelectedBed(null);
            setSelectedPatient('');
            
            // แสดงข้อความสำเร็จ
            alert(`มอบเตียง ${selectedBed.bedCard} ให้กับ ${patient.patientName} เรียบร้อยแล้ว`);
          } else {
            alert('เกิดข้อผิดพลาดในการมอบเตียง กรุณาลองใหม่อีกครั้ง');
          }
        } catch (error) {
          console.error('Error assigning bed:', error);
          alert('เกิดข้อผิดพลาดในการมอบเตียง กรุณาลองใหม่อีกครั้ง');
        }
      }
    }
  };

  const handlePatientBedIn = (bed: Bed) => {
    if (bed.status === 'reserved') {
      setSelectedBed(bed);
      setSelectedBedInTime(new Date().toISOString().slice(0, 16)); // ตั้งค่าเริ่มต้นเป็นเวลาปัจจุบัน
      setBedInTimeDialogOpen(true);
    }
  };

  const confirmBedInTime = async () => {
    if (selectedBed && selectedBedInTime) {
      try {
        // อัปเดตสถานะเตียงผ่าน BedContext
        updateBed(selectedBed.id, {
          status: 'occupied',
          patientBedInTime: new Date(selectedBedInTime).toLocaleString('th-TH')
        });
        
                 // อัปเดตสถานะการจองใน Firebase เป็น 'patient-in-bed'
         // ต้องหาการจองที่ตรงกับเตียงนี้
         const booking = allBookings.find(b => 
           b.bedCard === selectedBed.bedCard && 
           b.patientName === selectedBed.patientName
         );
        
        if (booking) {
          const isUrgent = (booking as any).urgentReason;
          const success = isUrgent ? 
            await updateUrgentBookingStatus(booking.id, 'patient-in-bed', {
              patientBedInAt: new Date(selectedBedInTime)
            }) :
            await updateBookingStatus(booking.id, 'patient-in-bed', {
              patientBedInAt: new Date(selectedBedInTime)
            });
          
          if (success) {
            console.log(`ผู้ป่วย ${selectedBed.patientName} ลงเตียง ${selectedBed.bedCard} เรียบร้อยแล้ว`);
          }
        }
        
        // ปิด dialog และ reset state
        setBedInTimeDialogOpen(false);
        setSelectedBed(null);
        setSelectedBedInTime('');
        
        // แสดงข้อความสำเร็จ
        alert(`ผู้ป่วย ${selectedBed.patientName} ลงเตียง ${selectedBed.bedCard} เรียบร้อยแล้ว เวลา ${new Date(selectedBedInTime).toLocaleString('th-TH')}`);
      } catch (error) {
        console.error('Error updating bed-in time:', error);
        alert('เกิดข้อผิดพลาดในการประทับเวลา กรุณาลองใหม่อีกครั้ง');
      }
    }
  };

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

  // เรียงลำดับผู้ป่วยตามความเร่งด่วนและคิว และกรองผู้ป่วยที่ได้เตียงแล้ว
  const getSortedQueuePatients = () => {
    // กรองเฉพาะผู้ป่วยที่ยังไม่ได้เตียง (ไม่แสดงใน beds)
    const availablePatients = queuePatients.filter(patient => {
      // ตรวจสอบว่าผู้ป่วยคนนี้มีในเตียงหรือไม่
      const isInBed = beds.some(bed => 
        bed.patientName === patient.patientName && 
        bed.hn === patient.hn
      );
      return !isInBed; // แสดงเฉพาะผู้ป่วยที่ไม่ได้เตียง
    });

    return availablePatients.sort((a, b) => {
      // เรียงตามความเร่งด่วนก่อน (การจองเร่งด่วนอยู่แรก)
      const aIsUrgent = (a as any).urgentReason;
      const bIsUrgent = (b as any).urgentReason;
      
      if (aIsUrgent && !bIsUrgent) return -1; // a เป็นเร่งด่วน, b ไม่ใช่ -> a อยู่แรก
      if (!aIsUrgent && bIsUrgent) return 1;  // a ไม่ใช่เร่งด่วน, b เป็น -> b อยู่แรก
      
      // ถ้าความเร่งด่วนเท่ากัน ให้เรียงตามเวลาจอง (จองก่อนอยู่บน)
      return a.createdAt.getTime() - b.createdAt.getTime();
    });
  };

  const renderBedCard = (bed: Bed) => {
    return (
      <Card
        elevation={3}
        sx={{
          height: 280, // กำหนดความสูงคงที่
          cursor: 'pointer',
          transition: 'all 0.3s',
          border: `3px solid ${getBedColor(bed.status)}`,
          '&:hover': {
            transform: 'translateY(-4px)',
            boxShadow: 6
          }
        }}
      >
        <CardContent sx={{ p: 2, textAlign: 'center' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography 
              variant="h6" 
              sx={{ 
                fontFamily: 'Kanit', 
                fontWeight: 'bold',
                color: getBedTypeColor(bed.bedType)
              }}
            >
              {bed.bedCard}
            </Typography>
            <Chip
              label={getBedStatusText(bed.status)}
              size="small"
              sx={{
                backgroundColor: getBedColor(bed.status),
                color: 'white',
                fontFamily: 'Kanit',
                fontWeight: 'bold'
              }}
            />
          </Box>

                     {bed.status === 'empty' ? (
             <Box 
               sx={{ 
                 py: 4, 
                 cursor: 'pointer',
                 '&:hover': {
                   backgroundColor: 'rgba(76, 175, 80, 0.1)',
                   borderRadius: 1
                 }
               }}
               onClick={() => handleEmptyBedClick(bed)}
             >
               <BedIcon sx={{ fontSize: 60, color: '#ccc' }} />
               <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#999', mt: 1 }}>
                 เตียงว่าง
               </Typography>
               <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: '#4caf50', display: 'block', mt: 1 }}>
                 คลิกเพื่อเลือกผู้ป่วย
               </Typography>
             </Box>
                       ) : (
             <Box>
               {/* ปุ่มประทับเวลาลงเตียง - อยู่ด้านบนสุดสำหรับเตียงที่จองแล้ว */}
               {bed.status === 'reserved' && (
                 <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                   <Button
                     size="small"
                     variant="outlined"
                     color="success"
                     startIcon={<PersonIcon />}
                     onClick={() => handlePatientBedIn(bed)}
                     sx={{ 
                       fontFamily: 'Kanit', 
                       fontSize: '0.7rem',
                       borderColor: '#4caf50',
                       color: '#4caf50',
                       '&:hover': {
                         borderColor: '#45a049',
                         backgroundColor: 'rgba(76, 175, 80, 0.1)'
                       }
                     }}
                   >
                     ประทับเวลาลงเตียง
                   </Button>
                 </Box>
               )}

               <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 2, textAlign: 'center' }}>
                 {bed.patientName}
               </Typography>
               <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                 HN: {bed.hn}
               </Typography>
               <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: '#666', display: 'block' }}>
                 {bed.diagnosis}
               </Typography>
               <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: '#666', display: 'block' }}>
                 {bed.doctor}
               </Typography>
               <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: '#666', display: 'block' }}>
                 มอบเตียง: {bed.bedInTime}
               </Typography>
               {bed.patientBedInTime && (
                 <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: '#666', display: 'block' }}>
                   ลงเตียง: {bed.patientBedInTime}
                 </Typography>
               )}

               <Box sx={{ mt: 2, display: 'flex', gap: 1, justifyContent: 'center' }}>
                 {bed.status === 'reserved' ? (
                   <>
                     {/* แถวล่าง: ปุ่มย้ายเตียงและยกเลิก (อยู่ในแถวเดียวกัน) */}
                     <Button
                       size="small"
                       variant="outlined"
                       startIcon={<MoveIcon />}
                       onClick={() => {
                         setSelectedBed(bed);
                         setMoveDialogOpen(true);
                       }}
                       sx={{ fontFamily: 'Kanit', fontSize: '0.7rem' }}
                     >
                       ย้ายเตียง
                     </Button>
                     <Button
                       size="small"
                       variant="outlined"
                       color="error"
                       startIcon={<CancelIcon />}
                       onClick={() => handleCancelBed(bed)}
                       sx={{ fontFamily: 'Kanit', fontSize: '0.7rem' }}
                     >
                       ยกเลิก
                     </Button>
                   </>
                 ) : (
                   <>
                     <Button
                       size="small"
                       variant="outlined"
                       startIcon={<MoveIcon />}
                       onClick={() => {
                         setSelectedBed(bed);
                         setMoveDialogOpen(true);
                       }}
                       sx={{ fontFamily: 'Kanit', fontSize: '0.7rem' }}
                     >
                       ย้ายเตียง
                     </Button>
                     <Button
                       size="small"
                       variant="outlined"
                       color="error"
                       startIcon={<CancelIcon />}
                       onClick={() => handleCancelBed(bed)}
                       sx={{ fontFamily: 'Kanit', fontSize: '0.7rem' }}
                     >
                       จำหน่าย
                     </Button>
                   </>
                 )}
               </Box>
             </Box>
           )}
        </CardContent>
      </Card>
    );
  };

  const renderBedGrid = (bedType: 'SICU1' | 'SICU2', cols: number) => {
    const typeBeds = beds.filter(bed => bed.bedType === bedType);
    
    // สร้างรายการเตียงตามประเภท
    const getBedCards = (type: 'SICU1' | 'SICU2') => {
      if (type === 'SICU1') {
        // SICU1: เตียง 1-7 และ Y1-Y4
        return [
          'SICU1-1', 'SICU1-2', 'SICU1-3', 'SICU1-4', 'SICU1-5', 'SICU1-6', 'SICU1-7',
          'SICU1-Y1', 'SICU1-Y2', 'SICU1-Y3', 'SICU1-Y4'
        ];
      } else {
        // SICU2: เตียง 1-8
        return Array.from({ length: 8 }, (_, i) => `SICU2-${i + 1}`);
      }
    };
    
    const bedCards = getBedCards(bedType);
    
    return (
      <Box sx={{ mb: 4 }}>
        <Typography 
          variant="h5" 
          sx={{ 
            mb: 2, 
            fontFamily: 'Kanit', 
            fontWeight: 'bold',
            color: getBedTypeColor(bedType)
          }}
        >
          {bedType} - {bedType === 'SICU1' ? '11' : '8'} เตียง
        </Typography>
        
        <Grid container spacing={2}>
          {bedCards.map((bedCard, index) => {
            const bed = typeBeds.find(b => b.bedCard === bedCard);
            
            if (!bed) {
              return (
                <Grid item xs={12 / cols} key={`empty-${index}`}>
                  <Card
                    elevation={1}
                    sx={{
                      p: 2,
                      height: 280, // กำหนดความสูงเท่ากับเตียงอื่นๆ
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: '#f5f5f5',
                      border: '2px dashed #ccc',
                    }}
                  >
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#999' }}>
                      {bedCard}
                    </Typography>
                  </Card>
                </Grid>
              );
            }
            
            return (
              <Grid item xs={12 / cols} key={bed.id}>
                {renderBedCard(bed)}
              </Grid>
            );
          })}
        </Grid>
      </Box>
    );
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 3, fontFamily: 'Kanit', fontWeight: 'bold' }}>
        🏥 จัดการเตียงไอซียู
      </Typography>

      <Alert severity="info" sx={{ mb: 3, fontFamily: 'Kanit' }}>
        💡 <strong>คำแนะนำ:</strong> คลิกที่เตียงเพื่อดูรายละเอียด และใช้ปุ่มต่างๆ เพื่อจัดการเตียง
      </Alert>

      {/* Bed Grids */}
      {renderBedGrid('SICU1', 6)}
      {renderBedGrid('SICU2', 4)}

      {/* ตารางแสดงข้อมูลผู้ป่วยที่รอเตียง */}
      <Box sx={{ mt: 4 }}>
        <Typography variant="h5" sx={{ mb: 3, fontFamily: 'Kanit', fontWeight: 'bold' }}>
          📋 รายการผู้ป่วยที่รอเตียง ({getSortedQueuePatients().length} คน)
        </Typography>
        
        <Box sx={{ overflowX: 'auto' }}>
          <Box
            component="table"
            sx={{
              width: '100%',
              borderCollapse: 'collapse',
              border: '1px solid #e0e0e0',
              borderRadius: 1,
              overflow: 'hidden'
            }}
          >
            {/* Table Header */}
            <Box component="thead">
              <Box component="tr" sx={{ backgroundColor: '#f5f5f5' }}>
                <Box
                  component="th"
                  sx={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    borderBottom: '1px solid #e0e0e0',
                    fontFamily: 'Kanit',
                    fontWeight: 'bold',
                    fontSize: '0.875rem',
                    color: '#333'
                  }}
                >
                  ชื่อผู้ป่วย
                </Box>
                <Box
                  component="th"
                  sx={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    borderBottom: '1px solid #e0e0e0',
                    fontFamily: 'Kanit',
                    fontWeight: 'bold',
                    fontSize: '0.875rem',
                    color: '#333'
                  }}
                >
                  HN
                </Box>
                <Box
                  component="th"
                  sx={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    borderBottom: '1px solid #e0e0e0',
                    fontFamily: 'Kanit',
                    fontWeight: 'bold',
                    fontSize: '0.875rem',
                    color: '#333'
                  }}
                >
                  การวินิจฉัย
                </Box>
                <Box
                  component="th"
                  sx={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    borderBottom: '1px solid #e0e0e0',
                    fontFamily: 'Kanit',
                    fontWeight: 'bold',
                    fontSize: '0.875rem',
                    color: '#333'
                  }}
                >
                  แพทย์
                </Box>
                <Box
                  component="th"
                  sx={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    borderBottom: '1px solid #e0e0e0',
                    fontFamily: 'Kanit',
                    fontWeight: 'bold',
                    fontSize: '0.875rem',
                    color: '#333'
                  }}
                >
                  หอผู้ป่วย
                </Box>
                <Box
                  component="th"
                  sx={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    borderBottom: '1px solid #e0e0e0',
                    fontFamily: 'Kanit',
                    fontWeight: 'bold',
                    fontSize: '0.875rem',
                    color: '#333'
                  }}
                >
                  เหตุผล
                </Box>
                <Box
                  component="th"
                  sx={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    borderBottom: '1px solid #e0e0e0',
                    fontFamily: 'Kanit',
                    fontWeight: 'bold',
                    fontSize: '0.875rem',
                    color: '#333'
                  }}
                >
                  สถานะ
                </Box>
              </Box>
            </Box>
            
            {/* Table Body */}
            <Box component="tbody">
              {getSortedQueuePatients().map((patient, index) => (
                <Box
                  component="tr"
                  key={patient.id}
                  sx={{
                    backgroundColor: (patient as any).urgentReason ? '#ffebee' : 'inherit',
                    '&:hover': {
                      backgroundColor: (patient as any).urgentReason ? '#ffcdd2' : '#f8f9fa'
                    },
                    borderBottom: '1px solid #e0e0e0'
                  }}
                >
                  <Box
                    component="td"
                    sx={{
                      padding: '12px 16px',
                      borderBottom: '1px solid #e0e0e0',
                      fontFamily: 'Kanit',
                      fontSize: '0.875rem'
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {(patient as any).urgentReason && (
                        <Chip
                          label="เร่งด่วน"
                          size="small"
                          color="error"
                          sx={{
                            fontFamily: 'Kanit',
                            fontWeight: 'bold',
                            fontSize: '0.7rem'
                          }}
                        />
                      )}
                      {patient.patientName}
                    </Box>
                  </Box>
                  <Box
                    component="td"
                    sx={{
                      padding: '12px 16px',
                      borderBottom: '1px solid #e0e0e0',
                      fontFamily: 'Kanit',
                      fontSize: '0.875rem'
                    }}
                  >
                    {patient.hn}
                  </Box>
                  <Box
                    component="td"
                    sx={{
                      padding: '12px 16px',
                      borderBottom: '1px solid #e0e0e0',
                      fontFamily: 'Kanit',
                      fontSize: '0.875rem'
                    }}
                  >
                    {patient.diagnosis}
                  </Box>
                  <Box
                    component="td"
                    sx={{
                      padding: '12px 16px',
                      borderBottom: '1px solid #e0e0e0',
                      fontFamily: 'Kanit',
                      fontSize: '0.875rem'
                    }}
                  >
                    {patient.doctor}
                  </Box>
                  <Box
                    component="td"
                    sx={{
                      padding: '12px 16px',
                      borderBottom: '1px solid #e0e0e0',
                      fontFamily: 'Kanit',
                      fontSize: '0.875rem'
                    }}
                  >
                    {patient.ward}
                  </Box>
                  <Box
                    component="td"
                    sx={{
                      padding: '12px 16px',
                      borderBottom: '1px solid #e0e0e0',
                      fontFamily: 'Kanit',
                      fontSize: '0.875rem'
                    }}
                  >
                    {patient.diagnosis === 'Post-major surgery' ? 
                      patient.reason : 
                      patient.diagnosis === 'อื่นๆ' ? 
                        patient.reason : 
                        ''}
                  </Box>
                  <Box
                    component="td"
                    sx={{
                      padding: '12px 16px',
                      borderBottom: '1px solid #e0e0e0',
                      fontFamily: 'Kanit',
                      fontSize: '0.875rem'
                    }}
                  >
                    <Chip
                      label={getUrgencyText(patient.urgency)}
                      size="small"
                      sx={{
                        backgroundColor: getUrgencyColor(patient.urgency),
                        color: 'white',
                        fontFamily: 'Kanit',
                        fontWeight: 'bold'
                      }}
                    />
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      </Box>

             {/* Move Patient Dialog */}
       <Dialog open={moveDialogOpen} onClose={() => setMoveDialogOpen(false)}>
         <DialogTitle sx={{ fontFamily: 'Kanit' }}>
           ย้ายผู้ป่วย
         </DialogTitle>
         <DialogContent>
           <Typography sx={{ mb: 2, fontFamily: 'Kanit' }}>
             ย้ายผู้ป่วยจากเตียง {selectedBed?.bedCard} ไปเตียง:
           </Typography>
           <FormControl fullWidth>
             <InputLabel sx={{ fontFamily: 'Kanit' }}>เลือกเตียงปลายทาง</InputLabel>
             <Select
               value={moveToBed}
               label="เลือกเตียงปลายทาง"
               onChange={(e) => setMoveToBed(e.target.value)}
               sx={{ fontFamily: 'Kanit' }}
             >
                            {beds
               .filter(bed => bed.status === 'empty')
               .map(bed => (
                 <MenuItem key={bed.id} value={bed.bedCard} sx={{ fontFamily: 'Kanit' }}>
                   {bed.bedCard}
                 </MenuItem>
               ))}
             </Select>
           </FormControl>
         </DialogContent>
         <DialogActions>
           <Button 
             onClick={() => setMoveDialogOpen(false)} 
             variant="outlined"
             sx={{ 
               fontFamily: 'Kanit',
               borderColor: '#9e9e9e',
               color: '#9e9e9e',
               '&:hover': {
                 borderColor: '#757575',
                 backgroundColor: 'rgba(158, 158, 158, 0.1)'
               }
             }}
           >
             ยกเลิก
           </Button>
           <Button 
             onClick={handleMovePatient} 
             variant="outlined" 
             color="primary"
             sx={{ 
               fontFamily: 'Kanit',
               borderColor: '#1976d2',
               color: '#1976d2',
               '&:hover': {
                 borderColor: '#1565c0',
                 backgroundColor: 'rgba(25, 118, 210, 0.1)'
               }
             }}
           >
             ย้ายผู้ป่วย
           </Button>
         </DialogActions>
       </Dialog>

       {/* Assign Patient Dialog */}
       <Dialog 
         open={assignBedDialogOpen} 
         onClose={() => setAssignBedDialogOpen(false)}
         maxWidth="md"
         fullWidth
       >
         <DialogTitle sx={{ fontFamily: 'Kanit' }}>
           มอบเตียง {selectedBed?.bedCard} ให้กับผู้ป่วย
         </DialogTitle>
         <DialogContent>
           <Typography sx={{ mb: 2, fontFamily: 'Kanit' }}>
             เลือกผู้ป่วยจากคิวที่รอเตียง: ({getSortedQueuePatients().length} คน)
           </Typography>
           
           <FormControl fullWidth sx={{ mb: 2 }}>
             <InputLabel sx={{ fontFamily: 'Kanit' }}>เลือกผู้ป่วย</InputLabel>
             <Select
               value={selectedPatient}
               label="เลือกผู้ป่วย"
               onChange={(e) => setSelectedPatient(e.target.value)}
               sx={{ fontFamily: 'Kanit' }}
             >
               {getSortedQueuePatients().map((patient) => (
                 <MenuItem 
                   key={patient.id} 
                   value={patient.id} 
                   sx={{ 
                     fontFamily: 'Kanit',
                     backgroundColor: (patient as any).urgentReason ? '#ffebee' : 'inherit',
                     '&:hover': {
                       backgroundColor: (patient as any).urgentReason ? '#ffcdd2' : undefined
                     }
                   }}
                 >
                   <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
                     {/* แสดง "เร่งด่วน" เฉพาะเคสที่ด่วน */}
                     {(patient as any).urgentReason && (
                       <Chip
                         label="เร่งด่วน"
                         size="small"
                         color="error"
                         sx={{
                           fontFamily: 'Kanit',
                           fontWeight: 'bold',
                           minWidth: 60
                         }}
                       />
                     )}
                     {/* ข้อมูลผู้ป่วย */}
                     <Box sx={{ flexGrow: 1 }}>
                       <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                         {patient.patientName}
                       </Typography>
                       <Typography variant="caption" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                         HN: {patient.hn} | {patient.diagnosis} | {patient.doctor}
                       </Typography>
                     </Box>
                   </Box>
                 </MenuItem>
               ))}
             </Select>
           </FormControl>

           {selectedPatient && (
             <Box sx={{ p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
               <Typography variant="subtitle2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                 รายละเอียดผู้ป่วยที่เลือก:
               </Typography>
               {(() => {
                 const patient = queuePatients.find(p => p.id === selectedPatient);
                 if (!patient) return null;
                 return (
                   <Box>
                     {/* แสดง "เร่งด่วน" เฉพาะเคสที่ด่วน */}
                     {(patient as any).urgentReason && (
                       <Box sx={{ mb: 2 }}>
                         <Chip
                           label="เร่งด่วน"
                           size="small"
                           color="error"
                           sx={{
                             fontFamily: 'Kanit',
                             fontWeight: 'bold'
                           }}
                         />
                       </Box>
                     )}
                     <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                       <strong>ชื่อ:</strong> {patient.patientName}
                     </Typography>
                     <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                       <strong>HN:</strong> {patient.hn}
                     </Typography>
                     <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                       <strong>การวินิจฉัย:</strong> {patient.diagnosis}
                     </Typography>
                     <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                       <strong>แพทย์:</strong> {patient.doctor}
                     </Typography>
                     <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                       <strong>วอร์ด:</strong> {patient.ward}
                     </Typography>
                     <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                       <strong>เหตุผล:</strong> {patient.reason}
                     </Typography>
                   </Box>
                 );
               })()}
             </Box>
           )}
         </DialogContent>
                  <DialogActions>
           <Button 
             onClick={() => setAssignBedDialogOpen(false)}
             variant="outlined"
             sx={{ 
               fontFamily: 'Kanit',
               borderColor: '#9e9e9e',
               color: '#9e9e9e',
               '&:hover': {
                 borderColor: '#757575',
                 backgroundColor: 'rgba(158, 158, 158, 0.1)'
               }
             }}
           >
             ยกเลิก
           </Button>
           <Button 
             onClick={handleAssignPatient} 
             variant="outlined" 
             color="success"
             disabled={!selectedPatient}
             sx={{ 
               fontFamily: 'Kanit',
               borderColor: '#4caf50',
               color: '#4caf50',
               '&:hover': {
                 borderColor: '#45a049',
                 backgroundColor: 'rgba(76, 175, 80, 0.1)'
               }
             }}
           >
             มอบเตียง
           </Button>
         </DialogActions>
       </Dialog>

       {/* Bed In Time Dialog */}
       <Dialog 
         open={bedInTimeDialogOpen} 
         onClose={() => setBedInTimeDialogOpen(false)}
         maxWidth="sm"
         fullWidth
       >
         <DialogTitle sx={{ fontFamily: 'Kanit' }}>
           ประทับเวลาลงเตียง {selectedBed?.bedCard}
         </DialogTitle>
         <DialogContent>
           <Typography sx={{ mb: 3, fontFamily: 'Kanit', fontSize: '1.1rem' }}>
             เลือกเวลาที่ผู้ป่วยลงเตียงจริง:
           </Typography>
           
           <FormControl fullWidth sx={{ mb: 3 }}>
             <Typography variant="body2" sx={{ fontFamily: 'Kanit', mb: 1, fontWeight: 'bold' }}>
               วันที่และเวลา:
             </Typography>
             <input
               type="datetime-local"
               value={selectedBedInTime}
               onChange={(e) => setSelectedBedInTime(e.target.value)}
               style={{
                 padding: '16px',
                 border: '2px solid #1976d2',
                 borderRadius: '8px',
                 fontSize: '16px',
                 fontFamily: 'Kanit',
                 width: '100%',
                 backgroundColor: '#f8f9fa',
                 cursor: 'pointer'
               }}
             />
           </FormControl>

           {selectedBed && (
             <Box sx={{ p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
               <Typography variant="subtitle2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                 รายละเอียดผู้ป่วย:
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>ชื่อ:</strong> {selectedBed.patientName}
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>HN:</strong> {selectedBed.hn}
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>การวินิจฉัย:</strong> {selectedBed.diagnosis}
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>แพทย์:</strong> {selectedBed.doctor}
               </Typography>
             </Box>
           )}
         </DialogContent>
         <DialogActions>
           <Button 
             onClick={() => setBedInTimeDialogOpen(false)} 
             variant="outlined"
             sx={{ 
               fontFamily: 'Kanit',
               borderColor: '#9e9e9e',
               color: '#9e9e9e',
               '&:hover': {
                 borderColor: '#757575',
                 backgroundColor: 'rgba(158, 158, 158, 0.1)'
               }
             }}
           >
             ยกเลิก
           </Button>
           <Button 
             onClick={confirmBedInTime} 
             variant="outlined" 
             color="success"
             disabled={!selectedBedInTime}
             sx={{ 
               fontFamily: 'Kanit',
               borderColor: '#4caf50',
               color: '#4caf50',
               '&:hover': {
                 borderColor: '#45a049',
                 backgroundColor: 'rgba(76, 175, 80, 0.1)'
               }
             }}
           >
             ประทับเวลา
           </Button>
         </DialogActions>
       </Dialog>
     </Box>
   );
 };

export default BedManagement;
