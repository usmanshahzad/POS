'use client';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/hooks/useAuth';

export default function Providers({ children }) {
  return (
    <AuthProvider>
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#12121a',
            color: '#e8e8f0',
            border: '1px solid #1e1e2e',
            borderRadius: '12px',
            fontFamily: 'DM Sans, sans-serif',
            fontSize: '0.875rem',
          },
          success: { iconTheme: { primary: '#51cf66', secondary: '#0a0a0f' } },
          error:   { iconTheme: { primary: '#ff4d6d', secondary: '#0a0a0f' } },
        }}
      />
    </AuthProvider>
  );
}
