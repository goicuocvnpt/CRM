
import React from 'react';
import { AuthProvider, useAuth, HashRouter, Routes, Route, Navigate } from './context/AuthContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Reports } from './pages/Reports';
import { InputForm } from './pages/InputForm';
import { AdminUsers } from './pages/AdminUsers';
import { AdminContent } from './pages/AdminContent';
import { AdminSystem } from './pages/AdminSystem';
import { Profile } from './pages/Profile';
import { UserRole } from './types';
import { Icons } from './constants';

// Component to handle root redirection based on role
const RootDispatcher = () => {
    const { user } = useAuth();
    if (user?.role === UserRole.ADMIN) {
        return <Navigate to="/admin" replace />;
    }
    return (
        <Layout>
            <Dashboard />
        </Layout>
    );
};

// Wrapper to handle initial loading
const AppContent = () => {
    const { isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-100 text-slate-500">
                <Icons.Refresh className="w-10 h-10 animate-spin text-brand-500 mb-4" />
                <p>Đang kết nối đến VNPT Cloud...</p>
            </div>
        );
    }

    return (
        <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={
            <ProtectedRoute>
               <RootDispatcher />
            </ProtectedRoute>
          } />
          
          <Route path="/reports" element={
            <ProtectedRoute>
              <Layout>
                <Reports />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/feedback" element={
            <ProtectedRoute>
              <Layout>
                <InputForm />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute>
              <Layout>
                <Profile />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin" element={
            <ProtectedRoute roles={[UserRole.ADMIN]}>
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin/users" element={
            <ProtectedRoute roles={[UserRole.ADMIN]}>
              <Layout>
                <AdminUsers />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin/content" element={
            <ProtectedRoute roles={[UserRole.ADMIN]}>
              <Layout>
                <AdminContent />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin/system" element={
            <ProtectedRoute roles={[UserRole.ADMIN]}>
              <Layout>
                <AdminSystem />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    );
}

const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
