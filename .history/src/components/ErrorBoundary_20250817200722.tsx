import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Box, Typography, Button, Paper, Container } from '@mui/material';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <Container maxWidth="md">
          <Box sx={{ mt: 8, textAlign: 'center' }}>
            <Paper elevation={3} sx={{ p: 4 }}>
              <Typography variant="h4" color="error" sx={{ mb: 2, fontFamily: 'Kanit' }}>
                🚨 เกิดข้อผิดพลาดในระบบ
              </Typography>
              
              <Typography variant="body1" sx={{ mb: 3, fontFamily: 'Kanit' }}>
                ระบบเกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง
              </Typography>

              {this.state.error && (
                <Box sx={{ mb: 3, textAlign: 'left', backgroundColor: '#f5f5f5', p: 2, borderRadius: 1 }}>
                  <Typography variant="h6" sx={{ fontFamily: 'Kanit', mb: 1 }}>
                    รายละเอียดข้อผิดพลาด:
                  </Typography>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', color: '#d32f2f' }}>
                    {this.state.error.message}
                  </Typography>
                </Box>
              )}

              <Button 
                variant="contained" 
                onClick={this.handleReload}
                sx={{ fontFamily: 'Kanit' }}
              >
                🔄 โหลดหน้าใหม่
              </Button>
            </Paper>
          </Box>
        </Container>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
