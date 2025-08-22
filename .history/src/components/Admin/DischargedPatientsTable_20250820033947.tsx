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
  IconButton
} from '@mui/material';
import {
  Search as SearchIcon,
  Clear as ClearIcon,
  Person as PersonIcon,
  Bed as BedIcon,
  CalendarToday as CalendarIcon,
  LocationOn as LocationIcon
} from '@mui/icons-material';
import { onDischargedPatientsChange } from '../../firebase/bedService';
import { DischargedPatient } from '../../types';

const DischargedPatientsTable: React.FC = () => {
  const [dischargedPatients, setDischargedPatients] = useState<DischargedPatient[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredPatients, setFilteredPatients] = useState<DischargedPatient[]>([]);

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
  }, [searchTerm, dischargedPatients]);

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
                {filteredPatients.map((patient) => (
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
        </Paper>
      )}
    </Box>
  );
};

export default DischargedPatientsTable;
