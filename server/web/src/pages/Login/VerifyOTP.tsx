import React, { useState, useRef, useEffect } from 'react';
import { HiShieldCheck, HiClock } from 'react-icons/hi';

interface VerifyOTPProps {
  onVerified: () => void;
}

export const VerifyOTP: React.FC<VerifyOTPProps> = ({ onVerified }) => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) return;
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.some(digit => !digit)) return;
    
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      onVerified();
    }, 1500);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-bg-primary-dark relative overflow-hidden flex items-center justify-center">
      {/* Blockchain Background Animation */}
      <div className="absolute inset-0 opacity-10">
        <div className="blockchain-nodes">
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 bg-text-accent animate-pulse"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 2}s`
              }}
            />
          ))}
        </div>
        <svg className="absolute inset-0 w-full h-full">
          {Array.from({ length: 15 }).map((_, i) => (
            <line
              key={i}
              x1={`${Math.random() * 100}%`}
              y1={`${Math.random() * 100}%`}
              x2={`${Math.random() * 100}%`}
              y2={`${Math.random() * 100}%`}
              stroke="currentColor"
              strokeWidth="1"
              className="text-text-accent opacity-20 animate-pulse"
              style={{ animationDelay: `${Math.random() * 2}s` }}
            />
          ))}
        </svg>
      </div>

      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-bg-secondary border border-gray-700 mb-4">
            <HiShieldCheck className="w-8 h-8 text-text-accent" />
          </div>
          <h1 className="font-display text-2xl font-bold text-text-primary mb-2">
            Verify Access Code
          </h1>
          <p className="text-text-secondary text-sm">
            Enter the 6-digit code sent to your registered email
          </p>
        </div>

        <div className="bg-bg-secondary border border-gray-700 p-6 shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex justify-center space-x-3">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { inputRefs.current[index] = el; }}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-12 h-12 text-center text-xl font-mono bg-bg-secondary-dark border border-gray-600 text-text-primary focus:outline-none focus:border-text-accent focus:ring-1 focus:ring-text-accent transition-all duration-200"
                />
              ))}
            </div>

            <div className="text-center space-y-3">
              <div className="flex items-center justify-center space-x-2 text-text-muted text-sm">
                <HiClock className="w-4 h-4" />
                <span>Code expires in:</span>
                <span className="text-text-warning font-mono font-medium">{formatTime(timeLeft)}</span>
              </div>
              <button
                type="button"
                className="text-text-accent hover:text-purple-400 text-sm transition-colors transform hover:scale-105 active:scale-95"
              >
                Resend code
              </button>
            </div>

            <button
              type="submit"
              disabled={isLoading || otp.some(digit => !digit)}
              className="w-full py-3 bg-bg-primary hover:bg-bg-primary-dark text-text-primary font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-text-primary border-t-transparent animate-spin" />
              ) : (
                'Verify & Continue'
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-700 text-center">
            <p className="text-text-muted text-xs">
              Multi-factor authentication ensures maximum security
            </p>
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-text-muted">
          <p>© 2024 BlockExam Chain. All rights reserved.</p>
          <p className="mt-1">Secured by blockchain technology</p>
        </div>
      </div>
    </div>
  );
};