import React, { useEffect } from 'react';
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
  useEffect(() => {
    // Initialize beds data in Firestore when app starts
    const initBeds = async () => {
      try {
        await initializeBeds();
      } catch (error) {
        console.error('Error initializing beds:', error);
      }
    };

    initBeds();
  }, []);

  return (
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
  );
}

export default App;
