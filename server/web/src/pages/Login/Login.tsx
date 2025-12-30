import React, { useState } from 'react';
import { LoginForm } from './LoginForm';
import { VerifyOTP } from './VerifyOTP';
import { useNavigate } from 'react-router-dom';

type LoginStep = 'login' | 'verify-otp';

export const Login: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<LoginStep>('login');
  const navigate = useNavigate();

  const handleLoginSuccess = () => {
    setCurrentStep('verify-otp');
  };

  const handleOTPVerified = () => {
    navigate('/dashboard');
  };

  switch (currentStep) {
    case 'login':
      return <LoginForm onSuccess={handleLoginSuccess} />;
    case 'verify-otp':
      return <VerifyOTP onVerified={handleOTPVerified} />;
    default:
      return null;
  }
};