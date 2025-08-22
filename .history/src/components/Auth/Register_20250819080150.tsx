import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Container, Paper, TextField, Button, Typography, Link, Alert,
  FormControl, InputLabel, Select, MenuItem, Grid, InputAdornment, IconButton,
  FormControlLabel, Radio, RadioGroup, FormLabel, Card, CardContent
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';

// ตัวเลือกหน่วยงานสำหรับ User
const USER_WARD_OPTIONS = [
  'ห้องผู้ป่วยหนักศัลยกรรม 1', 'ห้องผู้ป่วยหนักศัลยกรรม 2', 'ห้องผู้ป่วยหนักศัลยกรรม 3',
  'ห้องผู้ป่วยหนักศัลยกรรม 4', 'ห้องผู้ป่วยหนักศัลยกรรม 5', 'ห้องผู้ป่วยหนักศัลยกรรม 6',
  'ห้องผู้ป่วยหนักศัลยกรรม 7', 'ห้องผู้ป่วยหนักศัลยกรรม 8', 'ห้องผู้ป่วยหนักศัลยกรรม 9',
  'ห้องผู้ป่วยหนักศัลยกรรม 10', 'ห้องผู้ป่วยหนักศัลยกรรม 11', 'ห้องผู้ป่วยหนักศัลยกรรม 12',
  'ห้องผู้ป่วยหนักศัลยกรรม 13', 'ห้องผู้ป่วยหนักศัลยกรรม 14', 'ห้องผู้ป่วยหนักศัลยกรรม 15',
  'ห้องผู้ป่วยหนักศัลยกรรม 16', 'ห้องผู้ป่วยหนักศัลยกรรม 17', 'ห้องผู้ป่วยหนักศัลยกรรม 18',
  'ห้องผู้ป่วยหนักศัลยกรรม 19', 'ห้องผู้ป่วยหนักศัลยกรรม 20', 'ห้องผู้ป่วยหนักศัลยกรรม 21',
  'ห้องผู้ป่วยหนักศัลยกรรม 22', 'ห้องผู้ป่วยหนักศัลยกรรม 23', 'ห้องผู้ป่วยหนักศัลยกรรม 24',
  'ห้องผู้ป่วยหนักศัลยกรรม 25', 'ห้องผู้ป่วยหนักศัลยกรรม 26', 'ห้องผู้ป่วยหนักศัลยกรรม 27',
  'ห้องผู้ป่วยหนักศัลยกรรม 28', 'ห้องผู้ป่วยหนักศัลยกรรม 29', 'ห้องผู้ป่วยหนักศัลยกรรม 30',
  'ห้องผู้ป่วยหนักศัลยกรรม 31', 'ห้องผู้ป่วยหนักศัลยกรรม 32'
];

