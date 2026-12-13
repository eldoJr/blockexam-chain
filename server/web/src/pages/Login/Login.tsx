import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { LoginForm } from './LoginForm';
import { VerifyOTP } from './VerifyOTP';

export interface Challenge {
  challengeId: string;
  expiresAt: string;
  emailHint: string;
  devCode?: string;
}

/** Two steps: password, then the one-time code. Credentials live only in memory until the code is verified. */
export const Login: React.FC = () => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/dashboard';
  const [creds, setCreds] = useState<{ email: string; password: string } | null>(null);
  const [challenge, setChallenge] = useState<Challenge | null>(null);

  if (user && !challenge) return <Navigate to={from} replace />;

  const signIn = async (email: string, password: string) => {
    const ch = await api.login(email, password);
    setCreds({ email, password });
    setChallenge(ch);
  };

  if (!challenge || !creds) return <LoginForm onSubmit={signIn} />;

  return (
    <VerifyOTP
      challenge={challenge}
      onVerify={async (code) => {
        const res = await api.verify(challenge.challengeId, code);
        setCreds(null);
        setUser(res.user);
        navigate(from, { replace: true });
      }}
      onResend={async () => setChallenge(await api.login(creds.email, creds.password))}
      onBack={() => {
        setChallenge(null);
        setCreds(null);
      }}
    />
  );
};
