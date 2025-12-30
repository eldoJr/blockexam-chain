import React, { useState } from 'react';
import { HiMail, HiLockClosed, HiEye, HiEyeOff } from 'react-icons/hi';
import logo from '../../assets/logo.svg';

interface LoginFormProps {
  onSuccess: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    
    setIsLoading(true);
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      onSuccess();
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-bg-primary-dark relative overflow-hidden flex items-center justify-center">
      {/* Blockchain Background Animation */}
      <div className="absolute inset-0 opacity-10">
        <div className="blockchain-nodes">
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 bg-text-accent rounded-full animate-pulse"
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

      {/* Login Form */}
      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <img src={logo} alt="BlockExam Chain" className="h-16 w-auto" />
          </div>
          <p className="text-text-secondary text-sm">
            Secure Institutional Access Portal
          </p>
        </div>

        <div className="bg-bg-secondary border border-gray-700 p-6 shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div className="relative">
                <HiMail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-muted w-5 h-5" />
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-bg-secondary-dark border border-gray-600 text-text-primary placeholder-text-muted focus:outline-none focus:border-text-accent focus:ring-1 focus:ring-text-accent transition-all duration-200"
                  required
                />
              </div>

              <div className="relative">
                <HiLockClosed className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-muted w-5 h-5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-3 bg-bg-secondary-dark border border-gray-600 text-text-primary placeholder-text-muted focus:outline-none focus:border-text-accent focus:ring-1 focus:ring-text-accent transition-all duration-200"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
                >
                  {showPassword ? <HiEyeOff className="w-5 h-5" /> : <HiEye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center text-text-secondary cursor-pointer">
                <input 
                  type="checkbox" 
                  className="mr-2 w-4 h-4 text-text-accent bg-bg-secondary-dark border-gray-600 focus:ring-text-accent focus:ring-2" 
                />
                Remember me
              </label>
              <a href="#" className="text-text-accent hover:text-purple-400 transition-colors">
                Forgot password?
              </a>
            </div>

            <button
              type="submit"
              disabled={isLoading || !email || !password}
              className="w-full py-3 bg-bg-primary hover:bg-bg-primary-dark text-text-primary font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-text-primary border-t-transparent animate-spin" />
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-700 text-center">
            <p className="text-text-muted text-sm">
              Institutional access only. Unauthorized access is prohibited.
            </p>
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-text-muted">
          <p>© {new Date().getFullYear()} TechMoz. All rights reserved.</p>
          <p className="mt-1">Secured by blockchain technology</p>
        </div>
      </div>
    </div>
  );
};