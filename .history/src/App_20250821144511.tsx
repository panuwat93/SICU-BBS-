import React, { useEffect, useState } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import AdminDashboard from './components/Admin/AdminDashboard';
import UserDashboard from './components/User/UserDashboard';
import Dashboard from './components/Dashboard/Dashboard';
import Home from './components/Home/Home';
import Layout from './components/Layout/Layout';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import FeaturesSection from './components/FeaturesSection';

import { BedProvider } from './contexts/BedContext';
import { AuthProvider } from './contexts/AuthContext';
import { BookingProvider } from './contexts/BookingContext';

import { initializeBeds } from './firebase/bedService';
import { requestNotificationPermission } from './utils/notificationUtils';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#4caf50',
    },
    warning: {
      main: '#ff9800',
    },
    error: {
      main: '#f44336',
    },
  },
  typography: {
    fontFamily: 'Kanit, sans-serif',
  },
});

// หน้าแรกสำหรับผู้ไม่ได้ล็อกอิน
const LandingPage: React.FC = () => {
  return (
    <div style={{ 
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      fontFamily: 'Kanit, sans-serif',
      color: 'white'
    }}>
      <div style={{ textAlign: 'center', maxWidth: '600px', padding: '20px' }}>
        <div style={{ marginBottom: '2rem' }}>
          <img 
            src="/logo512.png" 
            alt="BBS SICU Logo" 
            style={{ 
              width: '189px', 
              height: '189px',
              borderRadius: '16px',
              marginBottom: '1rem'
            }} 
          />
        </div>
        <h1 style={{ fontSize: '3rem', marginBottom: '1rem', textShadow: '2px 2px 4px rgba(0,0,0,0.3)' }}>
          SICU BBS APPLICATION
        </h1>
        <p style={{ fontSize: '1.2rem', marginBottom: '2rem', opacity: 0.9 }}>
          ระบบจองเตียง ICU ศัลยกรรม โรงพยาบาลสมุทรปราการ
        </p>
        
        <div style={{ 
          display: 'flex', 
          gap: '20px', 
          justifyContent: 'center',
          flexWrap: 'wrap'
        }}>
          <a 
            href="/login" 
            style={{
              padding: '15px 30px',
              fontSize: '1.1rem',
              backgroundColor: '#4caf50',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '8px',
              boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
              transition: 'all 0.3s ease'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 12px rgba(0,0,0,0.3)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';
            }}
          >
            🔐 เข้าสู่ระบบ
          </a>
          
          <a 
            href="/register" 
            style={{
              padding: '15px 30px',
              fontSize: '1.1rem',
              backgroundColor: '#1976d2',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '8px',
              boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
              transition: 'all 0.3s ease'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 12px rgba(0,0,0,0.3)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';
            }}
          >
            📝 สมัครสมาชิก
          </a>
        </div>
      </div>
      
      {/* ใช้ FeaturesSection component ใหม่ */}
      <div style={{ width: '100%', maxWidth: '1200px', marginTop: '3rem' }}>
        <FeaturesSection />
      </div>
    </div>
  );
};

