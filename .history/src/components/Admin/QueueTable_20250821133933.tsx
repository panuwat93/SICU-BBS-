import React, { useState, useContext, useEffect } from 'react';
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Button, Typography, Chip, Alert, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, FormControl, InputLabel, Select, MenuItem, Autocomplete
} from '@mui/material';
import ConfirmationDialog from '../Common/ConfirmationDialog';
import { useConfirmation } from '../../hooks/useConfirmation';
import {
  CheckCircle as CheckIcon, 
  Cancel as CancelIcon, 
  Warning as WarningIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  FirstPage as FirstPageIcon,
  KeyboardArrowLeft as KeyboardArrowLeftIcon,
  KeyboardArrowRight as KeyboardArrowRightIcon,
  LastPage as LastPageIcon
} from '@mui/icons-material';
import { useBedContext } from '../../contexts/BedContext';
import { useBookingContext } from '../../contexts/BookingContext';
import { createUrgentBooking, getUrgentBookings, updateUrgentBookingStatus, onUrgentBookingsChange, deleteBooking, deleteUrgentBooking, updateBookingStatus } from '../../firebase/bookingService';
import { createNotificationForBooking } from '../../firebase/notificationService';

import { Booking } from '../../types';

interface QueueItem extends Booking {
  position: number;
}

