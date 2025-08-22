import { useState } from 'react';

interface UseConfirmationReturn {
  isOpen: boolean;
  message: string;
  onConfirm: (() => void) | null;
  openConfirmation: (message: string, onConfirm: () => void) => void;
  closeConfirmation: () => void;
}

export const useConfirmation = (): UseConfirmationReturn => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [onConfirm, setOnConfirm] = useState<(() => void) | null>(null);

  const openConfirmation = (message: string, onConfirm: () => void) => {
    setMessage(message);
    setOnConfirm(() => onConfirm);
    setIsOpen(true);
  };

  const closeConfirmation = () => {
    setIsOpen(false);
    setMessage('');
    setOnConfirm(null);
  };

  return {
    isOpen,
    message,
    onConfirm,
    openConfirmation,
    closeConfirmation
  };
};
