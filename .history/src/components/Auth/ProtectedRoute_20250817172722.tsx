import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ('admin' | 'user')[];
  redirectTo?: string;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  allowedRoles = ['admin', 'user'], 
  redirectTo = '/login' 
}) => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  // ถ้ายังไม่ได้ login ให้ไปหน้า login
  if (!isAuthenticated || !user) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  // ตรวจสอบ Role
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    // ถ้า Role ไม่ตรง ให้ redirect ไปหน้าที่เหมาะสม
    if (user.role === 'admin') {
      return <Navigate to="/admin" replace />;
    } else {
      return <Navigate to="/user" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