const QueueTable: React.FC = () => {
  const { beds } = useBedContext();
  const { allBookings, updateBookingStatus } = useBookingContext();
  const [currentPage, setCurrentPage] = useState(1);
  const confirmation = useConfirmation();

  // จำนวนรายการต่อหน้า
  const ITEMS_PER_PAGE = 5;

  // Debug log
  console.log('=== QUEUE TABLE RENDER ===');
  console.log('beds from context:', beds);
  console.log('allBookings from context:', allBookings);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [cancelReasonDialogOpen, setCancelReasonDialogOpen] = useState(false);
  const [selectedQueueItem, setSelectedQueueItem] = useState<QueueItem | null>(null);
  const [actionType, setActionType] = useState<'assign' | 'cancel' | null>(null);
  const [selectedBed, setSelectedBed] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [cancelReason, setCancelReason] = useState<string>('');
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

  // รวมข้อมูลการจองทั่วไปและการจองเร่งด่วน (ไม่รวมที่ยกเลิกแล้ว)
  const filteredBookings = allBookings.filter(booking => 
    ['pending', 'confirmed'].includes(booking.status)
  ).filter(booking => booking.status !== 'canceled-by-admin');

  // Debug log เพื่อตรวจสอบข้อมูล
  console.log('=== DEBUG QUEUE TABLE ===');
  console.log('allBookings:', allBookings.length, allBookings);
  console.log('filteredBookings:', filteredBookings.length, filteredBookings);
  console.log('beds:', beds.length, beds);

  // เรียงลำดับ: การจองเร่งด่วนอยู่แรก, การจองทั่วไปตามเวลาจอง
  const sortedQueueItems = filteredBookings.sort((a, b) => {
    const aIsUrgent = (a as any).isUrgent || (a as any).urgentReason;
    const bIsUrgent = (b as any).isUrgent || (b as any).urgentReason;
    
    // ถ้า a เป็นเร่งด่วน และ b ไม่ใช่ -> a อยู่แรก
    if (aIsUrgent && !bIsUrgent) return -1;
    
    // ถ้า a ไม่ใช่เร่งด่วน และ b เป็น -> b อยู่แรก
    if (!aIsUrgent && bIsUrgent) return 1;
    
    // ถ้าทั้งคู่เป็นเร่งด่วนหรือไม่ใช่เร่งด่วน -> เรียงตามเวลาจอง
    // จองก่อนอยู่บน (createdAt เก่ากว่า = ตัวเลขน้อยกว่า)
    return a.createdAt.getTime() - b.createdAt.getTime();
  });

  // กรองผู้ป่วยที่ได้เตียงแล้วออกจากรายการคิว
  const filteredQueueItems = sortedQueueItems.filter(queueItem => {
    // ตรวจสอบว่าผู้ป่วยคนนี้มีในเตียงหรือไม่
    // ใช้ชื่อและ HN แต่เพิ่มการตรวจสอบข้อมูลเพิ่มเติม
    const isInBed = beds.some(bed => 
      bed.status !== 'empty' && // เตียงไม่ว่าง
      bed.patientName === queueItem.patientName && 
      bed.hn === queueItem.hn &&
      bed.diagnosis === queueItem.diagnosis // เพิ่มการตรวจสอบการวินิจฉัย
    );
    return !isInBed; // แสดงเฉพาะผู้ป่วยที่ไม่ได้เตียง
  });

  // Debug log สำหรับ filteredQueueItems
  console.log('sortedQueueItems:', sortedQueueItems.length, sortedQueueItems);
  console.log('filteredQueueItems:', filteredQueueItems.length, filteredQueueItems);
  
  // Debug log สำหรับเตียงที่มีผู้ป่วย
  console.log('=== BEDS WITH PATIENTS ===');
  beds.forEach((bed, index) => {
    if (bed.status !== 'empty') {
      console.log(`Bed ${index}:`, bed.bedCard, bed.patientName, bed.hn, bed.status, 'diagnosis:', bed.diagnosis);
    }
  });
  
  // Debug log สำหรับการจองที่ถูกกรองออก
  console.log('=== FILTERED OUT BOOKINGS ===');
  sortedQueueItems.forEach((item, index) => {
    const isInBed = beds.some(bed => 
      bed.status !== 'empty' && // เตียงไม่ว่าง
      bed.patientName === item.patientName && 
      bed.hn === item.hn &&
      bed.diagnosis === item.diagnosis // เพิ่มการตรวจสอบการวินิจฉัย
    );
    if (isInBed) {
      const bed = beds.find(b => 
        b.status !== 'empty' && 
        b.patientName === item.patientName && 
        b.hn === item.hn &&
        b.diagnosis === item.diagnosis
      );
      console.log(`Filtered out ${index}:`, item.patientName, item.hn, 'is in bed', 'ID:', item.id, 'bedId:', bed?.bedCard);
    }
  });
  
  // Debug log สำหรับข้อมูลการจองทั้งหมด
  console.log('=== ALL BOOKINGS DETAIL ===');
  sortedQueueItems.forEach((item, index) => {
    console.log(`Booking ${index}:`, {
      id: item.id,
      patientName: item.patientName,
      hn: item.hn,
      diagnosis: item.diagnosis,
      status: item.status,
      isUrgent: (item as any).isUrgent,
      urgentReason: (item as any).urgentReason
    });
  });
  
  console.log('=== END DEBUG ===');

  // คำนวณ Pagination
  const totalPages = Math.ceil(filteredQueueItems.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentQueueItems = filteredQueueItems.slice(startIndex, endIndex);

  // ฟังก์ชันเปลี่ยนหน้า
  const goToFirstPage = () => setCurrentPage(1);
  const goToPreviousPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));
  const goToNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const goToLastPage = () => setCurrentPage(totalPages);

  // Reset หน้าเมื่อข้อมูลเปลี่ยน
  useEffect(() => {
    setCurrentPage(1);
  }, [filteredQueueItems.length]);

  const handleConfirmBooking = async (booking: Booking) => {
    const confirmed = await confirmation.confirm({
      title: 'ยืนยันการจอง',
      message: `คุณต้องการยืนยันการจองของ ${booking.patientName} หรือไม่?`,
      type: 'confirm',
      confirmText: 'ยืนยัน',
      cancelText: 'ยกเลิก'
    });

    if (confirmed) {
      try {
        // ตรวจสอบว่าเป็นการจองเร่งด่วนหรือไม่
        const isUrgent = (booking as any).isUrgent || (booking as any).urgentReason;
        
        // อัปเดตสถานะการจองเป็น 'confirmed'
        const success = isUrgent ? 
          await updateUrgentBookingStatus(booking.id, 'confirmed') :
          await updateBookingStatus(booking.id, 'confirmed');
        
        if (success) {
          console.log('ยืนยันการจองสำเร็จ:', booking.id);
          
          // สร้างการแจ้งเตือนทันทีสำหรับ User
          try {
            console.log('Creating confirmation notification for user:', {
              bookingId: booking.id,
              userId: booking.userId,
              patientName: booking.patientName,
              type: 'booking-confirmed'
            });
            await createNotificationForBooking(
              booking.id,
              booking.userId,
              'booking-confirmed',
              '✅ การจองได้รับการยืนยัน',
              `การจองเตียงของคุณได้รับการยืนยันแล้ว`
            );
            console.log('Confirmation notification created successfully');
          } catch (error) {
            console.error('Error creating confirmation notification:', error);
          }
          
          setSuccessMessage(`ยืนยันการจองของ ${booking.patientName} สำเร็จแล้ว`);
        } else {
          setSuccessMessage('เกิดข้อผิดพลาดในการยืนยันการจอง กรุณาลองใหม่อีกครั้ง');
        }
      } catch (error) {
        console.error('Error confirming booking:', error);
        setSuccessMessage('เกิดข้อผิดพลาดในการยืนยันการจอง กรุณาลองใหม่อีกครั้ง');
      }
    }
  };

  const handleEditBooking = (booking: Booking) => {
    setSelectedQueueItem({
      ...booking,
      position: 0 // ไม่ใช้แล้ว แต่ต้องมีเพื่อความเข้ากันได้
    });
    setEditDialogOpen(true);
  };

  const handleCancelQueue = (booking: Booking) => {
    setSelectedQueueItem({
      ...booking,
      position: 0 // ไม่ใช้แล้ว แต่ต้องมีเพื่อความเข้ากันได้
    });
    setCancelReason('');
    setCancelReasonDialogOpen(true);
  };

  const handleDeleteBooking = async (booking: Booking) => {
    const confirmed = await confirmation.confirm({
      title: 'ลบการจอง',
      message: `คุณต้องการลบการจองของ ${booking.patientName} ออกจากฐานข้อมูลเลยหรือไม่? การดำเนินการนี้ไม่สามารถยกเลิกได้`,
      type: 'warning',
      confirmText: 'ลบ',
      cancelText: 'ยกเลิก'
    });

    if (confirmed) {
      try {
        // ตรวจสอบว่าเป็นการจองเร่งด่วนหรือไม่
        const isUrgent = (booking as any).isUrgent || (booking as any).urgentReason;
        
        // ลบการจองออกจากฐานข้อมูล
        const success = isUrgent ? 
          await deleteUrgentBooking(booking.id) :
          await deleteBooking(booking.id);
        
        if (success) {
          console.log('ลบการจองสำเร็จ:', booking.id);
          setSuccessMessage(`ลบการจองของ ${booking.patientName} ออกจากฐานข้อมูลแล้ว`);
        } else {
          setSuccessMessage('เกิดข้อผิดพลาดในการลบการจอง กรุณาลองใหม่อีกครั้ง');
        }
      } catch (error) {
        console.error('Error deleting booking:', error);
        setSuccessMessage('เกิดข้อผิดพลาดในการลบการจอง กรุณาลองใหม่อีกครั้ง');
      }
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedQueueItem) return;

    try {
      // ตรวจสอบว่าเป็นการจองเร่งด่วนหรือไม่
      const isUrgent = (selectedQueueItem as any).isUrgent || (selectedQueueItem as any).urgentReason;
      
      // อัปเดตข้อมูลการจองใน Firebase
      const success = isUrgent ? 
        await updateUrgentBookingStatus(selectedQueueItem.id, selectedQueueItem.status, {
          patientName: selectedQueueItem.patientName,
          hn: selectedQueueItem.hn,
          diagnosis: selectedQueueItem.diagnosis,
          doctor: selectedQueueItem.doctor,
          ward: selectedQueueItem.ward,
          reason: selectedQueueItem.reason
        }) :
        await updateBookingStatus(selectedQueueItem.id, selectedQueueItem.status, {
          patientName: selectedQueueItem.patientName,
          hn: selectedQueueItem.hn,
          diagnosis: selectedQueueItem.diagnosis,
          doctor: selectedQueueItem.doctor,
          ward: selectedQueueItem.ward,
          reason: selectedQueueItem.reason
        });
      
      if (success) {
        console.log('แก้ไขข้อมูลการจองสำเร็จ:', selectedQueueItem.id);
        setSuccessMessage(`แก้ไขข้อมูลการจองของ ${selectedQueueItem.patientName} สำเร็จแล้ว`);
        setEditDialogOpen(false);
        setSelectedQueueItem(null);
      } else {
        setSuccessMessage('เกิดข้อผิดพลาดในการแก้ไขข้อมูล กรุณาลองใหม่อีกครั้ง');
      }
    } catch (error) {
      console.error('Error updating booking:', error);
      setSuccessMessage('เกิดข้อผิดพลาดในการแก้ไขข้อมูล กรุณาลองใหม่อีกครั้ง');
    }
  };

  const handleConfirmCancel = async () => {
    if (!selectedQueueItem || !cancelReason) {
      setSuccessMessage('กรุณาเลือกเหตุผลการยกเลิก');
      return;
    }

    try {
      // ตรวจสอบว่าเป็นการจองเร่งด่วนหรือไม่
      const isUrgent = (selectedQueueItem as any).isUrgent || (selectedQueueItem as any).urgentReason;
      
      // อัปเดตสถานะการจองเป็น 'canceled-by-admin' พร้อมเหตุผล
      const success = isUrgent ? 
        await updateUrgentBookingStatus(selectedQueueItem.id, 'canceled-by-admin', {
          cancelReason: cancelReason
        }) :
        await updateBookingStatus(selectedQueueItem.id, 'canceled-by-admin', {
          cancelReason: cancelReason
        });
      
      if (success) {
        console.log('ยกเลิกการจองสำเร็จ:', selectedQueueItem.id, 'เหตุผล:', cancelReason);
        setSuccessMessage(`ยกเลิกการจองของ ${selectedQueueItem.patientName} สำเร็จแล้ว (เหตุผล: ${cancelReason})`);
        setCancelReasonDialogOpen(false);
        setSelectedQueueItem(null);
        setCancelReason('');
      } else {
        setSuccessMessage('เกิดข้อผิดพลาดในการยกเลิกการจอง กรุณาลองใหม่อีกครั้ง');
      }
    } catch (error) {
      console.error('Error canceling booking:', error);
      setSuccessMessage('เกิดข้อผิดพลาดในการยกเลิกการจอง กรุณาลองใหม่อีกครั้ง');
    }
  };

  const handleUrgentBookingSubmit = async () => {
    try {
      // สร้างการจองเร่งด่วนใหม่
      const urgentBookingData = {
        patientName: urgentBookingForm.patientName,
        hn: urgentBookingForm.hn,
        diagnosis: urgentBookingForm.diagnosis, // เก็บค่าเดิม เช่น "อื่นๆ"
        doctor: urgentBookingForm.doctor === 'อื่นๆ' ? urgentBookingForm.otherDoctor : urgentBookingForm.doctor,
        moveDateTime: urgentBookingForm.moveDateTime?.toISOString() || new Date().toISOString(),
        ward: urgentBookingForm.ward,
        reason: urgentBookingForm.diagnosis === 'Post-major surgery' ? urgentBookingForm.surgeryType : 
                urgentBookingForm.diagnosis === 'อื่นๆ' ? urgentBookingForm.otherDiagnosis : 
                urgentBookingForm.diagnosis,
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

      // เรียกใช้ฟังก์ชันสร้างการจองเร่งด่วนใน collection แยก
      const success = await createUrgentBooking(urgentBookingData);
      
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
      setSubmitError('เกิดข้อผิดพลาดในการสร้างการจองเร่งด่วน');
    }
  };

  const handleConfirmAction = async () => {
    if (!selectedQueueItem) return;

    try {
      // ตรวจสอบว่าเป็นการจองเร่งด่วนหรือไม่
      const isUrgent = (selectedQueueItem as any).isUrgent || (selectedQueueItem as any).urgentReason;

    if (actionType === 'assign') {
        // มอบเตียงให้ผู้ป่วย
        const success = isUrgent ? 
          await updateUrgentBookingStatus(selectedQueueItem.id, 'bed-assigned', {
            bedType: selectedBed.startsWith('SICU1') ? 'SICU1' : 'SICU2',
            bedCard: selectedBed
          }) :
          await updateBookingStatus(selectedQueueItem.id, 'bed-assigned', {
            bedType: selectedBed.startsWith('SICU1') ? 'SICU1' : 'SICU2',
            bedCard: selectedBed
          });
        
        if (success) {
      console.log('Assigning bed:', selectedBed, 'to queue item:', selectedQueueItem.id);
      setSuccessMessage(`ได้มอบเตียง ${selectedBed} ให้กับ ${selectedQueueItem.patientName} แล้ว`);
        }
    } else if (actionType === 'cancel') {
        // ยกเลิกการจอง
        const success = isUrgent ? 
          await updateUrgentBookingStatus(selectedQueueItem.id, 'canceled-by-admin') :
          await updateBookingStatus(selectedQueueItem.id, 'canceled-by-admin');
        
        if (success) {
          console.log('Canceling booking:', selectedQueueItem.id);
          setSuccessMessage(`ยกเลิกการจองของ ${selectedQueueItem.patientName} แล้ว`);
        }
      }
    } catch (error) {
      console.error('Error updating booking status:', error);
      setSuccessMessage('เกิดข้อผิดพลาดในการดำเนินการ');
    }

    setActionDialogOpen(false);
    setSelectedQueueItem(null);
    setActionType(null);
    setSelectedBed('');

    // Clear success message after 3 seconds
    setTimeout(() => setSuccessMessage(''), 3000);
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
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
          📋 รายการจอง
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
          onClick={() => setUrgentBookingDialogOpen(true)}
        >
          จองเตียงเร่งด่วน
        </Button>
      </Box>

      {successMessage && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {successMessage}
        </Alert>
      )}

      {filteredQueueItems.length === 0 ? (
        <Paper elevation={2} sx={{ p: 4, textAlign: 'center' }}>
          <WarningIcon sx={{ fontSize: 60, color: '#4caf50', mb: 2 }} />
          <Typography variant="h6" sx={{ fontFamily: 'Kanit', color: '#666' }}>
          ไม่มีรายการจองทั่วไปในขณะนี้
        </Typography>
        <Typography variant="body1" sx={{ fontFamily: 'Kanit', color: '#888', mt: 1 }}>
          การจองเร่งด่วนจะแสดงในรายการด้านล่าง (พื้นหลังสีแดง)
          </Typography>
        </Paper>
      ) : (
        <Paper sx={{ width: '100%', overflow: 'hidden' }}>
          <TableContainer>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>ชื่อผู้ป่วย</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>HN</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>การวินิจฉัย</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>แพทย์</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>หอผู้ป่วย</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>เหตุผล</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>วันที่ต้องการเตียง</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>วันที่จอง</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>การดำเนินการ</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {currentQueueItems.map((item) => (
                  <TableRow 
                    key={item.id} 
                    hover
                    sx={{
                      backgroundColor: ((item as any).isUrgent || (item as any).urgentReason) ? '#ffebee' : 'inherit', // พื้นหลังสีแดงอ่อนสำหรับการจองเร่งด่วน
                      '&:hover': {
                        backgroundColor: ((item as any).isUrgent || (item as any).urgentReason) ? '#ffcdd2' : undefined // สีแดงอ่อนเข้มขึ้นเมื่อ hover
                      }
                    }}
                  >

                    <TableCell sx={{ fontFamily: 'Kanit' }}>{item.patientName}</TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{item.hn}</TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{item.diagnosis}</TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{item.doctor}</TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{item.ward}</TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>
                      {item.diagnosis === 'Post-major surgery' ? 
                        item.reason : 
                        item.diagnosis === 'อื่นๆ' ? 
                          item.reason : 
                          ''}
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>
                      {item.moveDateTime ? formatDate(new Date(item.moveDateTime)) : 'ไม่ระบุ'}
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{formatDate(item.createdAt)}</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                        {item.status === 'pending' && !((item as any).isUrgent || (item as any).urgentReason) && (
                          <Button
                            variant="contained"
                            color="success"
                            size="small"
                            onClick={() => handleConfirmBooking(item)}
                            sx={{ 
                              minWidth: 'auto',
                              width: 40,
                              height: 40,
                              borderRadius: '50%',
                              '&:hover': {
                                transform: 'scale(1.1)',
                                boxShadow: 3
                              }
                            }}
                            title="ยืนยันการจอง"
                          >
                            <CheckIcon />
                          </Button>
                        )}
                        <Button
                          variant="contained"
                          color="primary"
                          size="small"
                          onClick={() => handleEditBooking(item)}
                          sx={{ 
                            minWidth: 'auto',
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            '&:hover': {
                              transform: 'scale(1.1)',
                              boxShadow: 3
                            }
                          }}
                          title="แก้ไข"
                        >
                          <EditIcon />
                        </Button>
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          onClick={() => handleCancelQueue(item)}
                          sx={{ 
                            minWidth: 'auto',
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            borderColor: '#f44336',
                            color: '#f44336',
                            '&:hover': {
                              borderColor: '#d32f2f',
                              backgroundColor: 'rgba(244, 67, 54, 0.1)',
                              transform: 'scale(1.1)'
                            }
                          }}
                          title="ยกเลิก"
                        >
                          <CancelIcon />
                        </Button>
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          onClick={() => handleDeleteBooking(item)}
                          sx={{ 
                            minWidth: 'auto',
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            borderColor: '#d32f2f',
                            color: '#d32f2f',
                            '&:hover': {
                              borderColor: '#c62828',
                              backgroundColor: 'rgba(211, 47, 47, 0.1)',
                              transform: 'scale(1.1)'
                            }
                          }}
                          title="ลบ"
                        >
                          <DeleteIcon />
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

      {/* Pagination */}
      {totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Button
            variant="outlined"
            onClick={goToFirstPage}
            disabled={currentPage === 1}
            sx={{ fontFamily: 'Kanit' }}
          >
            <FirstPageIcon />
          </Button>
          <Button
            variant="outlined"
            onClick={goToPreviousPage}
            disabled={currentPage === 1}
            sx={{ fontFamily: 'Kanit' }}
          >
            <KeyboardArrowLeftIcon />
          </Button>
          <Typography sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mx: 1 }}>
            {currentPage} / {totalPages}
          </Typography>
          <Button
            variant="outlined"
            onClick={goToNextPage}
            disabled={currentPage === totalPages}
            sx={{ fontFamily: 'Kanit' }}
          >
            <KeyboardArrowRightIcon />
          </Button>
          <Button
            variant="outlined"
            onClick={goToLastPage}
            disabled={currentPage === totalPages}
            sx={{ fontFamily: 'Kanit' }}
          >
            <LastPageIcon />
          </Button>
        </Box>
      )}

      {/* Action Dialog */}
      <Dialog open={actionDialogOpen} onClose={() => setActionDialogOpen(false)}>
        <DialogTitle sx={{ fontFamily: 'Kanit' }}>
          {actionType === 'assign' ? 'มอบเตียงให้ผู้ป่วย' : 'ยกเลิกการจอง'}
        </DialogTitle>
        <DialogContent>
          {actionType === 'assign' && (
            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel sx={{ fontFamily: 'Kanit' }}>เลือกเตียง</InputLabel>
              <Select
                value={selectedBed}
                onChange={(e) => setSelectedBed(e.target.value)}
                label="เลือกเตียง"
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
            {actionType === 'assign' 
              ? `คุณต้องการมอบเตียงให้ ${selectedQueueItem?.patientName} หรือไม่?`
              : `คุณต้องการยกเลิกคิวของ ${selectedQueueItem?.patientName} หรือไม่?`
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
            color={actionType === 'assign' ? 'success' : 'error'}
            sx={{ fontFamily: 'Kanit' }}
          >
            {actionType === 'assign' ? 'มอบเตียง' : 'ยกเลิกคิว'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Cancel Reason Dialog */}
      <Dialog open={cancelReasonDialogOpen} onClose={() => setCancelReasonDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
          เลือกเหตุผลยกเลิก
        </DialogTitle>
        <DialogContent>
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
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelReasonDialogOpen(false)} sx={{ fontFamily: 'Kanit' }}>
            ยกเลิก
          </Button>
          <Button
            onClick={handleConfirmCancel}
            variant="contained"
            color="primary"
            disabled={!cancelReason}
            sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
          >
            ยืนยัน
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Booking Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
          ✏️ แก้ไขข้อมูลการจอง
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            {selectedQueueItem && (
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <TextField
                  label="ชื่อผู้ป่วย"
                  value={selectedQueueItem.patientName}
                  onChange={(e) => setSelectedQueueItem({...selectedQueueItem, patientName: e.target.value})}
                  fullWidth
                  required
                  sx={{ fontFamily: 'Kanit' }}
                />
                <TextField
                  label="HN"
                  value={selectedQueueItem.hn}
                  onChange={(e) => setSelectedQueueItem({...selectedQueueItem, hn: e.target.value})}
                  fullWidth
                  required
                  sx={{ fontFamily: 'Kanit' }}
                />
                <FormControl fullWidth>
                  <InputLabel sx={{ fontFamily: 'Kanit' }}>สาเหตุการจอง</InputLabel>
                  <Select
                    value={selectedQueueItem.diagnosis}
                    onChange={(e) => setSelectedQueueItem({...selectedQueueItem, diagnosis: e.target.value})}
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
                <TextField
                  label="แพทย์ผู้รักษา"
                  value={selectedQueueItem.doctor}
                  onChange={(e) => setSelectedQueueItem({...selectedQueueItem, doctor: e.target.value})}
                  fullWidth
                  required
                  sx={{ fontFamily: 'Kanit' }}
                />
                <TextField
                  label="หอผู้ป่วย"
                  value={selectedQueueItem.ward}
                  onChange={(e) => setSelectedQueueItem({...selectedQueueItem, ward: e.target.value})}
                  fullWidth
                  required
                  sx={{ fontFamily: 'Kanit' }}
                />
                <TextField
                  label="เหตุผล"
                  value={selectedQueueItem.reason}
                  onChange={(e) => setSelectedQueueItem({...selectedQueueItem, reason: e.target.value})}
                  fullWidth
                  sx={{ fontFamily: 'Kanit' }}
                />
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)} sx={{ fontFamily: 'Kanit' }}>
            ยกเลิก
          </Button>
          <Button
            onClick={handleSaveEdit}
            variant="contained"
            color="primary"
            sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
          >
            บันทึกการแก้ไข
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
                   label="ระบุ Diagnosis"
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

      {/* Custom Confirmation Dialog */}
      <ConfirmationDialog
        open={confirmation.open}
        title={confirmation.title}
        message={confirmation.message}
        type={confirmation.type}
        confirmText={confirmation.confirmText}
        cancelText={confirmation.cancelText}
        onConfirm={confirmation.onConfirm || (() => {})}
        onCancel={confirmation.onCancel}
        onClose={confirmation.onClose}
      />
    </Box>
  );
};

export default QueueTable;
