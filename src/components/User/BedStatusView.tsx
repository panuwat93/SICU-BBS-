import React from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Chip,
  Card,
  CardContent,
  Divider
} from '@mui/material';
import {
  Bed as BedIcon,
  Person as PersonIcon,
  Schedule as ScheduleIcon
} from '@mui/icons-material';
import { useBedContext } from '../../contexts/BedContext';

const BedStatusView: React.FC = () => {
  const { beds } = useBedContext();

  const getBedTypeColor = (bedType: 'SICU1' | 'SICU2') => {
    return bedType === 'SICU1' ? '#1976d2' : '#9c27b0';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'occupied':
        return '#f44336';
      case 'reserved':
        return '#ff9800';
      case 'empty':
        return '#4caf50';
      default:
        return '#757575';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'occupied':
        return 'มีผู้ป่วย';
      case 'reserved':
        return 'จองแล้ว';
      case 'empty':
        return 'ว่าง';
      default:
        return 'ไม่ทราบสถานะ';
    }
  };

  const getBedsByType = (bedType: 'SICU1' | 'SICU2') => {
    return beds.filter(bed => bed.bedType === bedType);
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 3, fontFamily: 'Kanit', fontWeight: 'bold' }}>
        🏥 สถานะเตียงทั้งหมด
      </Typography>

      {/* SICU1 Section */}
      <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
        <Typography 
          variant="h6" 
          sx={{ 
            fontFamily: 'Kanit', 
            fontWeight: 'bold', 
            mb: 2,
            color: getBedTypeColor('SICU1')
          }}
        >
          🏥 SICU1 - หอผู้ป่วยหนักศัลยกรรม 1
        </Typography>
        
        <Grid container spacing={2}>
          {getBedsByType('SICU1').map((bed) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={bed.id}>
              <Card 
                elevation={2}
                sx={{
                  height: '100%',
                  border: `2px solid ${getStatusColor(bed.status)}`,
                  borderRadius: 2,
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: 4
                  }
                }}
              >
                <CardContent sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
                  {/* Bed Header */}
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontFamily: 'Kanit', 
                        fontWeight: 'bold',
                        color: getBedTypeColor('SICU1')
                      }}
                    >
                      {bed.bedCard}
                    </Typography>
                    <Chip
                      label={getStatusText(bed.status)}
                      size="small"
                      sx={{
                        backgroundColor: getStatusColor(bed.status),
                        color: 'white',
                        fontFamily: 'Kanit',
                        fontWeight: 'bold'
                      }}
                    />
                  </Box>

                  <Divider sx={{ mb: 2 }} />

                  {/* Bed Content */}
                  {bed.status === 'empty' ? (
                    <Box sx={{ textAlign: 'center', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Box>
                        <BedIcon sx={{ fontSize: 40, color: '#4caf50', mb: 1 }} />
                        <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                          เตียงว่าง
                        </Typography>
                      </Box>
                    </Box>
                  ) : (
                    <Box sx={{ flex: 1 }}>
                      {/* Patient Info */}
                      <Box sx={{ mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                          <PersonIcon sx={{ fontSize: 16, color: '#666', mr: 1 }} />
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                            {bed.patientName || 'ไม่ระบุ'}
                          </Typography>
                        </Box>
                        
                        <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', ml: 3 }}>
                          HN: {bed.hn || 'ไม่ระบุ'}
                        </Typography>
                      </Box>

                      {/* Diagnosis */}
                      {bed.diagnosis && (
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                            การวินิจฉัย:
                          </Typography>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', ml: 2 }}>
                            {bed.diagnosis}
                          </Typography>
                        </Box>
                      )}

                      {/* Doctor */}
                      {bed.doctor && (
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                            แพทย์:
                          </Typography>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', ml: 2 }}>
                            {bed.doctor}
                          </Typography>
                        </Box>
                      )}

                      {/* Ward */}
                      {bed.ward && (
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                            วอร์ด:
                          </Typography>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', ml: 2 }}>
                            {bed.ward}
                          </Typography>
                        </Box>
                      )}

                      {/* Bed-in Time */}
                      {bed.patientBedInTime && (
                        <Box sx={{ mb: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                            <ScheduleIcon sx={{ fontSize: 16, color: '#666', mr: 1 }} />
                            <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                              เวลาลงเตียง:
                            </Typography>
                          </Box>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', ml: 3 }}>
                            {new Date(bed.patientBedInTime).toLocaleString('th-TH')}
                          </Typography>
                        </Box>
                      )}

                      {/* Reason for ICU */}
                      {bed.reason && (
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                            เหตุผลที่ต้องเข้า ICU:
                          </Typography>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', ml: 2 }}>
                            {bed.reason}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* SICU2 Section */}
      <Paper elevation={2} sx={{ p: 3 }}>
        <Typography 
          variant="h6" 
          sx={{ 
            fontFamily: 'Kanit', 
            fontWeight: 'bold', 
            mb: 2,
            color: getBedTypeColor('SICU2')
          }}
        >
          🏥 SICU2 - หอผู้ป่วยหนักศัลยกรรม 2
        </Typography>
        
        <Grid container spacing={2}>
          {getBedsByType('SICU2').map((bed) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={bed.id}>
              <Card 
                elevation={2}
                sx={{
                  height: '100%',
                  border: `2px solid ${getStatusColor(bed.status)}`,
                  borderRadius: 2,
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: 4
                  }
                }}
              >
                <CardContent sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
                  {/* Bed Header */}
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontFamily: 'Kanit', 
                        fontWeight: 'bold',
                        color: getBedTypeColor('SICU2')
                      }}
                    >
                      {bed.bedCard}
                    </Typography>
                    <Chip
                      label={getStatusText(bed.status)}
                      size="small"
                      sx={{
                        backgroundColor: getStatusColor(bed.status),
                        color: 'white',
                        fontFamily: 'Kanit',
                        fontWeight: 'bold'
                      }}
                    />
                  </Box>

                  <Divider sx={{ mb: 2 }} />

                  {/* Bed Content */}
                  {bed.status === 'empty' ? (
                    <Box sx={{ textAlign: 'center', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Box>
                        <BedIcon sx={{ fontSize: 40, color: '#4caf50', mb: 1 }} />
                        <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                          เตียงว่าง
                        </Typography>
                      </Box>
                    </Box>
                  ) : (
                    <Box sx={{ flex: 1 }}>
                      {/* Patient Info */}
                      <Box sx={{ mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                          <PersonIcon sx={{ fontSize: 16, color: '#666', mr: 1 }} />
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                            {bed.patientName || 'ไม่ระบุ'}
                          </Typography>
                        </Box>
                        
                        <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', ml: 3 }}>
                          HN: {bed.hn || 'ไม่ระบุ'}
                        </Typography>
                      </Box>

                      {/* Diagnosis */}
                      {bed.diagnosis && (
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                            การวินิจฉัย:
                          </Typography>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', ml: 2 }}>
                            {bed.diagnosis}
                          </Typography>
                        </Box>
                      )}

                      {/* Doctor */}
                      {bed.doctor && (
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                            แพทย์:
                          </Typography>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', ml: 2 }}>
                            {bed.doctor}
                          </Typography>
                        </Box>
                      )}

                      {/* Ward */}
                      {bed.ward && (
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                            วอร์ด:
                          </Typography>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', ml: 2 }}>
                            {bed.ward}
                          </Typography>
                        </Box>
                      )}

                      {/* Bed-in Time */}
                      {bed.patientBedInTime && (
                        <Box sx={{ mb: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                            <ScheduleIcon sx={{ fontSize: 16, color: '#666', mr: 1 }} />
                            <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
                              เวลาลงเตียง:
                            </Typography>
                          </Box>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', ml: 3 }}>
                            {new Date(bed.patientBedInTime).toLocaleString('th-TH')}
                          </Typography>
                        </Box>
                      )}

                      {/* Reason for ICU */}
                      {bed.reason && (
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                            เหตุผลที่ต้องเข้า ICU:
                          </Typography>
                          <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666', ml: 2 }}>
                            {bed.reason}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Paper>
    </Box>
  );
};

export default BedStatusView;

