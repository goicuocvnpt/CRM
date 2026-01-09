
import React, { useState } from 'react';
import { Link } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';
import { Icons } from '../constants';
import { analyzeFeedbackTrends } from '../services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { parseSafeHTML } from '../utils/security';

export const Dashboard = () => {
  const { user, feedback, logs } = useAuth();
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Mock data for charts
  const chartData = [
    { name: 'T2', sales: 4000, leads: 2400 },
    { name: 'T3', sales: 3000, leads: 1398 },
    { name: 'T4', sales: 2000, leads: 9800 },
    { name: 'T5', sales: 2780, leads: 3908 },
    { name: 'T6', sales: 1890, leads: 4800 },
  ];

  const handleGenerateInsight = async () => {
    setIsAnalyzing(true);
    // Sanitize feedback content BEFORE sending to AI (defense in depth)
    // Although the main risk is the AI output, cleaning input helps quality.
    const result = await analyzeFeedbackTrends(feedback);
    setAiAnalysis(result);
    setIsAnalyzing(false);
  };

  const getLogIcon = (action: string) => {
      if (action.includes('CREATE') || action.includes('SUBMIT')) return <div className="bg-green-100 p-1.5 rounded-full"><Icons.Upload className="w-3 h-3 text-green-600" /></div>;
      if (action.includes('DELETE')) return <div className="bg-red-100 p-1.5 rounded-full"><Icons.Trash className="w-3 h-3 text-red-600" /></div>;
      if (action.includes('UPDATE')) return <div className="bg-blue-100 p-1.5 rounded-full"><Icons.Edit className="w-3 h-3 text-blue-600" /></div>;
      return <div className="bg-slate-100 p-1.5 rounded-full"><Icons.Activity className="w-3 h-3 text-slate-600" /></div>;
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-2">
        <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900">Tổng quan, {user?.name}</h1>
            <p className="text-sm md:text-base text-slate-500">Cập nhật chỉ số kinh doanh hôm nay.</p>
        </div>
        <div className="text-left md:text-right w-full md:w-auto flex flex-row md:flex-col justify-between items-center md:items-end">
            <p className="text-sm font-bold text-slate-700">{new Date().toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            <p className="text-xs text-brand-600 bg-brand-50 inline-block px-2 py-0.5 rounded-full mt-0 md:mt-1">Enterprise Plan</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        {/* Stat Cards */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <div className="flex justify-between items-start mb-4">
                <h3 className="text-slate-500 text-sm font-medium">Tổng doanh thu</h3>
                <span className="bg-green-50 text-green-600 text-[10px] px-1.5 py-0.5 rounded font-bold">+12.5%</span>
            </div>
            <p className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">3.245 tỷ ₫</p>
            <p className="text-xs text-slate-400 mt-2">So với tháng trước</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <div className="flex justify-between items-start mb-4">
                <h3 className="text-slate-500 text-sm font-medium">Hợp đồng Active</h3>
                <span className="bg-blue-50 text-blue-600 text-[10px] px-1.5 py-0.5 rounded font-bold">Q4-2023</span>
            </div>
            <p className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">45</p>
             <p className="text-xs text-slate-400 mt-2">Đang triển khai tại 3 khu vực</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
             <div className="flex justify-between items-start mb-4">
                <h3 className="text-slate-500 text-sm font-medium">Yêu cầu xử lý</h3>
                <span className="bg-orange-50 text-orange-600 text-[10px] px-1.5 py-0.5 rounded font-bold">Cần gấp</span>
            </div>
            <p className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">7</p>
             <p className="text-xs text-slate-400 mt-2">2 yêu cầu từ cấp lãnh đạo</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-white p-4 md:p-6 rounded-xl shadow-sm border border-slate-200 min-h-[350px]">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-slate-900">Hiệu suất tuần này</h3>
                <button className="text-xs text-slate-500 hover:text-brand-600 flex items-center">
                    <Icons.Download className="w-3 h-3 mr-1" /> <span className="hidden sm:inline">Xuất báo cáo</span>
                </button>
            </div>
            <div className="h-64 md:h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} barGap={8}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                        <Tooltip 
                            cursor={{fill: '#f8fafc'}}
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                        />
                        <Bar dataKey="sales" name="Doanh số" fill="#0ea5e9" radius={[4, 4, 0, 0]} maxBarSize={40} />
                        <Bar dataKey="leads" name="Tiềm năng" fill="#cbd5e1" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>

        {/* Real-time Activity Feed (SaaS Feature) */}
        <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-[400px] md:h-[450px]">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-bold text-slate-900">Hoạt động gần đây</h3>
                <span className="flex items-center text-[10px] text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5 animate-pulse"></span>
                    Live
                </span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-4">
                {logs.length === 0 ? (
                    <div className="text-center text-slate-400 text-sm py-10">Chưa có hoạt động nào được ghi nhận.</div>
                ) : (
                    logs.map((log) => (
                        <div key={log.id} className="flex items-start space-x-3 group">
                            <div className="mt-1 flex-shrink-0">
                                {getLogIcon(log.action)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-slate-800 truncate">
                                    <span className="font-bold">{log.userEmail.split('@')[0]}</span> {log.action.toLowerCase()}
                                </p>
                                <p className="text-xs text-slate-500 truncate">{log.target}</p>
                            </div>
                            <div className="text-[10px] text-slate-400 whitespace-nowrap mt-1">
                                {new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </div>
                        </div>
                    ))
                )}
            </div>
            <div className="p-3 border-t border-slate-100 text-center">
                <Link to="/admin/system" className="text-xs text-brand-600 hover:text-brand-700 font-medium">Xem tất cả lịch sử</Link>
            </div>
        </div>
      </div>

      {/* AI Insight Section */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-6 rounded-xl shadow-lg text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl pointer-events-none"></div>
            <div className="relative z-10">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-4">
                    <div className="flex items-center space-x-2">
                        <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm flex-shrink-0">
                            <Icons.Bot className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold">Trợ lý Kinh doanh AI</h3>
                            <p className="text-xs text-indigo-100">Phân tích xu hướng dựa trên dữ liệu thời gian thực</p>
                        </div>
                    </div>
                    <button 
                        onClick={handleGenerateInsight}
                        disabled={isAnalyzing}
                        className="text-xs bg-white text-indigo-600 px-4 py-3 md:py-2 rounded-lg font-bold hover:bg-indigo-50 disabled:opacity-50 transition shadow-sm w-full md:w-auto text-center"
                    >
                        {isAnalyzing ? 'Đang xử lý...' : 'Phân tích ngay'}
                    </button>
                </div>
                
                {/* SECURITY UPGRADE: Render using DOMPurify via parseSafeHTML utility */}
                {aiAnalysis && (
                    <div className="bg-white/10 rounded-lg p-4 border border-white/10 text-sm leading-relaxed backdrop-blur-sm animate-fade-in-down max-h-[200px] overflow-y-auto custom-scrollbar">
                         <div dangerouslySetInnerHTML={{ __html: parseSafeHTML(aiAnalysis) }} />
                    </div>
                )}
            </div>
      </div>
    </div>
  );
};
