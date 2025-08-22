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
  TextField,
  InputAdornment,
  IconButton,
  Alert
} from '@mui/material';
import {
  Search as SearchIcon,
  Clear as ClearIcon,
  Person as PersonIcon,
  Bed as BedIcon,
  CalendarToday as CalendarIcon,
  Cancel as CancelIcon,
  Schedule as ScheduleIcon
} from '@mui/icons-material';
import { useBookingContext } from '../../contexts/BookingContext';
import { Booking } from '../../types';

const CanceledPatientsTable: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const { allBookings } = useBookingContext();

  // กรองเฉพาะการจองที่ถูกยกเลิก
  const canceledBookings = allBookings.filter(booking => 
    ['canceled-by-user', 'canceled-by-admin'].includes(booking.status)
  );

  // กรองตามคำค้นหา
  const filteredBookings = searchTerm.trim() ? 
    canceledBookings.filter(booking => 
      booking.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.hn.includes(searchTerm) ||
      booking.diagnosis.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.doctor.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (booking.cancelReason && booking.cancelReason.toLowerCase().includes(searchTerm.toLowerCase()))
    ) : 
    canceledBookings;

  // สถิติการยกเลิก
  const totalCanceled = canceledBookings.length;
  const canceledByUser = canceledBookings.filter(b => b.status === 'canceled-by-user').length;
  const canceledByAdmin = canceledBookings.filter(b => b.status === 'canceled-by-admin').length;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'canceled-by-user': return 'warning';
      case 'canceled-by-admin': return 'error';
      default: return 'default';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'canceled-by-user': return 'ยกเลิกโดยผู้ใช้';
      case 'canceled-by-admin': return 'ยกเลิกโดยแอดมิน';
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

  return (
    <Box>
      <Typography variant="h5" gutterBottom sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 3 }}>
        🚫 รายการผู้ป่วยยกเลิก
      </Typography>

      <Alert severity="info" sx={{ mb: 3, fontFamily: 'Kanit' }}>
        💡 <strong>หมายเหตุ:</strong> แสดงรายการผู้ป่วยที่ถูกยกเลิกการจองเตียง (ทั้งโดยผู้ใช้และแอดมิน)
      </Alert>

      {/* สถิติการยกเลิก */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Chip 
          label={`ทั้งหมด: ${totalCanceled} รายการ`} 
          color="primary" 
          icon={<ScheduleIcon />} 
          sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }} 
        />
        <Chip 
          label={`ยกเลิกโดยผู้ใช้: ${canceledByUser} รายการ`} 
          color="warning" 
          icon={<PersonIcon />} 
          sx={{ fontFamily: 'Kanit' }} 
        />
        <Chip 
          label={`ยกเลิกโดยแอดมิน: ${canceledByAdmin} รายการ`} 
          color="error" 
          icon={<CancelIcon />} 
          sx={{ fontFamily: 'Kanit' }} 
        />
      </Box>

      {/* ค้นหา */}
      <Paper elevation={2} sx={{ p: 2, mb: 3 }}>
        <TextField
          fullWidth
          placeholder="ค้นหาตามชื่อ, HN, การวินิจฉัย, แพทย์, หรือเหตุผลที่ยกเลิก..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (<InputAdornment position="start"><SearchIcon /></InputAdornment>),
            endAdornment: searchTerm && (<InputAdornment position="end"><IconButton onClick={clearSearch} size="small"><ClearIcon /></IconButton></InputAdornment>)
          }}
          sx={{ fontFamily: 'Kanit' }}
        />
      </Paper>

      {/* ตารางรายการยกเลิก */}
      {filteredBookings.length === 0 ? (
        <Alert severity="info" sx={{ fontFamily: 'Kanit' }}>
          {searchTerm ? 'ไม่พบข้อมูลที่ค้นหา' : 'ยังไม่มีรายการยกเลิก'}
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
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>เหตุผลที่ยกเลิก</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>วันที่ยกเลิก</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredBookings.map((booking) => (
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
                          color="secondary"
                          sx={{ fontFamily: 'Kanit' }}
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
                        sx={{ fontFamily: 'Kanit' }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CancelIcon fontSize="small" color="error" />
                        <Typography variant="body2" color="error">
                          {booking.cancelReason || 'ไม่ระบุเหตุผล'}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CalendarIcon fontSize="small" color="action" />
                        {formatDate(booking.createdAt)}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
};

export default CanceledPatientsTable;
