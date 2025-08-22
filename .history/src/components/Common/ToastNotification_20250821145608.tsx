import React from 'react';
import { Snackbar, Alert, AlertTitle, Box, Typography } from '@mui/material';
import { CheckCircle, Info, Warning, Error } from '@mui/icons-material';

interface ToastNotificationProps {
  open: boolean;
  onClose: () => void;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  message: string;
  autoHideDuration?: number;
}

const ToastNotification: React.FC<ToastNotificationProps> = ({
  open,
  onClose,
  type,
  title,
  message,
  autoHideDuration = 6000
}) => {
  console.log('🎯 ToastNotification: render with props:', { open, type, title, message });
  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle />;
      case 'info':
        return <Info />;
      case 'warning':
        return <Warning />;
      case 'error':
        return <Error />;
      default:
        return <Info />;
    }
  };

  const getSeverity = () => {
    switch (type) {
      case 'success':
        return 'success';
      case 'info':
        return 'info';
      case 'warning':
        return 'warning';
      case 'error':
        return 'error';
      default:
        return 'info';
    }
  };

  return (
    <Snackbar
      open={open}
      autoHideDuration={autoHideDuration}
      onClose={onClose}
      anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      sx={{
        position: 'fixed',
        top: '20px !important',
        left: '50% !important',
        transform: 'translateX(-50%) !important',
        zIndex: 99999,
        '& .MuiSnackbar-root': {
          top: '20px !important'
        }
      }}
      style={{
        position: 'fixed',
        top: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 99999
      }}
    >
      <Alert
        onClose={onClose}
        severity={getSeverity()}
        variant="filled"
        sx={{
          width: '100%',
          minWidth: '400px',
          maxWidth: '600px',
          borderRadius: '12px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
          '& .MuiAlert-icon': {
            fontSize: '28px'
          }
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {getIcon()}
          <Box>
            <AlertTitle sx={{ fontWeight: 'bold', fontSize: '16px', mb: 0.5 }}>
              {title}
            </AlertTitle>
            <Typography variant="body2" sx={{ opacity: 0.9 }}>
              {message}
            </Typography>
          </Box>
        </Box>
      </Alert>
    </Snackbar>
  );
};

export default ToastNotification;