function App() {
  const [isInitializing, setIsInitializing] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    // Initialize beds data in Firestore when app starts
    const initBeds = async () => {
      try {
        setIsInitializing(true);
        setInitError(null);
        console.log('Initializing beds... (attempt:', retryCount + 1, ')');
        await initializeBeds();
        console.log('Beds initialized successfully');
      } catch (error) {
        console.error('Error initializing beds:', error);
        setInitError('ไม่สามารถเชื่อมต่อฐานข้อมูลได้');
      } finally {
        setIsInitializing(false);
      }
    };

    initBeds();
  }, [retryCount]);

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
  };

  // Show loading state while initializing
  if (isInitializing) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          height: '100vh',
          fontFamily: 'Kanit'
        }}>
          <div style={{ textAlign: 'center' }}>
            <h2>🔄 กำลังโหลดระบบ...</h2>
            <p>กรุณารอสักครู่</p>
            <p style={{ fontSize: '14px', color: '#666' }}>
              กำลังเชื่อมต่อฐานข้อมูล (ครั้งที่ {retryCount + 1})
            </p>
          </div>
        </div>
      </ThemeProvider>
    );
  }

  // Show error state if initialization failed
  if (initError) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          height: '100vh',
          fontFamily: 'Kanit'
        }}>
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ color: '#d32f2f' }}>🚨 เกิดข้อผิดพลาด</h2>
            <p>{initError}</p>
            <p style={{ fontSize: '14px', color: '#666', marginBottom: '20px' }}>
              ข้อผิดพลาดนี้อาจเกิดจาก:
            </p>
            <ul style={{ textAlign: 'left', display: 'inline-block', marginBottom: '20px' }}>
              <li>การเชื่อมต่ออินเทอร์เน็ต</li>
              <li>Firebase Rules ที่เข้มงวดเกินไป</li>
              <li>การตั้งค่า Firebase ที่ไม่ถูกต้อง</li>
            </ul>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button 
                onClick={handleRetry} 
                style={{ 
                  padding: '10px 20px', 
                  fontSize: '16px', 
                  backgroundColor: '#1976d2', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                🔄 ลองใหม่
              </button>
              <button 
                onClick={() => window.location.reload()} 
                style={{ 
                  padding: '10px 20px', 
                  fontSize: '16px', 
                  backgroundColor: '#4caf50', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                🚀 โหลดหน้าใหม่
              </button>
            </div>
          </div>
        </div>
      </ThemeProvider>
    );
  }

  return (
    <ErrorBoundary>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AuthProvider>
          <BedProvider>
            <BookingProvider>
              <Router>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  
                  {/* Landing Page (Public) */}
                  <Route path="/" element={<LandingPage />} />
                  
                  {/* Protected Routes with Layout */}
                  <Route path="/dashboard" element={<Layout />}>
                    <Route index element={
                      <ProtectedRoute allowedRoles={['admin', 'user']}>
                        <Home />
                      </ProtectedRoute>
                    } />
                  </Route>
                  
                  {/* Admin Only Routes */}
                  <Route 
                    path="/admin" 
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <Layout>
                          <AdminDashboard />
                        </Layout>
                      </ProtectedRoute>
                    } 
                  />
                  
                  {/* User Only Routes */}
                  <Route 
                    path="/user" 
                    element={
                      <ProtectedRoute allowedRoles={['user']}>
                        <Layout>
                          <UserDashboard />
                        </Layout>
                      </ProtectedRoute>
                    } 
                  />
                </Routes>
              </Router>
            </BookingProvider>
          </BedProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

function App() {
  useEffect(() => {
    // ขออนุญาตการแจ้งเตือนเมื่อเปิดแอพ
    requestNotificationPermission();
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AuthProvider>
          <BedProvider>
            <BookingProvider>
              <Router>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  
                  {/* Landing Page (Public) */}
                  <Route path="/" element={<LandingPage />} />
                  
                  {/* Protected Routes with Layout */}
                  <Route path="/dashboard" element={<Layout />}>
                    <Route index element={
                      <ProtectedRoute allowedRoles={['admin', 'user']}>
                        <Home />
                      </ProtectedRoute>
                    } />
                  </Route>
                  
                  {/* Admin Only Routes */}
                  <Route 
                    path="/admin" 
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <Layout>
                          <AdminDashboard />
                        </Layout>
                      </ProtectedRoute>
                    } 
                  />
                  
                  {/* User Only Routes */}
                  <Route 
                    path="/user" 
                    element={
                      <ProtectedRoute allowedRoles={['user']}>
                        <Layout>
                          <UserDashboard />
                        </Layout>
                      </ProtectedRoute>
                    } 
                  />
                </Routes>
              </Router>
            </BookingProvider>
          </BedProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