// ตัวเลือกหน่วยงานสำหรับ Admin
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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();

  const handleTogglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleToggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  const handleRoleChange = (newRole: 'user' | 'admin') => {
    setRole(newRole);
    setWard(''); // รีเซ็ตหน่วยงานเมื่อเปลี่ยน role
  };

  const handleWardChange = (newWard: string) => {
    setWard(newWard);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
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
    setSuccess('');

    try {
      const success = await register(username, ward, password, role);
      if (success) {
        setSuccess('สมัครสมาชิกสำเร็จ! กำลังไปยังหน้าเข้าสู่ระบบ...');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } else {
        setError('เกิดข้อผิดพลาดในการสมัครสมาชิก');
      }
    } catch (error) {
      setError('เกิดข้อผิดพลาดในการสมัครสมาชิก');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentWardOptions = role === 'admin' ? ADMIN_WARD_OPTIONS : USER_WARD_OPTIONS;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        py: 4,
        px: 2
      }}
    >
      <Container maxWidth="sm">
        <Card
          sx={{
            borderRadius: 3,
            boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
            backdropFilter: 'blur(10px)',
            backgroundColor: 'rgba(255,255,255,0.95)',
            border: '1px solid rgba(255,255,255,0.2)'
          }}
        >
          <CardContent sx={{ p: 4 }}>
            {/* Header */}
            <Box sx={{ textAlign: 'center', mb: 4 }}>
              <Typography
                variant="h4"
                component="h1"
                sx={{
                  fontFamily: 'Kanit',
                  fontWeight: 'bold',
                  color: '#1976d2',
                  mb: 1
                }}
              >
                📝 สมัครสมาชิก
              </Typography>
              <Typography
                variant="body1"
                sx={{
                  fontFamily: 'Kanit',
                  color: '#666',
                  opacity: 0.8
                }}
              >
                เข้าร่วมระบบจองเตียง ICU
              </Typography>
            </Box>

            {/* Error/Success Messages */}
            {error && (
              <Alert severity="error" sx={{ mb: 3, fontFamily: 'Kanit' }}>
                {error}
              </Alert>
            )}
            {success && (
              <Alert severity="success" sx={{ mb: 3, fontFamily: 'Kanit' }}>
                {success}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              {/* User Type Selection */}
              <FormControl component="fieldset" sx={{ mb: 3, width: '100%' }}>
                <FormLabel component="legend" sx={{ fontFamily: 'Kanit', fontWeight: 600, color: '#333' }}>
                  ประเภทผู้ใช้
                </FormLabel>
                <RadioGroup
                  row
                  value={role}
                  onChange={(e) => handleRoleChange(e.target.value as 'user' | 'admin')}
                  sx={{ justifyContent: 'center' }}
                >
                  <FormControlLabel
                    value="user"
                    control={<Radio color="primary" />}
                    label={
                      <Typography sx={{ fontFamily: 'Kanit', color: '#333' }}>
                        👤 ผู้ใช้งาน
                      </Typography>
                    }
                  />
                  <FormControlLabel
                    value="admin"
                    control={<Radio color="primary" />}
                    label={
                      <Typography sx={{ fontFamily: 'Kanit', color: '#333' }}>
                        👨‍⚕️ ผู้ดูแลระบบ
                      </Typography>
                    }
                  />
                </RadioGroup>
              </FormControl>

              {/* Username Field */}
              <TextField
                fullWidth
                label="ชื่อผู้ใช้"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                sx={{ mb: 3 }}
                InputProps={{
                  style: { fontFamily: 'Kanit' }
                }}
                InputLabelProps={{
                  style: { fontFamily: 'Kanit' }
                }}
              />

              {/* Ward Selection */}
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel sx={{ fontFamily: 'Kanit' }}>ชื่อหน่วยงาน</InputLabel>
                <Select
                  value={ward}
                  onChange={(e) => handleWardChange(e.target.value)}
                  label="ชื่อหน่วยงาน"
                  sx={{ fontFamily: 'Kanit' }}
                >
                  {currentWardOptions.map((wardOption) => (
                    <MenuItem key={wardOption} value={wardOption} sx={{ fontFamily: 'Kanit' }}>
                      {wardOption}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* Password Fields */}
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="รหัสผ่าน"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    InputProps={{
                      style: { fontFamily: 'Kanit' },
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={handleTogglePasswordVisibility}
                            edge="end"
                          >
                            {showPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      )
                    }}
                    InputLabelProps={{
                      style: { fontFamily: 'Kanit' }
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="ยืนยันรหัสผ่าน"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    InputProps={{
                      style: { fontFamily: 'Kanit' },
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={handleToggleConfirmPasswordVisibility}
                            edge="end"
                          >
                            {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      )
                    }}
                    InputLabelProps={{
                      style: { fontFamily: 'Kanit' }
                    }}
                  />
                </Grid>
              </Grid>

              {/* Submit Button */}
              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={isSubmitting}
                sx={{
                  py: 1.5,
                  fontSize: '1.1rem',
                  fontFamily: 'Kanit',
                  fontWeight: 600,
                  borderRadius: 2,
                  background: 'linear-gradient(45deg, #1976d2 30%, #42a5f5 90%)',
                  boxShadow: '0 3px 5px 2px rgba(25, 118, 210, .3)',
                  '&:hover': {
                    background: 'linear-gradient(45deg, #1565c0 30%, #1976d2 90%)',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 4px 8px 2px rgba(25, 118, 210, .4)',
                  },
                  transition: 'all 0.3s ease'
                }}
              >
                {isSubmitting ? 'กำลังสมัครสมาชิก...' : 'สมัครสมาชิก'}
              </Button>

              {/* Login Link */}
              <Box sx={{ textAlign: 'center', mt: 3 }}>
                <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                  มีบัญชีอยู่แล้ว?{' '}
                  <Link
                    href="/login"
                    sx={{
                      fontFamily: 'Kanit',
                      fontWeight: 600,
                      textDecoration: 'none',
                      '&:hover': {
                        textDecoration: 'underline'
                      }
                    }}
                  >
                    เข้าสู่ระบบ
                  </Link>
                </Typography>
              </Box>
            </form>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default Register;
