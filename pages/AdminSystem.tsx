import React, { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Icons } from '../constants';

export const AdminSystem = () => {
  const { backupData, restoreData, resetSystem } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{type: 'success'|'error', text: string} | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
          await restoreData(file);
          setMessage({ type: 'success', text: 'Khôi phục dữ liệu thành công!' });
      } catch (err) {
          setMessage({ type: 'error', text: 'Lỗi khi khôi phục dữ liệu. File không hợp lệ.' });
      } finally {
          if (fileInputRef.current) fileInputRef.current.value = '';
      }
  };

  const handleReset = () => {
      if (window.confirm('CẢNH BÁO: Hành động này sẽ xóa toàn bộ dữ liệu người dùng, báo cáo và phản hồi đã tạo và quay về trạng thái mặc định ban đầu. Bạn có chắc chắn không?')) {
          resetSystem();
      }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Quản trị Hệ thống</h1>
        <p className="text-slate-500">Sao lưu, khôi phục và quản lý vòng đời dữ liệu.</p>
      </div>

      {message && (
          <div className={`p-4 rounded-lg border ${message.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
              {message.text}
          </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Backup Section */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <div className="bg-blue-50 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <Icons.Download className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Sao lưu Dữ liệu</h3>
              <p className="text-sm text-slate-500 mb-6">
                  Tải xuống toàn bộ dữ liệu người dùng, báo cáo và phản hồi dưới dạng file JSON. Sử dụng file này để khôi phục khi cần thiết.
              </p>
              <button 
                onClick={backupData}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2 px-4 rounded-lg font-medium transition flex items-center justify-center space-x-2"
              >
                  <Icons.Download className="w-4 h-4" />
                  <span>Tải xuống bản sao lưu</span>
              </button>
          </div>

          {/* Restore Section */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <div className="bg-green-50 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <Icons.Upload className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Khôi phục Dữ liệu</h3>
              <p className="text-sm text-slate-500 mb-6">
                  Tải lên file JSON đã sao lưu để khôi phục trạng thái hệ thống. Hành động này sẽ ghi đè dữ liệu hiện tại.
              </p>
              <div className="relative">
                  <input 
                    type="file"
                    accept=".json"
                    ref={fileInputRef}
                    onChange={handleUpload}
                    className="hidden"
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full bg-white border border-slate-300 hover:border-green-500 hover:text-green-600 text-slate-700 py-2 px-4 rounded-lg font-medium transition flex items-center justify-center space-x-2"
                  >
                      <Icons.Upload className="w-4 h-4" />
                      <span>Chọn file khôi phục</span>
                  </button>
              </div>
          </div>
      </div>

      {/* Danger Zone */}
      <div className="mt-8 pt-8 border-t border-slate-200">
           <h3 className="text-lg font-bold text-red-600 mb-4">Vùng Nguy hiểm</h3>
           <div className="bg-red-50 border border-red-100 p-6 rounded-xl flex items-center justify-between">
               <div>
                   <h4 className="font-bold text-red-900">Khôi phục Mặc định (Factory Reset)</h4>
                   <p className="text-sm text-red-700 mt-1">Xóa toàn bộ dữ liệu đã tạo và đưa hệ thống về trạng thái ban đầu (giống như khi mới cài đặt).</p>
               </div>
               <button 
                onClick={handleReset}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium text-sm"
               >
                   Reset Hệ thống
               </button>
           </div>
      </div>
    </div>
  );
};