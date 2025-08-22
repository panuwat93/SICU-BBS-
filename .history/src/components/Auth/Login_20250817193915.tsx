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
  InputAdornment,
  IconButton
} from '@mui/material';
import {
  Visibility,
  VisibilityOff
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';

const Login: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // เพิ่ม state สำหรับ toggle password visibility
  const [showPassword, setShowPassword] = useState(false);
  
  const navigate = useNavigate();

  // ฟังก์ชัน toggle password visibility
  const handleTogglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // ตรวจสอบข้อมูลพื้นฐาน
    if (!username || !password) {
      setError('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      // ใช้ฟังก์ชัน login จาก AuthContext
      const success = await login(username, password);
      
      if (success) {
        // Login สำเร็จ - AuthContext จะจัดการ redirect ให้
        // ตรวจสอบ role เพื่อไปยังหน้าที่เหมาะสม
        const user = JSON.parse(localStorage.getItem('icu-user') || '{}');
        if (user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/user');
        }
      } else {
        setError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
      }
    } catch (error) {
      setError('เกิดข้อผิดพลาดในการเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSubmitting(false);
    }
  };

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
            เข้าสู่ระบบ ICU Booking
          </Typography>
          
          {error && (
            <Alert severity="error" sx={{ mb: 2, fontFamily: 'Kanit' }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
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
            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={isSubmitting}
              sx={{ mt: 3, mb: 2, py: 1.5, fontFamily: 'Kanit', fontSize: '1.1rem' }}
            >
              {isSubmitting ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
            </Button>
            
            <Box sx={{ textAlign: 'center' }}>
              <Link href="/register" variant="body2" sx={{ fontFamily: 'Kanit' }}>
                ยังไม่มีบัญชี? สมัครสมาชิก
              </Link>
            </Box>
          </Box>
        </Paper>

        {/* ข้อมูลสำหรับทดสอบ */}
        <Paper elevation={1} sx={{ p: 2, mt: 2, width: '100%', backgroundColor: '#f5f5f5' }}>
          <Typography variant="body2" align="center" sx={{ fontFamily: 'Kanit', color: '#666' }}>
            <strong>ข้อมูลสำหรับทดสอบ:</strong><br/>
            <strong>หมายเหตุ:</strong> ระบบใช้ Firebase จริงแล้ว<br/>
            สมัครสมาชิกใหม่เพื่อทดสอบระบบ<br/>
            หรือใช้บัญชีที่สมัครไว้แล้ว
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
};

export default Login;
