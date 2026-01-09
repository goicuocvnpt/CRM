
import React, { useState } from 'react';
import { useNavigate, useLocation } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';
import { Icons } from '../constants';
import { UserRole } from '../types';

export const Login = () => {
  const [step, setStep] = useState<'LOGIN' | '2FA'>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login, verify2FA, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from?.pathname;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    const loggedInUser = await login(email, password);
    
    setIsLoading(false);

    if (loggedInUser) {
        if (loggedInUser.isTwoFactorEnabled) {
            setStep('2FA');
        } else {
            const target = from || (loggedInUser.role === UserRole.ADMIN ? '/admin' : '/');
            navigate(target, { replace: true });
        }
    } else {
        setError('Đăng nhập thất bại. Vui lòng kiểm tra Email/Mật khẩu hoặc quyền truy cập.');
    }
  };

  const handle2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const success = await verify2FA(code);
      if (success) {
        if (from) {
             navigate(from, { replace: true });
        } else {
             if (user?.role === UserRole.ADMIN) {
                 navigate('/admin', { replace: true });
             } else {
                 navigate('/', { replace: true });
             }
        }
      } else {
        setError('Mã xác thực không đúng.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 px-4">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
        <div className="text-center mb-8">
            <div className="mx-auto w-12 h-12 bg-brand-500 rounded-lg flex items-center justify-center mb-4 text-white">
                {step === 'LOGIN' ? <Icons.ShieldCheck /> : <Icons.Lock />}
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
                {step === 'LOGIN' ? 'VNPT CRM Secure Login' : 'Xác Thực 2 Lớp'}
            </h2>
            <p className="text-slate-500 mt-2 text-sm">
                {step === 'LOGIN' ? 'Đăng nhập bằng tài khoản doanh nghiệp' : 'Nhập mã từ ứng dụng xác thực'}
            </p>
        </div>

        {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-lg mb-6 flex items-center">
                <Icons.ShieldCheck className="w-4 h-4 mr-2" />
                {error}
            </div>
        )}

        {step === 'LOGIN' ? (
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input 
                type="email" 
                required 
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@vnpt.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu</label>
              <input 
                type="password" 
                required 
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <button 
                type="submit" 
                disabled={isLoading}
                className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-2.5 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-brand-200"
            >
                {isLoading ? 'Đang kết nối Server...' : 'Đăng nhập'}
            </button>
          </form>
        ) : (
          <form onSubmit={handle2FA} className="space-y-5">
             <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mã OTP</label>
              <input 
                type="text" 
                required 
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition text-center tracking-[0.5em] text-xl font-mono"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="000000"
                maxLength={6}
                autoFocus
              />
            </div>
            <button 
                type="submit" 
                disabled={isLoading}
                className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-2.5 rounded-lg transition-all disabled:opacity-50"
            >
                {isLoading ? 'Đang kiểm tra...' : 'Xác minh'}
            </button>
             <button 
                type="button" 
                onClick={() => setStep('LOGIN')}
                className="w-full text-slate-500 text-sm hover:text-slate-800"
            >
                Quay lại
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
