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
    const iconStyle = { fontSize: '28px', color: 'white' };
    switch (type) {
      case 'success':
        return <CheckCircle sx={iconStyle} />;
      case 'info':
        return <Info sx={iconStyle} />;
      case 'warning':
        return <Warning sx={iconStyle} />;
      case 'error':
        return <Error sx={iconStyle} />;
      default:
        return <Info sx={iconStyle} />;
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
         icon={false}
         sx={{
           width: '100%',
           minWidth: '600px',
           maxWidth: '800px',
           borderRadius: '16px',
           boxShadow: '0 12px 48px rgba(0,0,0,0.2)',
           padding: '24px',
           '& .MuiAlert-icon': {
             display: 'none !important'
           },
           '& .MuiAlert-iconWrapper': {
             display: 'none !important'
           }
         }}
       >
                 <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
           <Box sx={{ 
             display: 'flex', 
             alignItems: 'center', 
             justifyContent: 'center',
             width: '48px',
             height: '48px',
             borderRadius: '50%',
             backgroundColor: 'rgba(255,255,255,0.2)',
             mr: 1
           }}>
             {getIcon()}
           </Box>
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
