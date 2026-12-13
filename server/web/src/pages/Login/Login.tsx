import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoginForm } from './LoginForm';
import { VerifyOTP } from './VerifyOTP';

export const Login: React.FC = () => {
  const [email, setEmail] = useState<string | null>(null);
  const navigate = useNavigate();

  return email === null ? (
    <LoginForm onSuccess={setEmail} />
  ) : (
    <VerifyOTP email={email} onVerified={() => navigate('/dashboard')} onBack={() => setEmail(null)} />
  );
};
