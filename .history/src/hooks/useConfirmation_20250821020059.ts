import { useState, useCallback } from 'react';

interface ConfirmationOptions {
  title?: string;
  message: string;
  type?: 'confirm' | 'warning' | 'success' | 'error' | 'info';
  confirmText?: string;
  cancelText?: string;
}

interface ConfirmationState {
  open: boolean;
  title: string;
  message: string;
  type: 'confirm' | 'warning' | 'success' | 'error' | 'info';
  confirmText: string;
  cancelText: string;
  onConfirm: (() => void) | null;
}

export const useConfirmation = () => {
  const [state, setState] = useState<ConfirmationState>({
    open: false,
    title: 'ยืนยันการดำเนินการ',
    message: '',
    type: 'confirm',
    confirmText: 'ยืนยัน',
    cancelText: 'ยกเลิก',
    onConfirm: null
  });

  const confirm = useCallback((options: ConfirmationOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setState({
        open: true,
        title: options.title || 'ยืนยันการดำเนินการ',
        message: options.message,
        type: options.type || 'confirm',
        confirmText: options.confirmText || 'ยืนยัน',
        cancelText: options.cancelText || 'ยกเลิก',
        onConfirm: () => {
          setState(prev => ({ ...prev, open: false }));
          resolve(true);
        }
      });
    });
  }, []);

  const handleCancel = useCallback(() => {
    setState(prev => ({ ...prev, open: false }));
  }, []);

  const handleClose = useCallback(() => {
    setState(prev => ({ ...prev, open: false }));
  }, []);

  return {
    ...state,
    confirm,
    onCancel: handleCancel,
    onClose: handleClose
  };
};
