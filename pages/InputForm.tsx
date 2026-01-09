
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { FeedbackData } from '../types';
import { sanitizeInput } from '../utils/security';

export const InputForm = () => {
  const { user, feedback, addFeedback } = useAuth();
  const [category, setCategory] = useState('Kinh doanh');
  const [content, setContent] = useState('');
  const [message, setMessage] = useState('');
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    // SECURITY: Sanitize input to prevent Stored XSS
    const cleanContent = sanitizeInput(content);
    const cleanCategory = sanitizeInput(category);

    const newEntry: FeedbackData = {
        id: Math.random().toString(36).substr(2, 9),
        date: new Date().toISOString().split('T')[0],
        category: cleanCategory,
        content: cleanContent,
        status: 'Pending',
        submittedBy: user?.email || 'Unknown'
    };

    addFeedback(newEntry);
    setContent('');
    setMessage('Dữ liệu đã được gửi thành công.');
    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
       <div>
        <h1 className="text-2xl font-bold text-slate-900">Nhập liệu & Phản hồi</h1>
        <p className="text-slate-500">Gửi dữ liệu vận hành hoặc phản hồi thị trường trực tiếp vào cơ sở dữ liệu trung tâm.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Input Form */}
        <div className="md:col-span-1">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 sticky top-6">
                <h3 className="font-bold text-slate-900 mb-4">Tạo mới</h3>
                {message && <div className="mb-4 p-2 bg-green-50 text-green-700 text-sm rounded">{message}</div>}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Danh mục</label>
                        <select 
                            className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-brand-500 outline-none"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                        >
                            <option>Kinh doanh</option>
                            <option>Nhân sự</option>
                            <option>Logistics</option>
                            <option>CNTT (IT)</option>
                            <option>Thị trường</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Chi tiết</label>
                        <textarea 
                            rows={5}
                            required
                            className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-brand-500 outline-none"
                            placeholder="Nhập dữ liệu hoặc quan sát..."
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                        />
                    </div>
                    <button type="submit" className="w-full bg-brand-600 hover:bg-brand-700 text-white py-2 rounded-md font-medium transition">
                        Gửi Dữ Liệu
                    </button>
                </form>
            </div>
        </div>

        {/* List View */}
        <div className="md:col-span-2 space-y-4">
             <h3 className="font-bold text-slate-900">Nội dung gửi gần đây</h3>
             {feedback.length === 0 ? (
                 <p className="text-slate-400 italic">Chưa có dữ liệu nào.</p>
             ) : (
                 feedback.map((item) => (
                     <div key={item.id} className="bg-white p-4 rounded-lg border border-slate-200 hover:border-brand-300 transition">
                         <div className="flex justify-between items-start mb-2">
                             <span className="text-xs font-bold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full uppercase tracking-wider">{item.category}</span>
                             <span className={`text-xs px-2 py-0.5 rounded-full ${
                                 item.status === 'Pending' ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'
                             }`}>
                                 {item.status === 'Pending' ? 'Chờ duyệt' : item.status === 'Reviewed' ? 'Đã xem' : 'Đã duyệt'}
                             </span>
                         </div>
                         <p className="text-slate-800 text-sm">{item.content}</p>
                         <div className="mt-3 flex justify-between items-center text-xs text-slate-400">
                             <span>{item.date}</span>
                             <span>Bởi: {item.submittedBy}</span>
                         </div>
                     </div>
                 ))
             )}
        </div>
      </div>
    </div>
  );
};
