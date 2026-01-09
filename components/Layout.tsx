
import React, { PropsWithChildren, useState, useEffect } from 'react';
import { Link, useLocation } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { Icons } from '../constants';

export const Layout = ({ children }: PropsWithChildren) => {
  const { user, logout, connectionError, logs } = useAuth();
  const location = useLocation();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // State for collapsible main sidebar
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('biz_sidebar_collapsed') === 'true';
  });

  const toggleSidebar = () => {
    const newState = !isSidebarCollapsed;
    setIsSidebarCollapsed(newState);
    localStorage.setItem('biz_sidebar_collapsed', String(newState));
  };

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const isActive = (path: string) => {
    const match = path === '/admin' 
        ? location.pathname === '/admin' 
        : location.pathname.startsWith(path) && (path !== '/' || location.pathname === '/');

    if (match) {
        return 'bg-slate-800 text-white shadow-sm';
    }
    return 'text-slate-400 hover:bg-slate-800 hover:text-white';
  };

  const isAdmin = user?.role === UserRole.ADMIN;

  // Reusable Nav Item
  const NavItem = ({ to, icon: Icon, label }: { to: string, icon: any, label: string }) => (
    <Link 
        to={to} 
        className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-all duration-200 text-sm font-medium ${isActive(to)} group relative`}
        title={isSidebarCollapsed ? label : ''}
    >
        <Icon className={`w-5 h-5 flex-shrink-0 ${isSidebarCollapsed ? 'mx-auto' : ''}`} />
        {!isSidebarCollapsed && <span className="truncate">{label}</span>}
        
        {/* Tooltip for collapsed mode */}
        {isSidebarCollapsed && (
            <div className="absolute left-full ml-2 px-2 py-1 bg-slate-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 whitespace-nowrap z-50 pointer-events-none transition-opacity">
                {label}
            </div>
        )}
    </Link>
  );

  const SidebarContent = ({ collapsed = false }: { collapsed?: boolean }) => (
    <>
      <div className={`h-16 flex items-center ${collapsed ? 'justify-center px-2' : 'px-6'} border-b border-slate-800 bg-slate-900 flex-shrink-0 transition-all duration-300`}>
          <div className="flex items-center space-x-2 overflow-hidden">
              <div className="bg-brand-600 p-1.5 rounded-lg flex-shrink-0">
                  <Icons.ShieldCheck className="w-5 h-5 text-white" />
              </div>
              {!collapsed && (
                  <span className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap animate-fade-in">
                      VNPT <span className="text-brand-500">SaaS</span>
                  </span>
              )}
          </div>
      </div>
      
      <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto custom-scrollbar overflow-x-hidden">
        {isAdmin ? (
          <>
              {!collapsed && <div className="px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mt-2 animate-fade-in">Console Quản trị</div>}
              {collapsed && <div className="h-4"></div>}
              
              <NavItem to="/admin" icon={Icons.LayoutDashboard} label="Tổng quan" />
              <NavItem to="/admin/users" icon={Icons.Users} label="Người dùng" />
              <NavItem to="/admin/content" icon={Icons.Library} label="Nội dung" />
              <NavItem to="/admin/system" icon={Icons.Database} label="Hệ thống" />
              
              <div className="my-4 border-t border-slate-800"></div>
          </>
        ) : (
           <NavItem to="/" icon={Icons.LayoutDashboard} label="Bảng điều khiển" />
        )}

        {!collapsed && <div className="px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mt-2 animate-fade-in">Workspace</div>}
        {collapsed && <div className="h-4"></div>}

        <NavItem to="/reports" icon={Icons.FileSpreadsheet} label="Báo cáo & Dữ liệu" />
        <NavItem to="/feedback" icon={Icons.Send} label="Nhập liệu" />

         <div className="mt-auto"></div>
         
         {!collapsed && <div className="px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mt-4 animate-fade-in">Tài khoản</div>}
         {collapsed && <div className="h-4"></div>}
         
         <NavItem to="/profile" icon={Icons.Settings} label="Cài đặt" />
      </nav>

      {/* System Status Footer */}
      <div className={`p-4 border-t border-slate-800 bg-slate-900/50 flex-shrink-0 ${collapsed ? 'flex justify-center' : ''}`}>
          {connectionError ? (
              <div className={`flex items-center ${collapsed ? 'justify-center' : 'space-x-2'} text-xs text-red-400`}>
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" title="Disconnected"></span>
                  {!collapsed && <span className="font-medium truncate">Disconnected</span>}
              </div>
          ) : (
              <div className={`flex items-center ${collapsed ? 'justify-center' : 'space-x-2'} text-xs text-emerald-400`}>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" title="System Operational"></span>
                  {!collapsed && <span className="font-medium truncate">System Operational</span>}
              </div>
          )}
          {!collapsed && <p className="text-[10px] text-slate-600 mt-1 pl-4 truncate">v1.3.0-saas</p>}
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden font-sans">
      {/* Desktop Sidebar */}
      <aside 
        className={`bg-slate-900 text-white flex-shrink-0 hidden md:flex flex-col border-r border-slate-800 transition-all duration-300 ease-in-out relative ${isSidebarCollapsed ? 'w-20' : 'w-64'}`}
      >
        <SidebarContent collapsed={isSidebarCollapsed} />
        
        {/* Collapse Toggle Button */}
        <button 
            onClick={toggleSidebar}
            className="absolute top-1/2 -right-3 transform -translate-y-1/2 bg-slate-800 text-slate-400 hover:text-white border border-slate-700 rounded-full p-1 shadow-md z-50 hover:bg-slate-700 transition"
        >
            {isSidebarCollapsed ? <Icons.ChevronRight className="w-4 h-4" /> : <Icons.ChevronLeft className="w-4 h-4" />}
        </button>
      </aside>

      {/* Mobile Sidebar (Drawer) */}
      <div className={`fixed inset-0 z-50 md:hidden ${isMobileMenuOpen ? 'block' : 'hidden'}`}>
        {/* Backdrop */}
        <div 
          className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm transition-opacity" 
          onClick={() => setIsMobileMenuOpen(false)}
        ></div>
        {/* Drawer Content */}
        <aside className="absolute inset-y-0 left-0 w-64 bg-slate-900 text-white flex flex-col shadow-2xl transform transition-transform duration-300 ease-in-out h-full">
            <div className="absolute top-0 right-0 -mr-12 pt-4">
                <button 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white text-white"
                >
                    <Icons.X className="w-6 h-6" />
                </button>
            </div>
            <SidebarContent collapsed={false} />
        </aside>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-50 w-full relative">
        
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-6 shadow-sm z-20 flex-shrink-0">
            {/* Mobile Toggle & Brand/Search */}
            <div className="flex items-center">
                 {/* Mobile Hamburger */}
                 <button 
                    onClick={() => setIsMobileMenuOpen(true)}
                    className="md:hidden mr-3 p-2 rounded-md text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                 >
                    <Icons.Menu className="w-6 h-6" />
                 </button>

                 <div className="md:hidden mr-4">
                    <span className="text-lg font-bold text-slate-800">VNPT <span className="text-brand-600">SaaS</span></span>
                 </div>

                 {/* Desktop Search Bar */}
                 <div className="hidden md:flex items-center bg-slate-100 rounded-lg px-3 py-1.5 w-64 border border-slate-200 focus-within:ring-2 focus-within:ring-brand-500 focus-within:bg-white transition-all">
                    <Icons.Search className="w-4 h-4 text-slate-400 mr-2" />
                    <input 
                        className="bg-transparent border-none outline-none text-sm text-slate-700 placeholder-slate-400 w-full"
                        placeholder="Tìm kiếm..." 
                    />
                 </div>
            </div>

            {/* Right Actions */}
            <div className="flex items-center space-x-2 md:space-x-4">
                {/* Notifications */}
                <button className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors group">
                    <Icons.Bell className="w-5 h-5" />
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                </button>

                <div className="h-6 w-px bg-slate-200 mx-1 md:mx-2"></div>

                {/* User Dropdown */}
                <div className="relative">
                    <button 
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className="flex items-center space-x-2 hover:bg-slate-50 p-1.5 pr-2 md:pr-3 rounded-full border border-transparent hover:border-slate-200 transition-all"
                    >
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold shadow-sm">
                            {user?.name.charAt(0)}
                        </div>
                        <div className="hidden md:block text-left">
                            <p className="text-xs font-bold text-slate-700 leading-none">{user?.name}</p>
                            <p className="text-[10px] text-slate-500 leading-none mt-0.5 uppercase tracking-wide">{user?.role}</p>
                        </div>
                        <Icons.ChevronDown className="w-3 h-3 text-slate-400" />
                    </button>

                    {isProfileOpen && (
                        <>
                            <div className="fixed inset-0 z-10" onClick={() => setIsProfileOpen(false)}></div>
                            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-100 z-20 py-2 animate-fade-in-down">
                                <div className="px-4 py-2 border-b border-slate-50">
                                    <p className="text-sm font-medium text-slate-900 truncate">{user?.email}</p>
                                    <p className="text-xs text-slate-500 md:hidden mt-1">{user?.role}</p>
                                </div>
                                <Link to="/profile" className="block px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-brand-600">
                                    Cài đặt tài khoản
                                </Link>
                                <div className="border-t border-slate-50 my-1"></div>
                                <button 
                                    onClick={logout}
                                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center"
                                >
                                    <Icons.LogOut className="w-4 h-4 mr-2" />
                                    Đăng xuất
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>

        {/* Global Error Banner */}
        {connectionError && (
            <div className="bg-red-600 text-white text-xs py-1.5 text-center font-medium animate-pulse flex-shrink-0">
                ⚠️ Mất kết nối đến máy chủ. Đang thử kết nối lại...
            </div>
        )}

        {/* Content Area */}
        <main className="flex-1 overflow-auto p-4 md:p-6 scroll-smooth w-full">
          <div className="max-w-7xl mx-auto space-y-4 md:space-y-6 pb-20 md:pb-0 h-full flex flex-col">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
