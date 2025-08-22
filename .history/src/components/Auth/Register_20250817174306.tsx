import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Link,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  InputAdornment,
  IconButton,
  FormControlLabel,
  Radio,
  RadioGroup,
  FormLabel
} from '@mui/material';
import {
  Visibility,
  VisibilityOff
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';

// รายชื่อหน่วยงานสำหรับ User
const USER_WARD_OPTIONS = [
  'หอผู้ป่วยทดสอบ',
  'หอผู้ป่วยศัลยกรรมอุบัติเหตุ',
  'หอผู้ป่วยกุมารเวชกรรม',
  'หอผู้ป่วยศัลยกรรมชาย 1',
  'หอผู้ป่วยศัลยกรรมหญิง',
  'หอผู้ป่วยศัลยกรรมชาย 2',
  'หอผู้ป่วยศัลยกรรมกระดูกหญิง',
  'หอผู้ป่วยศัลยกรรมกระดูกชาย',
  'หอผู้ป่วยพิเศษ Premium',
  'หอผู้ป่วยโรคติดเชื้อ',
  'หอผู้ป่วยพิเศษ 5',
  'หอผู้ป่วยพิเศษ 4',
  'หอผู้ป่วยกึ่งวิกฤติอายุรกรรม',
  'หอผู้ป่วย ตา หู คอ จมูก',
  'ห้องผู้ป่วยหนักอายุรกรรม 2',
  'หออภิบาลผู้ป่วยวิกฤติโรคหัวใจ',
  'พิเศษ VIP',
  'หอผู้ป่วยอายุกรรมหญิง 1',
  'หอผู้ป่วยอายุกรรมหญิง 2',
  'หอผู้ป่วยนารีเวช',
  'หอผู้ป่วยหลังคลอด',
  'หอผู้ป่วยอายุกรรมชาย 1',
  'หอผู้ป่วยอายุกรรมชาย 2',
  'ห้องผู้หนักอายุรกรรม 1',
  'ไตเทียม',
  'ห้องผู้หนักศัลยกรรม 2',
  'NICU',
  'SNB',
  'ห้องคลอด',
  'OR',
  'OR minor',
  'ER'
];

// รายชื่อหน่วยงานสำหรับ Admin
const ADMIN_WARD_OPTIONS = [
  'ห้องผู้ป่วยหนักศัลยกรรม 1',
  'ห้องผู้ป่วยหนักศัลยกรรม 2'
];

const Register: React.FC = () => {
  const { register } = useAuth();
  const [username, setUsername] = useState('');
  const [ward, setWard] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // เพิ่ม state สำหรับ toggle password visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const navigate = useNavigate();

  // ฟังก์ชัน toggle password visibility
  const handleTogglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleToggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  // ฟังก์ชันเมื่อเปลี่ยนประเภทผู้ใช้
  const handleRoleChange = (newRole: 'user' | 'admin') => {
    setRole(newRole);
    setWard(''); // รีเซ็ตหน่วยงานเมื่อเปลี่ยนประเภทผู้ใช้
  };

  // ฟังก์ชันเมื่อเปลี่ยนหน่วยงาน
  const handleWardChange = (newWard: string) => {
    setWard(newWard);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // ตรวจสอบข้อมูล
    if (!username || !ward || !password || !confirmPassword) {
      setError('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }

    if (password !== confirmPassword) {
      setError('รหัสผ่านไม่ตรงกัน');
      return;
    }

    if (password.length < 6) {
      setError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      // เรียกใช้ฟังก์ชัน register จาก AuthContext
      // ใช้ ward แทน displayName
      const success = await register(username, ward, password, role);
      
      if (success) {
        setSuccess('สมัครสมาชิกสำเร็จ! กำลังไปยังหน้าเข้าสู่ระบบ...');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } else {
        setError('ชื่อผู้ใช้นี้มีอยู่ในระบบแล้ว กรุณาเลือกชื่อผู้ใช้อื่น');
      }
    } catch (error) {
      setError('เกิดข้อผิดพลาดในการสมัครสมาชิก กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSubmitting(false);
    }
  };

  // เลือกรายชื่อหน่วยงานตามประเภทผู้ใช้
  const currentWardOptions = role === 'admin' ? ADMIN_WARD_OPTIONS : USER_WARD_OPTIONS;

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper elevation={3} sx={{ p: 4, width: '100%' }}>
          <Typography component="h1" variant="h4" align="center" sx={{ mb: 3, fontFamily: 'Kanit' }}>
            สมัครสมาชิก ICU Booking
          </Typography>
          
          {error && (
            <Alert severity="error" sx={{ mb: 2, fontFamily: 'Kanit' }}>
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" sx={{ mb: 2, fontFamily: 'Kanit' }}>
              {success}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
            <Grid container spacing={2}>
              {/* ประเภทผู้ใช้ - อยู่บนสุด */}
              <Grid item xs={12}>
                <FormControl component="fieldset" fullWidth sx={{ mb: 2 }}>
                  <FormLabel component="legend" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 1 }}>
                    ประเภทผู้ใช้ *
                  </FormLabel>
                  <RadioGroup
                    row
                    value={role}
                    onChange={(e) => handleRoleChange(e.target.value as 'user' | 'admin')}
                    sx={{ fontFamily: 'Kanit' }}
                  >
                    <FormControlLabel
                      value="user"
                      control={<Radio />}
                      label={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <span>👤</span>
                          <span>ผู้ใช้งาน (User) - จองเตียง ดูสถานะ</span>
                        </Box>
                      }
                      sx={{ fontFamily: 'Kanit' }}
                    />
                    <FormControlLabel
                      value="admin"
                      control={<Radio />}
                      label={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <span>🔧</span>
                          <span>ผู้ดูแลระบบ (Admin) - จัดการเตียง จัดการคิว</span>
                        </Box>
                      }
                      sx={{ fontFamily: 'Kanit' }}
                    />
                  </RadioGroup>
                </FormControl>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label="ชื่อผู้ใช้"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoFocus
                  sx={{ fontFamily: 'Kanit' }}
                />
              </Grid>
              
              <Grid item xs={12}>
                <FormControl fullWidth margin="normal" required>
                  <InputLabel sx={{ fontFamily: 'Kanit' }}>ชื่อหน่วยงาน</InputLabel>
                  <Select
                    value={ward}
                    label="ชื่อหน่วยงาน"
                    onChange={(e) => handleWardChange(e.target.value)}
                    sx={{ fontFamily: 'Kanit' }}
                  >
                    {currentWardOptions.map((wardName, index) => (
                      <MenuItem key={index} value={wardName} sx={{ fontFamily: 'Kanit' }}>
                        {wardName}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label="รหัสผ่าน"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label="toggle password visibility"
                          onClick={handleTogglePasswordVisibility}
                          edge="end"
                          sx={{ fontFamily: 'Kanit' }}
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{ fontFamily: 'Kanit' }}
                />
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label="ยืนยันรหัสผ่าน"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label="toggle confirm password visibility"
                          onClick={handleToggleConfirmPasswordVisibility}
                          edge="end"
                          sx={{ fontFamily: 'Kanit' }}
                        >
                          {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{ fontFamily: 'Kanit' }}
                />
              </Grid>
            </Grid>

            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={isSubmitting}
              sx={{ mt: 3, mb: 2, py: 1.5, fontFamily: 'Kanit', fontSize: '1.1rem' }}
            >
              {isSubmitting ? 'กำลังสมัครสมาชิก...' : 'สมัครสมาชิก'}
            </Button>
            
            <Box sx={{ textAlign: 'center' }}>
              <Link href="/login" variant="body2" sx={{ fontFamily: 'Kanit' }}>
                มีบัญชีอยู่แล้ว? เข้าสู่ระบบ
              </Link>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default Register;
