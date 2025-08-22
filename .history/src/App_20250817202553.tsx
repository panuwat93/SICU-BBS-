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
import { BedProvider } from './contexts/BedContext';
import { AuthProvider } from './contexts/AuthContext';
import { initializeBeds } from './firebase/bedService';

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
            <Router>
              <Routes>
                {/* Public Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                
                {/* Protected Routes */}
                <Route path="/" element={<Layout />}>
                  <Route index element={<Home />} />
                  
                  {/* Admin Only Routes */}
                  <Route 
                    path="/admin" 
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <AdminDashboard />
                      </ProtectedRoute>
                    } 
                  />
                  
                  {/* User Only Routes */}
                  <Route 
                    path="/user" 
                    element={
                      <ProtectedRoute allowedRoles={['user']}>
                        <UserDashboard />
                      </ProtectedRoute>
                    } 
                  />
                  
                  {/* Dashboard - Accessible by both roles */}
                  <Route 
                    path="/dashboard" 
                    element={
                      <ProtectedRoute allowedRoles={['admin', 'user']}>
                        <Dashboard />
                      </ProtectedRoute>
                    } 
                  />
                </Route>
              </Routes>
            </Router>
          </BedProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
