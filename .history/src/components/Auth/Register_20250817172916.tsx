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
  Grid
} from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';

const Register: React.FC = () => {
  const { register } = useAuth();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // ตรวจสอบข้อมูล
    if (!username || !displayName || !password || !confirmPassword) {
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
      const success = await register(username, displayName, password, role);
      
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
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label="ชื่อ-นามสกุล"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  sx={{ fontFamily: 'Kanit' }}
                />
              </Grid>

              <Grid item xs={12}>
                <FormControl fullWidth margin="normal" required>
                  <InputLabel sx={{ fontFamily: 'Kanit' }}>ประเภทผู้ใช้</InputLabel>
                  <Select
                    value={role}
                    label="ประเภทผู้ใช้"
                    onChange={(e) => setRole(e.target.value as 'user' | 'admin')}
                    sx={{ fontFamily: 'Kanit' }}
                  >
                    <MenuItem value="user" sx={{ fontFamily: 'Kanit' }}>
                      👤 ผู้ใช้งาน (User) - จองเตียง ดูสถานะ
                    </MenuItem>
                    <MenuItem value="admin" sx={{ fontFamily: 'Kanit' }}>
                      🔧 ผู้ดูแลระบบ (Admin) - จัดการเตียง จัดการคิว
                    </MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label="รหัสผ่าน"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  sx={{ fontFamily: 'Kanit' }}
                />
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label="ยืนยันรหัสผ่าน"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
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
