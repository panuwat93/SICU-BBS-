import React, { ReactNode } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Container, Box } from '@mui/material';
import Header from './Header';
import { useAuth } from '../../contexts/AuthContext';

interface LayoutProps {
  children?: ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  // ถ้ายังไม่ได้ login ให้ redirect ไปหน้า login
  if (!isAuthenticated) {
    return null; // ProtectedRoute จะจัดการ redirect ให้
  }

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      <Header />
      <Container maxWidth="xl" sx={{ py: 3 }}>
        {children || <Outlet />}
      </Container>
    </Box>
  );
};

export default Layout;
