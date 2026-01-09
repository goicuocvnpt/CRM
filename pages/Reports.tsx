
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { Icons } from '../constants';

export const Reports = () => {
  const { user, reports, categories } = useAuth();
  const reportContainerRef = useRef<HTMLDivElement>(null);
  
  // State for layout
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  
  // New States for View Optimization
  const [isLibraryCollapsed, setIsLibraryCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // --- PERMISSION LOGIC ---
  const accessibleReports = useMemo(() => {
      if (!user) return [];
      if (user.role === UserRole.ADMIN) return reports;

      const userGroupIds = user.groupIds || [];
      return reports.filter(r => {
          if (r.allowedUserIds && r.allowedUserIds.includes(user.id)) return true;
          if (r.allowedGroupIds && r.allowedGroupIds.some(gid => userGroupIds.includes(gid))) return true;
          return false;
      });
  }, [user, reports]);

  // Organize reports by category
  const categorizedReports = useMemo(() => {
      const result: Record<string, typeof reports> = {};
      categories.forEach(cat => {
          const reportsInCat = accessibleReports.filter(r => r.categoryId === cat.id);
          if (reportsInCat.length > 0) {
              result[cat.id] = reportsInCat;
          }
      });
      return result;
  }, [categories, accessibleReports]);

  // Expand all categories by default on load
  useEffect(() => {
      setExpandedCategories(categories.map(c => c.id));
  }, [categories]);

  // Handle Fullscreen Logic
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!reportContainerRef.current) return;

    if (!document.fullscreenElement) {
        reportContainerRef.current.requestFullscreen().catch(err => {
            console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
        });
    } else {
        document.exitFullscreen();
    }
  };

  const activeReport = accessibleReports.find(r => r.id === selectedReportId);

  const toggleCategory = (catId: string) => {
      setExpandedCategories(prev => 
          prev.includes(catId) ? prev.filter(id => id !== catId) : [...prev, catId]
      );
  };

  return (
    <div className="flex h-full min-h-[calc(100vh-8rem)] bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">
      
      {/* LEFT SIDEBAR (Navigation) */}
      <div className={`
          absolute md:relative z-20 inset-y-0 left-0 bg-slate-50 border-r border-slate-200 transform transition-all duration-300 ease-in-out flex flex-col
          ${isMobileMenuOpen ? 'translate-x-0 w-72' : '-translate-x-full md:translate-x-0'}
          ${isLibraryCollapsed ? 'md:w-0 md:opacity-0 md:overflow-hidden md:border-r-0' : 'md:w-72 md:opacity-100'}
      `}>
          <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-100/50 min-w-[18rem]">
              <h2 className="font-bold text-slate-800 flex items-center">
                  <Icons.Library className="w-5 h-5 mr-2 text-brand-600" />
                  Thư viện Báo cáo
              </h2>
              <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-slate-500">
                  <Icons.X className="w-5 h-5" />
              </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4 custom-scrollbar min-w-[18rem]">
              {Object.keys(categorizedReports).length === 0 && (
                  <div className="text-center py-8 px-4">
                      <Icons.Lock className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                      <p className="text-xs text-slate-500">Bạn chưa được cấp quyền xem báo cáo nào.</p>
                  </div>
              )}

              {categories.map(cat => {
                  const catReports = categorizedReports[cat.id];
                  if (!catReports) return null;

                  const isExpanded = expandedCategories.includes(cat.id);

                  return (
                      <div key={cat.id} className="select-none">
                          <div 
                            onClick={() => toggleCategory(cat.id)}
                            className="flex items-center justify-between px-2 py-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-brand-600 hover:bg-slate-100 rounded transition"
                          >
                              <span className="flex items-center">
                                  <Icons.Folder className="w-3.5 h-3.5 mr-2 opacity-70" />
                                  {cat.name}
                              </span>
                              <Icons.ChevronDown className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                          </div>
                          
                          {isExpanded && (
                              <div className="mt-1 space-y-0.5 ml-2 border-l border-slate-200 pl-2">
                                  {catReports.map(report => (
                                      <button
                                          key={report.id}
                                          onClick={() => {
                                              setSelectedReportId(report.id);
                                              setIsMobileMenuOpen(false);
                                          }}
                                          className={`w-full text-left px-3 py-2 rounded-md text-sm transition flex items-start group ${
                                              selectedReportId === report.id 
                                              ? 'bg-white shadow-sm text-brand-700 ring-1 ring-slate-200' 
                                              : 'text-slate-600 hover:bg-slate-200/50'
                                          }`}
                                      >
                                          <div className={`mt-1 w-1.5 h-1.5 rounded-full mr-2.5 flex-shrink-0 ${
                                               report.type === 'SHEET' ? 'bg-green-500' : 
                                               report.type === 'POWERBI' ? 'bg-yellow-500' : 'bg-purple-500'
                                          }`} />
                                          <span className="truncate font-medium">{report.title}</span>
                                      </button>
                                  ))}
                              </div>
                          )}
                      </div>
                  );
              })}
          </div>
      </div>

      {/* OVERLAY for Mobile */}
      {isMobileMenuOpen && (
          <div className="absolute inset-0 bg-slate-900/50 z-10 md:hidden" onClick={() => setIsMobileMenuOpen(false)} />
      )}

      {/* RIGHT CONTENT (Viewer) */}
      <div ref={reportContainerRef} className="flex-1 flex flex-col bg-slate-50 relative overflow-hidden h-full">
          {/* Mobile Header Toggle */}
          <div className="md:hidden p-4 bg-white border-b border-slate-200 flex items-center justify-between shadow-sm z-10">
              <span className="font-bold text-slate-800 truncate">
                  {activeReport ? activeReport.title : 'Chọn báo cáo'}
              </span>
              <button onClick={() => setIsMobileMenuOpen(true)} className="p-2 bg-slate-100 rounded text-slate-600">
                  <Icons.Menu className="w-5 h-5" />
              </button>
          </div>

          {activeReport ? (
              <div className="flex-1 w-full h-full relative bg-white flex flex-col">
                  {/* Report Toolbar */}
                  {!isFullscreen && (
                      <div className="flex-shrink-0 bg-white border-b border-slate-200 px-4 py-2 flex justify-between items-center z-10 h-14">
                          <div className="flex items-center">
                              {/* Collapse/Expand Sidebar Button */}
                              <button 
                                onClick={() => setIsLibraryCollapsed(!isLibraryCollapsed)}
                                className="hidden md:flex items-center justify-center p-1.5 mr-3 text-slate-500 hover:bg-slate-100 rounded transition"
                                title={isLibraryCollapsed ? "Hiện danh sách" : "Ẩn danh sách"}
                              >
                                  {isLibraryCollapsed ? <Icons.PanelLeftOpen className="w-5 h-5" /> : <Icons.PanelLeftClose className="w-5 h-5" />}
                              </button>

                              <div>
                                  <h1 className="text-lg font-bold text-slate-800 flex items-center">
                                      {activeReport.title}
                                      <span className={`ml-3 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide hidden sm:inline-block ${
                                          activeReport.type === 'SHEET' ? 'bg-green-100 text-green-700' : 
                                          activeReport.type === 'POWERBI' ? 'bg-yellow-100 text-yellow-700' : 'bg-purple-100 text-purple-700'
                                      }`}>
                                          {activeReport.type}
                                      </span>
                                  </h1>
                              </div>
                          </div>
                          <div className="flex items-center space-x-2">
                              {/* Fullscreen Toggle */}
                              <button 
                                onClick={toggleFullscreen}
                                className="p-2 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded transition flex items-center"
                                title="Toàn màn hình"
                              >
                                  <Icons.Maximize className="w-5 h-5" />
                              </button>
                          </div>
                      </div>
                  )}

                  {/* If Fullscreen active, show a floating exit button */}
                  {isFullscreen && (
                      <button 
                          onClick={toggleFullscreen}
                          className="absolute top-4 right-4 z-50 bg-slate-900/80 text-white p-2 rounded-full hover:bg-slate-900 transition backdrop-blur-sm"
                          title="Thoát toàn màn hình"
                      >
                          <Icons.Minimize className="w-5 h-5" />
                      </button>
                  )}
                  
                  <div className="flex-1 w-full h-full relative">
                      <iframe 
                          src={activeReport.url}
                          className="w-full h-full border-none absolute inset-0"
                          title="Report Viewer"
                          loading="lazy"
                          allowFullScreen
                      />
                      
                      {/* Security Watermark - Subtle */}
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.03] -rotate-12 z-0 select-none overflow-hidden">
                          <div className="text-5xl md:text-7xl font-black text-black whitespace-nowrap">
                              CONFIDENTIAL • {user?.email.toUpperCase()}
                          </div>
                      </div>
                  </div>
              </div>
          ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 bg-slate-50/50 p-8 text-center h-full">
                   {/* Toggle button even when no report selected, to restore sidebar if accidentally closed */}
                   {isLibraryCollapsed && (
                       <button 
                            onClick={() => setIsLibraryCollapsed(false)}
                            className="absolute top-4 left-4 p-2 bg-white shadow-sm border border-slate-200 rounded text-slate-500 hover:text-brand-600"
                        >
                            <Icons.PanelLeftOpen className="w-5 h-5" />
                       </button>
                   )}

                  <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6 shadow-sm">
                      <Icons.Activity className="w-10 h-10 text-slate-300" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-700 mb-2">Chưa chọn báo cáo</h3>
                  <p className="max-w-md">Vui lòng chọn một báo cáo từ danh sách bên trái để bắt đầu xem dữ liệu.</p>
                  <button 
                      onClick={() => setIsMobileMenuOpen(true)}
                      className="mt-6 md:hidden px-4 py-2 bg-brand-600 text-white rounded-lg font-medium shadow-lg shadow-brand-200"
                  >
                      Mở danh sách
                  </button>
              </div>
          )}
      </div>
    </div>
  );
};
