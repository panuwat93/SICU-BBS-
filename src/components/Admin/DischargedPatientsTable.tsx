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
  Button
} from '@mui/material';
import {
  Search as SearchIcon,
  Clear as ClearIcon,
  Person as PersonIcon,
  Bed as BedIcon,
  CalendarToday as CalendarIcon,
  LocationOn as LocationIcon,
  FirstPage as FirstPageIcon,
  KeyboardArrowLeft as KeyboardArrowLeftIcon,
  KeyboardArrowRight as KeyboardArrowRightIcon,
  LastPage as LastPageIcon
} from '@mui/icons-material';
import { onDischargedPatientsChange } from '../../firebase/bedService';
import { DischargedPatient } from '../../types';

const DischargedPatientsTable: React.FC = () => {
  const [dischargedPatients, setDischargedPatients] = useState<DischargedPatient[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredPatients, setFilteredPatients] = useState<DischargedPatient[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  // จำนวนรายการต่อหน้า
  const ITEMS_PER_PAGE = 5;

  useEffect(() => {
    // Real-time listener สำหรับข้อมูลผู้ป่วยที่จำหน่ายแล้ว
    const unsubscribe = onDischargedPatientsChange((patients) => {
      setDischargedPatients(patients);
      setFilteredPatients(patients);
    });

    return () => unsubscribe();
  }, []);

  // ฟิลเตอร์ข้อมูลตามคำค้นหา
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredPatients(dischargedPatients);
      return;
    }

    const filtered = dischargedPatients.filter(patient => 
      patient.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.hn.includes(searchTerm) ||
      patient.diagnosis.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.doctor.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredPatients(filtered);
    setCurrentPage(1); // Reset หน้าเมื่อค้นหา
  }, [searchTerm, dischargedPatients]);

  // คำนวณ Pagination
  const totalPages = Math.ceil(filteredPatients.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentPatients = filteredPatients.slice(startIndex, endIndex);

  // ฟังก์ชันเปลี่ยนหน้า
  const goToFirstPage = () => setCurrentPage(1);
  const goToPreviousPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));
  const goToNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const goToLastPage = () => setCurrentPage(totalPages);

  const getDischargeTypeColor = (type: string) => {
    switch (type) {
      case 'transfer': return 'info';
      case 'discharge': return 'success';
      case 'dead': return 'error';
      default: return 'default';
    }
  };

  const getDischargeTypeText = (type: string) => {
    switch (type) {
      case 'transfer': return 'ย้ายออก';
      case 'discharge': return 'จำหน่าย';
      case 'dead': return 'เสียชีวิต';
      default: return type;
    }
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

  const clearSearch = () => {
    setSearchTerm('');
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 3 }}>
        📋 ผู้ป่วยที่จำหน่ายแล้ว
      </Typography>

      {/* Statistics */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Chip
          label={`ทั้งหมด: ${dischargedPatients.length} คน`}
          color="primary"
          icon={<PersonIcon />}
          sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}
        />
        <Chip
          label={`ย้ายออก: ${dischargedPatients.filter(p => p.dischargeType === 'transfer').length} คน`}
          color="info"
          sx={{ fontFamily: 'Kanit' }}
        />
        <Chip
          label={`จำหน่าย: ${dischargedPatients.filter(p => p.dischargeType === 'discharge').length} คน`}
          color="success"
          sx={{ fontFamily: 'Kanit' }}
        />
        <Chip
          label={`เสียชีวิต: ${dischargedPatients.filter(p => p.dischargeType === 'dead').length} คน`}
          color="error"
          sx={{ fontFamily: 'Kanit' }}
        />
      </Box>

      {/* Search Bar */}
      <Paper elevation={2} sx={{ p: 2, mb: 3 }}>
        <TextField
          fullWidth
          placeholder="ค้นหาตามชื่อ, HN, การวินิจฉัย, หรือแพทย์..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
            endAdornment: searchTerm && (
              <InputAdornment position="end">
                <IconButton onClick={clearSearch} size="small">
                  <ClearIcon />
                </IconButton>
              </InputAdornment>
            )
          }}
          sx={{ fontFamily: 'Kanit' }}
        />
      </Paper>

      {filteredPatients.length === 0 ? (
        <Alert severity="info" sx={{ fontFamily: 'Kanit' }}>
          {searchTerm ? 'ไม่พบข้อมูลที่ค้นหา' : 'ยังไม่มีผู้ป่วยที่จำหน่ายแล้ว'}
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
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>เตียง</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>วันที่จำหน่าย</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>จำหน่ายโดย</TableCell>
                  <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>รายละเอียด</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {currentPatients.map((patient) => (
                  <TableRow key={patient.id} hover>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <PersonIcon color="primary" />
                        {patient.patientName}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                      {patient.hn}
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{patient.diagnosis}</TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>{patient.doctor}</TableCell>
                    <TableCell>
                      <Chip
                        label={patient.bedCard}
                        icon={<BedIcon />}
                        size="small"
                        color="secondary"
                        sx={{ fontFamily: 'Kanit' }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CalendarIcon fontSize="small" color="action" />
                        {formatDate(patient.dischargeDate)}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={getDischargeTypeText(patient.dischargeType)}
                        color={getDischargeTypeColor(patient.dischargeType)}
                        size="small"
                        sx={{ fontFamily: 'Kanit' }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'Kanit' }}>
                      <Box>
                        <Typography variant="body2" color="textSecondary">
                          จำหน่ายโดย: {patient.dischargedBy}
                        </Typography>
                        {patient.dischargeType === 'transfer' && patient.transferDepartment && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                            <LocationIcon fontSize="small" color="action" />
                            <Typography variant="caption" color="textSecondary">
                              ย้ายไป: {patient.transferDepartment}
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Pagination */}
          {totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
              <Button
                onClick={goToFirstPage}
                disabled={currentPage === 1}
                startIcon={<FirstPageIcon />}
                sx={{ mr: 1 }}
              >
                หน้าแรก
              </Button>
              <Button
                onClick={goToPreviousPage}
                disabled={currentPage === 1}
                startIcon={<KeyboardArrowLeftIcon />}
                sx={{ mr: 1 }}
              >
                ก่อนหน้า
              </Button>
              <Typography variant="body2" sx={{ mr: 1 }}>
                หน้า {currentPage} จาก {totalPages}
              </Typography>
              <Button
                onClick={goToNextPage}
                disabled={currentPage === totalPages}
                endIcon={<KeyboardArrowRightIcon />}
                sx={{ mr: 1 }}
              >
                ถัดไป
              </Button>
              <Button
                onClick={goToLastPage}
                disabled={currentPage === totalPages}
                endIcon={<LastPageIcon />}
              >
                หน้าสุดท้าย
              </Button>
            </Box>
          )}
        </Paper>
      )}
    </Box>
  );
};

export default DischargedPatientsTable;
