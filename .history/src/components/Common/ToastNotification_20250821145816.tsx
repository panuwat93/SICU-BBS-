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
      anchorOrigin={{ vertical: 'center', horizontal: 'center' }}
      sx={{
        position: 'fixed',
        top: '50% !important',
        left: '50% !important',
        transform: 'translate(-50%, -50%) !important',
        zIndex: 99999,
        '& .MuiSnackbar-root': {
          top: '50% !important',
          left: '50% !important',
          transform: 'translate(-50%, -50%) !important'
        }
      }}
      style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 99999
      }}
    >
      <Alert
        onClose={onClose}
        severity={getSeverity()}
        variant="filled"
        sx={{
          width: '100%',
          minWidth: '600px',
          maxWidth: '800px',
          borderRadius: '16px',
          boxShadow: '0 12px 48px rgba(0,0,0,0.2)',
          padding: '24px',
          '& .MuiAlert-icon': {
            fontSize: '36px'
          }
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {getIcon()}
          <Box>
            <AlertTitle sx={{ fontWeight: 'bold', fontSize: '24px', mb: 1 }}>
              {title}
            </AlertTitle>
            <Typography variant="body1" sx={{ opacity: 0.9, fontSize: '18px' }}>
              {message}
            </Typography>
          </Box>
        </Box>
      </Alert>
    </Snackbar>
  );
};

export default ToastNotification;
