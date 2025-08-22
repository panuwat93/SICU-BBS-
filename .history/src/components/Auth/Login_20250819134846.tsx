import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  TextField,
  Button,
  Typography,
  Link,
  Alert,
  Card,
  CardContent,
  InputAdornment,
  IconButton
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';

const Login: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleTogglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const success = await login(username, password);
      if (success) {
        // รอให้ state อัปเดตก่อน navigate
        await new Promise(resolve => setTimeout(resolve, 200));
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
                🔐 เข้าสู่ระบบ
              </Typography>
              <Typography
                variant="body1"
                sx={{
                  fontFamily: 'Kanit',
                  color: '#666',
                  opacity: 0.8
                }}
              >
                ยินดีต้อนรับกลับสู่ระบบจองเตียง ICU
              </Typography>
            </Box>

            {/* Error Message */}
            {error && (
              <Alert severity="error" sx={{ mb: 3, fontFamily: 'Kanit' }}>
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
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

              {/* Password Field */}
              <TextField
                fullWidth
                label="รหัสผ่าน"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                sx={{ mb: 3 }}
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
                  background: 'linear-gradient(45deg, #4caf50 30%, #66bb6a 90%)',
                  boxShadow: '0 3px 5px 2px rgba(76, 175, 80, .3)',
                  '&:hover': {
                    background: 'linear-gradient(45deg, #388e3c 30%, #4caf50 90%)',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 4px 8px 2px rgba(76, 175, 80, .4)',
                  },
                  transition: 'all 0.3s ease'
                }}
              >
                {isSubmitting ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
              </Button>

              {/* Register Link */}
              <Box sx={{ textAlign: 'center', mt: 3 }}>
                <Typography variant="body2" sx={{ fontFamily: 'Kanit', color: '#666' }}>
                  ยังไม่มีบัญชี?{' '}
                  <Link
                    href="/register"
                    sx={{
                      fontFamily: 'Kanit',
                      fontWeight: 600,
                      textDecoration: 'none',
                      '&:hover': {
                        textDecoration: 'underline'
                      }
                    }}
                  >
                    สมัครสมาชิก
                  </Link>
                </Typography>
              </Box>

              {/* Test Data Info */}
              <Box sx={{ 
                mt: 4, 
                p: 3, 
                backgroundColor: 'rgba(25, 118, 210, 0.1)', 
                borderRadius: 2,
                border: '1px solid rgba(25, 118, 210, 0.2)'
              }}>
                <Typography 
                  variant="body2" 
                  align="center" 
                  sx={{ 
                    fontFamily: 'Kanit', 
                    color: '#1976d2',
                    fontWeight: 500
                  }}
                >
                  <strong>💡 หมายเหตุ:</strong> ระบบใช้ Firebase จริงแล้ว<br/>
                  สมัครสมาชิกใหม่เพื่อทดสอบระบบ<br/>
                  หรือใช้บัญชีที่สมัครไว้แล้ว
                </Typography>
              </Box>
            </form>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default Login;
