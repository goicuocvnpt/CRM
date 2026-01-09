
import React, { PropsWithChildren } from 'react';
import { Navigate, useLocation } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

interface ProtectedRouteProps {
  roles?: UserRole[];
}

export const ProtectedRoute = ({ children, roles }: PropsWithChildren<ProtectedRouteProps>) => {
  const { isAuthenticated, is2FAVerified, user } = useAuth();
  const location = useLocation();

  // 1. Check basic authentication
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Check session 2FA verification (if user has 2FA enabled)
  // If user HAS 2FA enabled but hasn't verified this session, they need to verify.
  // Note: If user does NOT have 2FA enabled, is2FAVerified might be false, but that's handled in check #3.
  if (user?.isTwoFactorEnabled && !is2FAVerified) {
    return <Navigate to="/login" replace />; 
  }

  // 3. Enforce 2FA Setup
  // If the user has NOT enabled 2FA yet, they are restricted.
  // They can ONLY access the '/profile' page to set it up.
  if (user && !user.isTwoFactorEnabled) {
      if (location.pathname !== '/profile') {
          return <Navigate to="/profile" replace />;
      }
  }

  // 4. Check Role Permission
  if (roles && user && !roles.includes(user.role)) {
    return (
        <div className="flex flex-col items-center justify-center h-screen bg-slate-50">
            <h1 className="text-4xl font-bold text-slate-800 mb-4">403</h1>
            <p className="text-lg text-slate-600 mb-6">Unauthorized Access</p>
            <p className="text-sm text-slate-500">You do not have permission to view this page.</p>
        </div>
    );
  }

  return <>{children}</>;
};
