import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  IconButton
} from '@mui/material';
import {
  Close as CloseIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Info as InfoIcon
} from '@mui/icons-material';

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  message: string;
  type?: 'confirm' | 'warning' | 'success' | 'error' | 'info';
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  onClose?: () => void;
}

const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  open,
  title,
  message,
  type = 'confirm',
  confirmText = 'ยืนยัน',
  cancelText = 'ยกเลิก',
  onConfirm,
  onCancel,
  onClose
}) => {
  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      onCancel();
    }
  };

  const getTypeConfig = () => {
    switch (type) {
      case 'warning':
        return {
          icon: <WarningIcon sx={{ fontSize: 40, color: '#ff9800' }} />,
          backgroundColor: '#fff3e0',
          borderColor: '#ff9800',
          confirmColor: 'warning' as const
        };
      case 'success':
        return {
          icon: <CheckCircleIcon sx={{ fontSize: 40, color: '#4caf50' }} />,
          backgroundColor: '#e8f5e8',
          borderColor: '#4caf50',
          confirmColor: 'success' as const
        };
      case 'error':
        return {
          icon: <ErrorIcon sx={{ fontSize: 40, color: '#f44336' }} />,
          backgroundColor: '#ffebee',
          borderColor: '#f44336',
          confirmColor: 'error' as const
        };
      case 'info':
        return {
          icon: <InfoIcon sx={{ fontSize: 40, color: '#2196f3' }} />,
          backgroundColor: '#e3f2fd',
          borderColor: '#2196f3',
          confirmColor: 'info' as const
        };
      default: // confirm
        return {
          icon: <CheckCircleIcon sx={{ fontSize: 40, color: '#1976d2' }} />,
          backgroundColor: '#e3f2fd',
          borderColor: '#1976d2',
          confirmColor: 'primary' as const
        };
    }
  };

  const config = getTypeConfig();

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
          border: `2px solid ${config.borderColor}`,
          backgroundColor: config.backgroundColor
        }
      }}
    >
      <DialogTitle sx={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        fontFamily: 'Kanit',
        fontWeight: 'bold',
        color: '#333',
        pb: 1
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {config.icon}
          <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold' }}>
            {title}
          </Typography>
        </Box>
        <IconButton
          onClick={handleClose}
          size="small"
          sx={{ 
            color: '#666',
            '&:hover': { 
              backgroundColor: 'rgba(0,0,0,0.1)',
              color: '#333'
            }
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 2, pb: 3 }}>
        <Typography 
          variant="body1" 
          sx={{ 
            fontFamily: 'Kanit', 
            fontSize: '1.1rem',
            lineHeight: 1.6,
            color: '#555'
          }}
        >
          {message}
        </Typography>
      </DialogContent>

      <DialogActions sx={{ 
        p: 3, 
        gap: 2, 
        justifyContent: 'center',
        flexDirection: { xs: 'column', sm: 'row' }
      }}>
        <Button
          onClick={onCancel}
          variant="outlined"
          size="large"
          sx={{ 
            fontFamily: 'Kanit',
            fontWeight: 'bold',
            fontSize: '1rem',
            px: 4,
            py: 1.5,
            borderColor: '#666',
            color: '#666',
            '&:hover': {
              borderColor: '#333',
              backgroundColor: 'rgba(0,0,0,0.05)'
            }
          }}
        >
          {cancelText}
        </Button>
        <Button
          onClick={onConfirm}
          variant="contained"
          color={config.confirmColor}
          size="large"
          sx={{ 
            fontFamily: 'Kanit',
            fontWeight: 'bold',
            fontSize: '1rem',
            px: 4,
            py: 1.5,
            boxShadow: 3,
            '&:hover': {
              boxShadow: 6,
              transform: 'translateY(-2px)'
            }
          }}
        >
          {confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmationDialog;
