import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Chip,
  Alert,
  TextField,
  InputAdornment,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControlLabel,
  Radio,
  RadioGroup
} from '@mui/material';
import {
  Search as SearchIcon,
  Clear as ClearIcon,
  Person as PersonIcon,
  Bed as BedIcon,
  CalendarToday as CalendarIcon,
  LocationOn as LocationIcon,
  Schedule as ScheduleIcon,
  FirstPage as FirstPageIcon,
  KeyboardArrowLeft as KeyboardArrowLeftIcon,
  KeyboardArrowRight as KeyboardArrowRightIcon,
  LastPage as LastPageIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Cancel as CancelIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useBookingContext } from '../../contexts/BookingContext';
import { useBedContext } from '../../contexts/BedContext';
import { Booking } from '../../types';
import ConfirmationDialog from '../Common/ConfirmationDialog';
import { useConfirmation } from '../../hooks/useConfirmation';

const UserBookingsTable: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [viewType, setViewType] = useState<'my' | 'all'>('my');
  const [currentPage, setCurrentPage] = useState(1);
  const confirmation = useConfirmation();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [cancelReasonDialogOpen, setCancelReasonDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');
  const { user } = useAuth();
  const { allBookings, updateBookingStatus, deleteBooking } = useBookingContext();
  const { beds } = useBedContext();

  // จำนวนรายการต่อหน้า
  const ITEMS_PER_PAGE = 5;

  // กรองข้อมูลตามประเภทการแสดงผล
  const filteredBookings = allBookings.filter(booking => {
    // กรองตามประเภทการแสดงผล
    if (viewType === 'my' && booking.userId !== user?.uid) return false;
    
    // ไม่แสดงเคสที่ถูกยกเลิกหรือปฏิเสธ
    if (['canceled-by-user', 'canceled-by-admin', 'rejected'].includes(booking.status)) return false;
    
    // ไม่แสดงเคสที่ผู้ป่วยลงเตียงแล้ว (เพราะได้เตียงแล้ว)
    if (booking.status === 'patient-in-bed') {
      console.log('Filtering out - patient already in bed:', booking.patientName);
      return false;
    }
    
    // สำหรับเคสที่ได้เตียงแล้ว (bed-assigned) ให้ตรวจสอบข้อมูลเตียงจริงๆ
    if (booking.status === 'bed-assigned') {
      // หาเตียงที่ตรงกับการจองนี้
      const bed = beds.find(b => b.bedCard === booking.bedCard);
      
      console.log('Checking bed for booking:', {
        bookingId: booking.id,
        patientName: booking.patientName,
        bedCard: booking.bedCard,
        status: booking.status,
        bedFound: !!bed,
        bedStatus: bed?.status,
        bedPatientName: bed?.patientName,
        bedHN: bed?.hn
      });
      
      // ถ้าเตียงว่างหรือไม่มีข้อมูลเตียง แสดงว่าไม่ควรแสดงรายการนี้
      if (!bed || bed.status === 'empty') {
        console.log('Filtering out - bed is empty or not found');
        return false;
      }
      
      // ถ้าเตียงมีผู้ป่วยอื่น แสดงว่าไม่ควรแสดงรายการนี้
      if (bed.patientName !== booking.patientName || bed.hn !== booking.hn) {
        console.log('Filtering out - bed has different patient');
        return false;
      }
    }
    
    return true;
  });

  // กรองตามคำค้นหา
  const displayBookings = searchTerm.trim() ? 
    filteredBookings.filter(booking => 
      booking.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.hn.includes(searchTerm) ||
      booking.diagnosis.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.doctor.toLowerCase().includes(searchTerm.toLowerCase())
    ) : 
    filteredBookings;

  console.log('Filtered user bookings:', filteredBookings.length, 'bookings');
  console.log('All bookings count:', allBookings.length);
  console.log('Beds count:', beds.length);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'warning'; // สีส้ม - รอการยืนยัน
      case 'confirmed': return 'success'; // สีเขียว - ยืนยันแล้ว
      case 'bed-assigned': return 'info'; // สีน้ำเงิน - ได้รับเตียงแล้ว
      case 'patient-in-bed': return 'primary'; // สีน้ำเงินเข้ม - ผู้ป่วยลงเตียงแล้ว
      case 'canceled-by-user': return 'error'; // สีแดง - ยกเลิกโดยผู้ใช้
      case 'canceled-by-admin': return 'error'; // สีแดง - ยกเลิกโดยแอดมิน
      case 'rejected': return 'error'; // สีแดง - ถูกปฏิเสธ
      case 'discharged': return 'default'; // สีเทา - จำหน่ายแล้ว
      default: return 'default';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return '⏳ รอการยืนยัน';
      case 'confirmed': return '✅ ยืนยันแล้ว';
      case 'bed-assigned': return '🏥 ได้รับเตียงแล้ว';
      case 'patient-in-bed': return '🛏️ ผู้ป่วยลงเตียงแล้ว';
      case 'canceled-by-user': return '❌ ยกเลิกโดยผู้ใช้';
      case 'canceled-by-admin': return '❌ ยกเลิกโดยแอดมิน';
      case 'rejected': return '❌ ถูกปฏิเสธ';
      case 'discharged': return '🏥 จำหน่ายแล้ว';
      default: return status;
    }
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

  const clearSearch = () => {
    setSearchTerm('');
  };

  // คำนวณ Pagination
  const totalPages = Math.ceil(displayBookings.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentBookings = displayBookings.slice(startIndex, endIndex);

  // ฟังก์ชันเปลี่ยนหน้า
  const goToFirstPage = () => setCurrentPage(1);
  const goToPreviousPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));
  const goToNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const goToLastPage = () => setCurrentPage(totalPages);

  // Reset หน้าเมื่อค้นหาหรือเปลี่ยนประเภทการแสดงผล
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, viewType]);

  // ฟังก์ชันจัดการปุ่มต่างๆ
  const handleEditBooking = (booking: Booking) => {
    setSelectedBooking(booking);
    setEditDialogOpen(true);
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
        const success = await deleteBooking(booking.id);
        if (success) {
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

  const handleCancelBooking = (booking: Booking) => {
    setSelectedBooking(booking);
    setCancelReason('');
    setCancelReasonDialogOpen(true);
  };

  const handleConfirmCancel = async () => {
    if (!selectedBooking || !cancelReason) return;

    try {
      const success = await updateBookingStatus(selectedBooking.id, 'canceled-by-user', {
        cancelReason: cancelReason
      });

      if (success) {
        setSuccessMessage(`ยกเลิกการจองของ ${selectedBooking.patientName} สำเร็จแล้ว`);
        setCancelReasonDialogOpen(false);
        setSelectedBooking(null);
        setCancelReason('');
      } else {
        setSuccessMessage('เกิดข้อผิดพลาดในการยกเลิกการจอง กรุณาลองใหม่อีกครั้ง');
      }
    } catch (error) {
      console.error('Error canceling booking:', error);
      setSuccessMessage('เกิดข้อผิดพลาดในการยกเลิกการจอง กรุณาลองใหม่อีกครั้ง');
    }
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 3 }}>
        📋 รายการจอง{viewType === 'my' ? 'ของฉัน' : 'ทั้งหมด'}
      </Typography>

      {/* เลือกประเภทการแสดงผล */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, alignItems: 'center' }}>
        <FormControl sx={{ minWidth: 200 }}>
          <InputLabel sx={{ fontFamily: 'Kanit' }}>แสดงข้อมูล</InputLabel>
          <Select
            value={viewType}
            label="แสดงข้อมูล"
            onChange={(e) => setViewType(e.target.value as 'my' | 'all')}
            sx={{ fontFamily: 'Kanit' }}
          >
            <MenuItem value="my" sx={{ fontFamily: 'Kanit' }}>ของฉัน</MenuItem>
            <MenuItem value="all" sx={{ fontFamily: 'Kanit' }}>ทั้งหมด</MenuItem>
          </Select>
        </FormControl>
        
        <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
          {viewType === 'my' ? 'แสดงเฉพาะการจองของคุณ' : 'แสดงการจองจากผู้ใช้ทั้งหมด'}
        </Typography>
      </Box>

      {/* สถิติการจอง */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Chip 
          label={`ทั้งหมด: ${filteredBookings.length} รายการ`} 
          color="primary" 
          icon={<ScheduleIcon />} 
          sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }} 
        />
        <Chip 
          label={`รอการยืนยัน: ${filteredBookings.filter(b => b.status === 'pending').length} รายการ`} 
          sx={{ 
            fontFamily: 'Kanit',
            backgroundColor: '#FFF3CD', // สีเหลืองอ่อนๆ
            color: '#856404', // สีข้อความเข้ม
            border: '1px solid #FFEAA7' // เส้นขอบสีเหลืองอ่อน
          }} 
        />
        <Chip 
          label={`ยืนยันแล้ว: ${filteredBookings.filter(b => b.status === 'confirmed').length} รายการ`} 
          color="success" 
          sx={{ fontFamily: 'Kanit' }} 
        />
        <Chip 
          label={`ได้รับเตียงแล้ว: ${filteredBookings.filter(b => b.status === 'bed-assigned').length} รายการ`} 
          color="warning" 
          sx={{ fontFamily: 'Kanit' }} 
        />
      </Box>

      {/* ค้นหา */}
      <Paper elevation={2} sx={{ p: 2, mb: 3 }}>
        <TextField
          fullWidth
          placeholder="ค้นหาตามชื่อ, HN, การวินิจฉัย, หรือแพทย์..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (<InputAdornment position="start"><SearchIcon /></InputAdornment>),
            endAdornment: searchTerm && (<InputAdornment position="end"><IconButton onClick={clearSearch} size="small"><ClearIcon /></IconButton></InputAdornment>)
          }}
          sx={{ fontFamily: 'Kanit' }}
        />
      </Paper>

      {/* ตารางรายการจอง */}
      {displayBookings.length === 0 ? (
        <Alert severity="info" sx={{ fontFamily: 'Kanit' }}>
          {searchTerm ? 'ไม่พบข้อมูลที่ค้นหา' : 'ยังไม่มีรายการจอง'}
        </Alert>
      ) : (
        <Paper elevation={3}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>ชื่อผู้ป่วย</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>HN</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>การวินิจฉัย</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>แพทย์</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>วันที่ต้องการเตียง</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>เตียง</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>สถานะ</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>วันที่จอง</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>การดำเนินการ</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {currentBookings.map((booking) => (
                  <TableRow key={booking.id} hover>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <PersonIcon color="primary" />
                        {booking.patientName}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                      {booking.hn}
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{booking.diagnosis}</TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{booking.doctor}</TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CalendarIcon fontSize="small" color="action" />
                        {formatDate(booking.moveDateTime)}
                      </Box>
                    </TableCell>
                    <TableCell>
                      {booking.bedCard ? (
                        <Chip
                          label={booking.bedCard}
                          icon={<BedIcon />}
                          size="small"
                          sx={{ 
                            fontFamily: 'Kanit',
                            backgroundColor: booking.bedCard?.startsWith('SICU1') ? '#1976d2' : '#9c27b0',
                            color: 'white'
                          }}
                        />
                      ) : (
                        <Typography variant="body2" color="textSecondary" sx={{ fontFamily: 'Kanit' }}>
                          ยังไม่ได้รับเตียง
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={getStatusText(booking.status)}
                        color={getStatusColor(booking.status)}
                        size="small"
                        sx={{ 
                          fontFamily: 'Kanit',
                          ...(booking.status === 'pending' && {
                            backgroundColor: '#FFF3CD', // สีเหลืองอ่อนๆ
                            color: '#856404', // สีข้อความเข้ม
                            border: '1px solid #FFEAA7' // เส้นขอบสีเหลืองอ่อน
                          })
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CalendarIcon fontSize="small" color="action" />
                        {formatDate(booking.createdAt)}
                      </Box>
                    </TableCell>
                                         <TableCell>
                       {booking.status !== 'bed-assigned' && (
                         <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                           <Button
                             variant="contained"
                             color="primary"
                             size="small"
                             onClick={() => handleEditBooking(booking)}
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
                             onClick={() => handleCancelBooking(booking)}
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
                             onClick={() => handleDeleteBooking(booking)}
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
                       )}
                     </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <Paper elevation={2} sx={{ p: 2, mt: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            {/* ข้อมูลหน้า */}
            <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: 'text.secondary' }}>
              แสดง {startIndex + 1}-{Math.min(endIndex, displayBookings.length)} จาก {displayBookings.length} รายการ
            </Typography>

            {/* ปุ่มเปลี่ยนหน้า */}
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Button
                size="small"
                onClick={goToFirstPage}
                disabled={currentPage === 1}
                startIcon={<FirstPageIcon />}
                sx={{ fontFamily: 'Kanit', minWidth: 'auto', px: 1 }}
              >
                หน้าแรก
              </Button>
              
              <Button
                size="small"
                onClick={goToPreviousPage}
                disabled={currentPage === 1}
                startIcon={<KeyboardArrowLeftIcon />}
                sx={{ fontFamily: 'Kanit', minWidth: 'auto', px: 1 }}
              >
                หน้าก่อน
              </Button>

              {/* หมายเลขหน้า */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mx: 2 }}>
                <Typography variant="body2" sx={{ fontFamily: 'Kanit' }}>
                  หน้า {currentPage} จาก {totalPages}
                </Typography>
              </Box>

              <Button
                size="small"
                onClick={goToNextPage}
                disabled={currentPage === totalPages}
                endIcon={<KeyboardArrowRightIcon />}
                sx={{ fontFamily: 'Kanit', minWidth: 'auto', px: 1 }}
              >
                หน้าถัดไป
              </Button>
              
              <Button
                size="small"
                onClick={goToLastPage}
                disabled={currentPage === totalPages}
                endIcon={<LastPageIcon />}
                sx={{ fontFamily: 'Kanit', minWidth: 'auto', px: 1 }}
              >
                หน้าสุดท้าย
              </Button>
            </Box>
          </Box>
        </Paper>
      )}

      {/* Success Message */}
      {successMessage && (
        <Alert 
          severity="success" 
          onClose={() => setSuccessMessage('')}
          sx={{ mt: 2, fontFamily: 'Kanit' }}
        >
          {successMessage}
        </Alert>
      )}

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

export default UserBookingsTable;
