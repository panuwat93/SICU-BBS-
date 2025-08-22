import React, { useState, useEffect, useContext, useMemo } from 'react';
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
  Alert,
  RadioGroup,
  FormControlLabel,
  Radio,
  InputAdornment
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
import { addDischargedPatient, DEPARTMENTS } from '../../firebase/bedService';
import { createNotificationForBooking } from '../../firebase/notificationService';
import { useAuth } from '../../contexts/AuthContext';
import { DischargedPatient, Booking } from '../../types';
import { db } from '../../firebase/config';
import { collection, addDoc, serverTimestamp, deleteDoc } from 'firebase/firestore';


const BedManagement: React.FC = () => {
  const { beds, updateBed } = useBedContext();
  const { allBookings } = useBookingContext();
  const { user } = useAuth();
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [assignBedDialogOpen, setAssignBedDialogOpen] = useState(false);
  const [bedInTimeDialogOpen, setBedInTimeDialogOpen] = useState(false);
  const [selectedBed, setSelectedBed] = useState<Bed | null>(null);
  const [moveToBed, setMoveToBed] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<string>('');
  const [selectedBedInTime, setSelectedBedInTime] = useState<string>('');
  
  // State สำหรับ Dialog จำหน่าย
  const [dischargeDialogOpen, setDischargeDialogOpen] = useState(false);
  const [dischargeType, setDischargeType] = useState<'transfer' | 'discharge' | 'dead'>('discharge');
  const [transferDepartment, setTransferDepartment] = useState<string>('');
  const [bedToDischarge, setBedToDischarge] = useState<Bed | null>(null);
  const [dischargePatient, setDischargePatient] = useState<DischargedPatient | null>(null);

  // State สำหรับ Dialog ยกเลิกการจองเตียง
  const [cancelBedDialogOpen, setCancelBedDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [bedToCancel, setBedToCancel] = useState<Bed | null>(null);

  // ใช้ข้อมูลจริงจากฐานข้อมูล - ผู้ป่วยที่รอคิว
  // ใช้วิธีเดียวกับ QueueTable.tsx เพื่อให้ข้อมูลตรงกัน
  const queuePatients = useMemo(() => {
    // กรองการจองที่มีสถานะ pending และ confirmed (ยังไม่ได้เตียง)
    const filteredBookings = allBookings.filter(booking => 
      ['pending', 'confirmed'].includes(booking.status) &&
      booking.status !== 'canceled-by-admin' &&
      booking.status !== 'canceled-by-user'
    );

    // เรียงลำดับ: การจองเร่งด่วนอยู่แรก, การจองทั่วไปตามเวลาจอง
    const sortedQueueItems = filteredBookings.sort((a, b) => {
      const aIsUrgent = (a as any).isUrgent || (a as any).urgentReason;
      const bIsUrgent = (b as any).isUrgent || (b as any).urgentReason;
      
      if (aIsUrgent && !bIsUrgent) return -1;
      if (!aIsUrgent && bIsUrgent) return 1;
      
      return a.createdAt.getTime() - b.createdAt.getTime();
    });

    // กรองผู้ป่วยที่ได้เตียงแล้วออกจากรายการคิว
    const filteredQueueItems = sortedQueueItems.filter(queueItem => {
      // ตรวจสอบว่าผู้ป่วยคนนี้มีในเตียงหรือไม่
      const isInBed = beds.some(bed => 
        bed.status !== 'empty' && // เตียงไม่ว่าง
        (
          bed.bookingId === queueItem.id || // ใช้ bookingId เป็นหลัก
          (bed.patientName === queueItem.patientName && bed.hn === queueItem.hn) // fallback ใช้ชื่อและ HN
        )
      );
      return !isInBed; // แสดงเฉพาะผู้ป่วยที่ไม่ได้เตียง
    });

    return filteredQueueItems.map((booking, index) => ({
      ...booking,
      urgency: (booking as any).urgentReason ? 'high' : 'medium',
      queuePosition: index + 1
    }));
  }, [allBookings, beds]); // ขึ้นอยู่กับ allBookings และ beds เท่านั้น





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
    setBedToCancel(bed);
    setCancelReason('');
    setCancelBedDialogOpen(true);
  };

  const handleConfirmCancelBed = async () => {
    if (!bedToCancel || !cancelReason) return;

    try {
      console.log('Starting cancel bed process for bed:', bedToCancel.bedCard);
      
      // หาการจองที่เกี่ยวข้องกับเตียงนี้
      const relatedBooking = allBookings.find(booking => 
        booking.bedCard === bedToCancel.bedCard && 
        booking.patientName === bedToCancel.patientName &&
        booking.hn === bedToCancel.hn
      );

      if (relatedBooking) {
        console.log('Found related booking:', relatedBooking.id);
        
        // อัปเดตสถานะการจองเป็นยกเลิก
        const isUrgent = (relatedBooking as any).urgentReason;
        const success = isUrgent ? 
          await updateUrgentBookingStatus(relatedBooking.id, 'canceled-by-admin', {
            cancelReason: cancelReason
          }) :
          await updateBookingStatus(relatedBooking.id, 'canceled-by-admin', {
            cancelReason: cancelReason
          });

        if (!success) {
          throw new Error('ไม่สามารถอัปเดตสถานะการจองได้');
        }
      }

      // อัปเดตเตียงให้กลับเป็นว่าง
      const updateResult = await updateBed(bedToCancel.id, {
        status: 'empty',
        patientName: null,
        hn: null,
        diagnosis: null,
        doctor: null,
        ward: null,
        reason: null,
        bedInTime: null,
        patientBedInTime: null,
        bookingId: null
      });

      if (!updateResult) {
        throw new Error('การอัปเดตเตียงล้มเหลว');
      }

      console.log('Bed updated successfully to empty');

      // ปิด dialog และ reset state
      setCancelBedDialogOpen(false);
      setBedToCancel(null);
      setCancelReason('');

      alert(`ได้ยกเลิกการจองเตียง ${bedToCancel.bedCard} แล้ว`);
    } catch (error) {
      console.error('Error in handleConfirmCancelBed:', error);
      let errorMessage = 'เกิดข้อผิดพลาดในการยกเลิกการจองเตียง';
      if (error instanceof Error) {
        if (error.message.includes('permission-denied')) {
          errorMessage = 'ไม่มีสิทธิ์ในการยกเลิกการจองเตียง กรุณาตรวจสอบสิทธิ์การเข้าถึง';
        } else if (error.message.includes('unavailable')) {
          errorMessage = 'ไม่สามารถเชื่อมต่อกับฐานข้อมูลได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต';
        } else {
          errorMessage = `เกิดข้อผิดพลาด: ${error.message}`;
        }
      }
      alert(`${errorMessage}\nกรุณาลองใหม่อีกครั้ง`);
    }
  };

  const handleEmptyBedClick = (bed: Bed) => {
    setSelectedBed(bed);
    setAssignBedDialogOpen(true);
    
    // Debug log เพื่อตรวจสอบข้อมูล
    console.log('=== BED MANAGEMENT DEBUG ===');
    console.log('allBookings:', allBookings.length);
    console.log('allBookings statuses:', allBookings.map(b => ({ id: b.id, status: b.status, patientName: b.patientName })));
    console.log('queuePatients:', queuePatients.length);
    console.log('beds:', beds.length);
    
    // แสดงข้อมูลเพิ่มเติม
    console.log('queuePatients details:', queuePatients.map(p => ({
      id: p.id,
      name: p.patientName,
      hn: p.hn,
      diagnosis: p.diagnosis,
      urgency: p.urgency,
      status: p.status
    })));
    
    // แสดงข้อมูลเตียงที่มีผู้ป่วย
    console.log('Beds with patients:', beds.filter(bed => bed.status !== 'empty').map(bed => ({
      bedCard: bed.bedCard,
      patientName: bed.patientName,
      hn: bed.hn,
      diagnosis: bed.diagnosis,
      doctor: bed.doctor,
      bookingId: bed.bookingId
    })));
    
    // แสดงข้อมูลการจองที่กรองแล้ว
    const filteredBookings = allBookings.filter(booking => 
      ['pending', 'confirmed'].includes(booking.status) &&
      booking.status !== 'canceled-by-admin' &&
      booking.status !== 'canceled-by-user'
    );
    console.log('Filtered bookings (pending + confirmed):', filteredBookings.length);
    console.log('Filtered bookings details:', filteredBookings.map(b => ({ id: b.id, status: b.status, patientName: b.patientName })));
    
    console.log('=== END DEBUG ===');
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
              bedInTime: new Date().toLocaleString('th-TH'),
              bookingId: patient.id // เพิ่ม bookingId เพื่อเชื่อมโยงกับการจอง
            });
            
            console.log(`มอบเตียง ${selectedBed.bedCard} ให้กับ ${patient.patientName}`);
            
            // สร้างการแจ้งเตือนทันทีสำหรับ User
            try {
              const bedType = selectedBed.bedCard.startsWith('SICU1') ? 'bed-assigned-sicu1' : 'bed-assigned-sicu2';
              const message = `คุณได้รับเตียง ${selectedBed.bedCard} แล้ว กรุณาติดต่อพยาบาล`;
              
              console.log('Creating bed assignment notification for user:', patient.id, bedType);
              await createNotificationForBooking(
                patient.id,
                patient.userId,
                bedType,
                '🛏️ ได้รับมอบเตียงแล้ว',
                message
              );
              console.log('Bed assignment notification created successfully');
            } catch (error) {
              console.error('Error creating bed assignment notification:', error);
            }
            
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
    setSelectedBed(bed);
    setBedInTimeDialogOpen(true);
  };

  // ฟังก์ชันสำหรับจำหน่ายผู้ป่วย
  const handleDischarge = (bed: Bed) => {
    setBedToDischarge(bed);
    setDischargeDialogOpen(true);
  };

  const handleConfirmDischarge = async () => {
    if (!bedToDischarge) return;

    try {
      console.log('Starting discharge process for bed:', bedToDischarge.bedCard);
      
      // เก็บข้อมูลไว้ก่อน reset state
      const patientName = bedToDischarge.patientName;
      const bedCard = bedToDischarge.bedCard;
      const bedId = bedToDischarge.id;
      const bookingId = bedToDischarge.bookingId;

      // สร้างข้อมูลผู้ป่วยที่จำหน่ายแล้ว
      const dischargedPatientData: Omit<DischargedPatient, 'id' | 'createdAt'> = {
        patientName: bedToDischarge.patientName || '',
        hn: bedToDischarge.hn || '',
        diagnosis: bedToDischarge.diagnosis || '',
        doctor: bedToDischarge.doctor || '',
        ward: bedToDischarge.ward || '',
        reason: bedToDischarge.reason || '',
        bedCard: bedToDischarge.bedCard,
        bedType: bedToDischarge.bedType,
        dischargeType: dischargeType,
        dischargeDate: new Date(),
        dischargedBy: user?.username || 'ไม่ระบุ',
        adminId: user?.uid || 'ไม่ระบุ'
      };

      // เพิ่ม transferDepartment เฉพาะเมื่อเป็น transfer
      if (dischargeType === 'transfer' && transferDepartment) {
        (dischargedPatientData as any).transferDepartment = transferDepartment;
      }

      console.log('Discharged patient data:', dischargedPatientData);

      // เพิ่มข้อมูลผู้ป่วยที่จำหน่ายแล้ว
      console.log('Adding discharged patient to database...');
      let dischargedPatientId: string;
      try {
        dischargedPatientId = await addDischargedPatient(dischargedPatientData);
        console.log('Discharged patient added with ID:', dischargedPatientId);
      } catch (addError) {
        console.error('Error adding discharged patient:', addError);
        throw new Error(`ไม่สามารถบันทึกข้อมูลผู้ป่วยที่จำหน่ายได้: ${addError instanceof Error ? addError.message : 'Unknown error'}`);
      }

      // อัปเดตสถานะเตียงให้ว่าง
      console.log('Updating bed to empty:', bedId);
      let updateResult: boolean;
      try {
        updateResult = await updateBed(bedId, {
          status: 'empty',
          patientName: null,
          hn: null,
          diagnosis: null,
          doctor: null,
          ward: null,
          reason: null,
          bedInTime: null,
          patientBedInTime: null,
          bookingId: null
        });
      } catch (updateError) {
        console.error('Error updating bed:', updateError);
        throw new Error(`ไม่สามารถอัปเดตสถานะเตียงได้: ${updateError instanceof Error ? updateError.message : 'Unknown error'}`);
      }

      if (!updateResult) {
        throw new Error('การอัปเดตเตียงล้มเหลว');
      }

      console.log('Bed updated successfully to empty');

      // อัปเดตสถานะการจอง (ถ้ามี)
      if (bookingId) {
        console.log('Updating booking status to discharged:', bookingId);
        try {
          await updateBookingStatus(bookingId, 'discharged');
          console.log('Booking status updated successfully');
        } catch (bookingError) {
          console.error('Error updating booking status:', bookingError);
          // ไม่ throw error เพราะการจองอาจจะไม่มีอยู่แล้ว
        }
      }

      setDischargeDialogOpen(false);
      setBedToDischarge(null);
      setDischargeType('discharge');
      setTransferDepartment('');

      // แสดงข้อความสำเร็จ
      alert(`ได้จำหน่ายผู้ป่วย ${patientName} ออกจากเตียง ${bedCard} แล้ว`);
    } catch (error) {
      console.error('Error in handleConfirmDischarge:', error);
      
      // แสดงข้อความ error ที่เฉพาะเจาะจงมากขึ้น
      let errorMessage = 'เกิดข้อผิดพลาดในการจำหน่ายผู้ป่วย';
      
      if (error instanceof Error) {
        if (error.message.includes('permission-denied')) {
          errorMessage = 'ไม่มีสิทธิ์ในการจำหน่ายผู้ป่วย กรุณาตรวจสอบสิทธิ์การเข้าถึง';
        } else if (error.message.includes('unavailable')) {
          errorMessage = 'ไม่สามารถเชื่อมต่อกับฐานข้อมูลได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต';
        } else if (error.message.includes('ไม่สามารถบันทึกข้อมูล')) {
          errorMessage = error.message;
        } else if (error.message.includes('ไม่สามารถอัปเดตสถานะเตียง')) {
          errorMessage = error.message;
        } else {
          errorMessage = `เกิดข้อผิดพลาด: ${error.message}`;
        }
      }
      
      alert(`${errorMessage}\nกรุณาลองใหม่อีกครั้ง`);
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
        bed.status !== 'empty' && (
          bed.bookingId === patient.id || // ใช้ bookingId เป็นหลัก
          (bed.patientName === patient.patientName && bed.hn === patient.hn) // fallback ใช้ชื่อและ HN
        )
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
                       onClick={() => handleDischarge(bed)}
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

  // ฟังก์ชันทดสอบการเชื่อมต่อ Firebase
  const testFirebaseConnection = async () => {
    try {
      console.log('Testing Firebase connection...');
      
      // ทดสอบการเขียนข้อมูลทดสอบ
      const testCollection = collection(db, 'testConnection');
      const testDoc = await addDoc(testCollection, {
        test: true,
        timestamp: serverTimestamp()
      });
      console.log('Test document created:', testDoc.id);
      
      // ลบเอกสารทดสอบ
      await deleteDoc(testDoc);
      console.log('Test document deleted');
      
      return true;
    } catch (error) {
      console.error('Firebase connection test failed:', error);
      return false;
    }
  };

  // เรียกใช้ฟังก์ชันทดสอบเมื่อ component โหลด
  useEffect(() => {
    testFirebaseConnection();
  }, []);

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 3, fontFamily: 'Kanit', fontWeight: 'bold' }}>
        🏥 จัดการเตียงไอซียู
      </Typography>



      {/* Bed Grids */}
      {renderBedGrid('SICU1', 6)}
      {renderBedGrid('SICU2', 4)}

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
         <DialogTitle sx={{ fontFamily: 'Kanit', fontWeight: 'bold', textAlign: 'center' }}>
           🏥 มอบเตียง {selectedBed?.bedCard} ให้กับผู้ป่วย
         </DialogTitle>
         <DialogContent>
           <Typography sx={{ mb: 3, fontFamily: 'Kanit', fontSize: '1.1rem', textAlign: 'center' }}>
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
                         HN: {patient.hn} | {patient.diagnosis} | {patient.doctor} | {patient.ward} | {patient.diagnosis === 'Post-major surgery' ? 
                           patient.reason : 
                           patient.diagnosis === 'อื่นๆ' ? 
                             patient.reason : 
                             '-'} | วันที่ต้องการเตียง: {patient.moveDateTime ? new Date(patient.moveDateTime).toLocaleDateString('th-TH') : 'ไม่ระบุ'}
                       </Typography>
                     </Box>
                   </Box>
                 </MenuItem>
               ))}
             </Select>
           </FormControl>

           {selectedPatient && (
             <Box sx={{ p: 3, backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid #e0e0e0' }}>
               <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 2, textAlign: 'center', color: '#1976d2' }}>
                 📋 รายละเอียดผู้ป่วยที่เลือก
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
                     <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                       <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#333' }}>
                         <strong>ชื่อ:</strong> {patient.patientName}
                       </Typography>
                       <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#333' }}>
                         <strong>HN:</strong> {patient.hn}
                       </Typography>
                       <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#333' }}>
                         <strong>การวินิจฉัย:</strong> {patient.diagnosis}
                       </Typography>
                       <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#333' }}>
                         <strong>แพทย์:</strong> {patient.doctor}
                       </Typography>
                       <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#333' }}>
                         <strong>หอผู้ป่วย:</strong> {patient.ward}
                       </Typography>
                       <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#333' }}>
                         <strong>เหตุผล:</strong> {patient.diagnosis === 'Post-major surgery' ? 
                           patient.reason : 
                           patient.diagnosis === 'อื่นๆ' ? 
                             patient.reason : 
                             '-'}
                       </Typography>
                       <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', color: '#333' }}>
                         <strong>วันที่ต้องการเตียง:</strong> {patient.moveDateTime ? new Date(patient.moveDateTime).toLocaleDateString('th-TH') : 'ไม่ระบุ'}
                       </Typography>
                     </Box>
                   </Box>
                 );
               })()}
             </Box>
           )}
         </DialogContent>
                  <DialogActions sx={{ justifyContent: 'center', gap: 2, pb: 3 }}>
           <Button 
             onClick={() => setAssignBedDialogOpen(false)}
             variant="outlined"
             size="large"
             sx={{ 
               fontFamily: 'Kanit',
               fontSize: '1rem',
               px: 4,
               py: 1.5,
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
             variant="contained" 
             color="success"
             disabled={!selectedPatient}
             size="large"
             sx={{ 
               fontFamily: 'Kanit',
               fontSize: '1rem',
               px: 4,
               py: 1.5,
               backgroundColor: '#4caf50',
               '&:hover': {
                 backgroundColor: '#45a049'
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

       {/* Discharge Dialog */}
       <Dialog 
         open={dischargeDialogOpen} 
         onClose={() => setDischargeDialogOpen(false)}
         maxWidth="sm"
         fullWidth
       >
         <DialogTitle sx={{ fontFamily: 'Kanit', fontWeight: 'bold', textAlign: 'center' }}>
           🏥 จำหน่ายผู้ป่วยออกจากเตียง
         </DialogTitle>
         <DialogContent>
           <Typography sx={{ mb: 3, fontFamily: 'Kanit', fontSize: '1.1rem', textAlign: 'center' }}>
             จำหน่ายผู้ป่วยออกจากเตียง {bedToDischarge?.bedCard} หรือไม่?
           </Typography>
           
           <RadioGroup
             value={dischargeType}
             onChange={(e) => setDischargeType(e.target.value as 'transfer' | 'discharge' | 'dead')}
             sx={{ mb: 2 }}
           >
             <FormControlLabel
               value="discharge"
               control={<Radio />}
               label="จำหน่ายตามปกติ"
               sx={{ fontFamily: 'Kanit' }}
             />
             <FormControlLabel
               value="transfer"
               control={<Radio />}
               label="ย้ายไปหอผู้ป่วยอื่น"
               sx={{ fontFamily: 'Kanit' }}
             />
             <FormControlLabel
               value="dead"
               control={<Radio />}
               label="เสียชีวิต"
               sx={{ fontFamily: 'Kanit' }}
             />
           </RadioGroup>

           {dischargeType === 'transfer' && (
             <FormControl fullWidth sx={{ mb: 2 }}>
               <InputLabel sx={{ fontFamily: 'Kanit' }}>เลือกหอผู้ป่วยปลายทาง</InputLabel>
               <Select
                 value={transferDepartment}
                 label="เลือกหอผู้ป่วยปลายทาง"
                 onChange={(e) => setTransferDepartment(e.target.value)}
                 sx={{ fontFamily: 'Kanit' }}
               >
                 {DEPARTMENTS.map(dept => (
                   <MenuItem key={dept.id} value={dept.name} sx={{ fontFamily: 'Kanit' }}>
                     {dept.name}
                   </MenuItem>
                 ))}
               </Select>
             </FormControl>
           )}

           {bedToDischarge && (
             <Box sx={{ p: 2, backgroundColor: '#f5f5f5', borderRadius: 1, mt: 2 }}>
               <Typography variant="subtitle2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                 รายละเอียดผู้ป่วย:
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>ชื่อ:</strong> {bedToDischarge.patientName}
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>HN:</strong> {bedToDischarge.hn}
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>การวินิจฉัย:</strong> {bedToDischarge.diagnosis}
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>แพทย์:</strong> {bedToDischarge.doctor}
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>หอผู้ป่วย:</strong> {bedToDischarge.ward}
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>เหตุผล:</strong> {bedToDischarge.reason}
               </Typography>
             </Box>
           )}

           <Alert severity="warning" sx={{ mt: 2, fontFamily: 'Kanit' }}>
             ⚠️ <strong>คำเตือน:</strong> การจำหน่ายจะทำให้เตียงกลับเป็นว่าง และผู้ป่วยจะถูกย้ายไปยังรายการผู้ป่วยที่จำหน่ายแล้ว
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

       {/* Cancel Bed Dialog */}
       <Dialog 
         open={cancelBedDialogOpen} 
         onClose={() => setCancelBedDialogOpen(false)}
         maxWidth="sm"
         fullWidth
       >
         <DialogTitle sx={{ fontFamily: 'Kanit', fontWeight: 'bold', textAlign: 'center' }}>
           🏥 ยกเลิกการจองเตียง
         </DialogTitle>
         <DialogContent>
           <Typography sx={{ mb: 3, fontFamily: 'Kanit', fontSize: '1.1rem', textAlign: 'center' }}>
             ยกเลิกการจองเตียง {bedToCancel?.bedCard} หรือไม่?
           </Typography>
           
           <Box sx={{ mt: 2 }}>
             <FormControl component="fieldset" fullWidth>
               <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                 <label style={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}>
                   <input
                     type="radio"
                     name="cancelReason"
                     value="แพทย์/ญาติ ยกเลิก"
                     checked={cancelReason === 'แพทย์/ญาติ ยกเลิก'}
                     onChange={(e) => setCancelReason(e.target.value)}
                     style={{ margin: 0 }}
                   />
                   <span style={{ fontFamily: 'Kanit' }}>แพทย์/ญาติ ยกเลิก</span>
                 </label>
                 
                 <label style={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}>
                   <input
                     type="radio"
                     name="cancelReason"
                     value="ผู้ป่วยดีขึ้นกลับ Ward"
                     checked={cancelReason === 'ผู้ป่วยดีขึ้นกลับ Ward'}
                     onChange={(e) => setCancelReason(e.target.value)}
                     style={{ margin: 0 }}
                   />
                   <span style={{ fontFamily: 'Kanit' }}>ผู้ป่วยดีขึ้นกลับ Ward</span>
                 </label>
                 
                 <label style={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}>
                   <input
                     type="radio"
                     name="cancelReason"
                     value="เลื่อน OR"
                     checked={cancelReason === 'เลื่อน OR'}
                     onChange={(e) => setCancelReason(e.target.value)}
                     style={{ margin: 0 }}
                   />
                   <span style={{ fontFamily: 'Kanit' }}>เลื่อน OR</span>
                 </label>
                 
                 <label style={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}>
                   <input
                     type="radio"
                     name="cancelReason"
                     value="Refer ไป รพ. อื่น"
                     checked={cancelReason === 'Refer ไป รพ. อื่น'}
                     onChange={(e) => setCancelReason(e.target.value)}
                     style={{ margin: 0 }}
                   />
                   <span style={{ fontFamily: 'Kanit' }}>Refer ไป รพ. อื่น</span>
                 </label>
                 
                 <label style={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}>
                   <input
                     type="radio"
                     name="cancelReason"
                     value="Dead"
                     checked={cancelReason === 'Dead'}
                     onChange={(e) => setCancelReason(e.target.value)}
                     style={{ margin: 0 }}
                   />
                   <span style={{ fontFamily: 'Kanit' }}>Dead</span>
                 </label>
                 
                 <label style={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}>
                   <input
                     type="radio"
                     name="cancelReason"
                     value="ย้ายไปหน่วยงานอื่น"
                     checked={cancelReason === 'ย้ายไปหน่วยงานอื่น'}
                     onChange={(e) => setCancelReason(e.target.value)}
                     style={{ margin: 0 }}
                   />
                   <span style={{ fontFamily: 'Kanit' }}>ย้ายไปหน่วยงานอื่น</span>
                 </label>
               </Box>
             </FormControl>
           </Box>

           {bedToCancel && (
             <Box sx={{ p: 2, backgroundColor: '#f5f5f5', borderRadius: 1, mt: 2 }}>
               <Typography variant="subtitle2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                 รายละเอียดการจอง:
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>ชื่อ:</strong> {bedToCancel.patientName}
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>HN:</strong> {bedToCancel.hn}
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>เตียง:</strong> {bedToCancel.bedCard}
               </Typography>
               <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                 <strong>สถานะ:</strong> {bedToCancel.status}
               </Typography>
             </Box>
           )}
         </DialogContent>
         <DialogActions sx={{ p: 3 }}>
           <Button 
             onClick={() => setCancelBedDialogOpen(false)}
             sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
           >
             ยกเลิก
           </Button>
           <Button 
             onClick={handleConfirmCancelBed} 
             variant="contained" 
             color="error"
             disabled={!cancelReason}
             sx={{ 
               fontFamily: 'Kanit', 
               fontWeight: 'bold',
               px: 3
             }}
           >
             ยืนยันการยกเลิก
           </Button>
         </DialogActions>
       </Dialog>
     </Box>
   );
 };

export default BedManagement;
