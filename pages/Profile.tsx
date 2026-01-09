
import React, { useState, useRef, useEffect } from 'react';
import QRious from 'qrious';
import { useAuth } from '../context/AuthContext';
import { Icons } from '../constants';
import * as OTPAuth from 'otpauth';

export const Profile = () => {
  const { user, updateUser, changeUserPassword, generate2FASecret, enable2FA } = useAuth();
  
  const [name, setName] = useState(user?.name || '');
  const [isNameSaved, setIsNameSaved] = useState(false);

  // Password State
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passMessage, setPassMessage] = useState({ type: '', text: '' });
  const [isPassLoading, setIsPassLoading] = useState(false);

  // 2FA State
  const [is2FASetupOpen, setIs2FASetupOpen] = useState(false);
  const [tempSecret, setTempSecret] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [twoFaMessage, setTwoFaMessage] = useState({ type: '', text: '' });
  const qrRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (user) setName(user.name);
  }, [user]);

  useEffect(() => {
    if (is2FASetupOpen && user && qrRef.current) {
        const { secret, uri } = generate2FASecret(user.email);
        setTempSecret(secret);
        new QRious({ element: qrRef.current, value: uri, size: 200 });
    }
  }, [is2FASetupOpen, user]);

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (user) {
        updateUser(user.id, { name });
        setIsNameSaved(true);
        setTimeout(() => setIsNameSaved(false), 3000);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMessage({ type: '', text: '' });

    if (!user) return;
    if (!currentPass) {
        setPassMessage({ type: 'error', text: 'Vui lòng nhập mật khẩu hiện tại.' });
        return;
    }
    if (newPass.length < 6) {
        setPassMessage({ type: 'error', text: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
        return;
    }
    if (newPass !== confirmPass) {
        setPassMessage({ type: 'error', text: 'Mật khẩu xác nhận không khớp.' });
        return;
    }

    setIsPassLoading(true);
    try {
        await changeUserPassword(currentPass, newPass);
        setPassMessage({ type: 'success', text: 'Đổi mật khẩu thành công!' });
        setCurrentPass('');
        setNewPass('');
        setConfirmPass('');
    } catch (err: any) {
        setPassMessage({ type: 'error', text: err.message || 'Lỗi đổi mật khẩu.' });
    } finally {
        setIsPassLoading(false);
    }
  };

  const handleVerifyAndEnable2FA = (e: React.FormEvent) => {
      e.preventDefault();
      const totp = new OTPAuth.TOTP({
            algorithm: 'SHA1',
            digits: 6,
            period: 30,
            secret: OTPAuth.Secret.fromBase32(tempSecret)
      });
      const delta = totp.validate({ token: verifyCode, window: 1 });
      if (delta !== null) {
          enable2FA(tempSecret);
          setIs2FASetupOpen(false);
          setTwoFaMessage({ type: 'success', text: 'Đã kích hoạt bảo mật 2 lớp.' });
      } else {
          setTwoFaMessage({ type: 'error', text: 'Mã xác thực không đúng.' });
      }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-10">
      
      {user && !user.isTwoFactorEnabled && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-md shadow-sm animate-pulse">
            <div className="flex">
              <div className="flex-shrink-0"><Icons.Lock className="h-5 w-5 text-red-500" /></div>
              <div className="ml-3">
                <p className="text-sm text-red-700 font-bold">Yêu cầu bảo mật</p>
                <p className="text-sm text-red-600 mt-1">Vui lòng kích hoạt 2FA bên dưới để bảo vệ tài khoản doanh nghiệp.</p>
              </div>
            </div>
          </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-slate-900">Cài đặt tài khoản</h1>
        <p className="text-slate-500">Quản lý thông tin và bảo mật.</p>
      </div>

       {/* 2FA Section */}
       <div className={`p-6 rounded-xl shadow-sm border ${!user?.isTwoFactorEnabled ? 'bg-white border-brand-200 ring-2 ring-brand-500' : 'bg-white border-slate-200'}`}>
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
                <Icons.ShieldCheck className={`w-5 h-5 mr-2 ${!user?.isTwoFactorEnabled ? 'text-brand-600' : 'text-slate-500'}`} />
                Xác thực 2 lớp (2FA)
            </h3>
            
            {twoFaMessage.text && (
                <div className={`mb-4 p-3 rounded-md text-sm ${twoFaMessage.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>{twoFaMessage.text}</div>
            )}

            {user?.isTwoFactorEnabled ? (
                <div className="flex items-center justify-between bg-green-50 p-4 rounded-lg border border-green-100">
                    <div className="flex items-center space-x-3">
                        <div className="bg-green-500 p-2 rounded-full text-white"><Icons.ShieldCheck className="w-6 h-6" /></div>
                        <div>
                            <p className="font-bold text-green-800">Đã kích hoạt</p>
                            <p className="text-sm text-green-600">Tài khoản được bảo vệ an toàn.</p>
                        </div>
                    </div>
                    <button className="text-sm text-slate-400 cursor-not-allowed" disabled>Liên hệ Admin để tắt</button>
                </div>
            ) : (
                <div>
                     {!is2FASetupOpen ? (
                        <div className="flex items-center justify-between">
                             <p className="text-sm text-slate-600">Dùng Google Authenticator để quét mã.</p>
                             <button onClick={() => { setIs2FASetupOpen(true); setTwoFaMessage({type: '', text: ''}); }} className="bg-slate-800 text-white py-2 px-4 rounded-md text-sm">Thiết lập</button>
                        </div>
                     ) : (
                         <div className="border border-slate-200 rounded-lg p-6 bg-slate-50 grid grid-cols-1 md:grid-cols-2 gap-8">
                             <div className="flex flex-col items-center border-r border-slate-200 pr-8">
                                 <canvas ref={qrRef} className="rounded-lg shadow-sm bg-white p-2 mb-4" />
                                 <div className="bg-slate-100 p-2 rounded text-sm font-mono text-center select-all w-full break-all">{tempSecret}</div>
                             </div>
                             <div className="flex flex-col justify-center space-y-4">
                                 <h4 className="font-bold text-slate-800">Nhập mã xác nhận</h4>
                                 <form onSubmit={handleVerifyAndEnable2FA} className="space-y-3">
                                     <input value={verifyCode} onChange={e => setVerifyCode(e.target.value)} placeholder="000000" className="w-full text-center text-xl tracking-widest font-mono p-2 border border-slate-300 rounded focus:ring-2 focus:ring-brand-500" maxLength={6} />
                                     <div className="flex space-x-3">
                                         <button type="submit" className="flex-1 bg-brand-600 text-white py-2 rounded">Kích hoạt</button>
                                         <button type="button" onClick={() => setIs2FASetupOpen(false)} className="px-4 py-2 bg-white border rounded">Hủy</button>
                                     </div>
                                 </form>
                             </div>
                         </div>
                     )}
                </div>
            )}
       </div>

      {/* Info Card */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center"><Icons.Settings className="w-5 h-5 mr-2 text-slate-500" /> Thông tin</h3>
        <form onSubmit={handleUpdateProfile} className="space-y-4 max-w-md">
            <div>
                <label className="block text-sm font-medium text-slate-700">Email</label>
                <input disabled className="w-full bg-slate-100 border rounded p-2 text-sm text-slate-500" value={user?.email || ''} />
            </div>
            <div>
                <label className="block text-sm font-medium text-slate-700">Tên hiển thị</label>
                <input required className="w-full border rounded p-2 text-sm" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex items-center">
                <button type="submit" className="bg-brand-600 text-white py-2 px-4 rounded text-sm">Lưu</button>
                {isNameSaved && <span className="ml-3 text-sm text-green-600">Đã lưu!</span>}
            </div>
        </form>
      </div>

      {/* Password Card */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center"><Icons.Lock className="w-5 h-5 mr-2 text-slate-500" /> Đổi mật khẩu</h3>
        <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
             {passMessage.text && (<div className={`p-3 rounded text-sm ${passMessage.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>{passMessage.text}</div>)}
            <p className="text-xs text-slate-500 italic">Để bảo mật, vui lòng nhập mật khẩu hiện tại trước khi thay đổi.</p>
            
            {/* CURRENT PASSWORD FIELD */}
            <div>
                <label className="block text-sm font-medium text-slate-700">Mật khẩu hiện tại <span className="text-red-500">*</span></label>
                <input type="password" required className="w-full border rounded p-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" value={currentPass} onChange={(e) => setCurrentPass(e.target.value)} />
            </div>

            <div className="border-t border-slate-100 my-2"></div>

            <div>
                <label className="block text-sm font-medium text-slate-700">Mật khẩu mới</label>
                <input type="password" required minLength={6} className="w-full border rounded p-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" value={newPass} onChange={(e) => setNewPass(e.target.value)} />
            </div>
            <div>
                <label className="block text-sm font-medium text-slate-700">Xác nhận mật khẩu mới</label>
                <input type="password" required minLength={6} className="w-full border rounded p-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} />
            </div>
            <button type="submit" disabled={isPassLoading} className="bg-slate-800 hover:bg-slate-900 text-white py-2 px-4 rounded text-sm disabled:opacity-50 transition">
                {isPassLoading ? 'Đang xác thực...' : 'Cập nhật mật khẩu'}
            </button>
        </form>
      </div>
    </div>
  );
};
