
import React, { createContext, useContext, useState, useEffect, PropsWithChildren, useCallback } from 'react';
import * as OTPAuth from 'otpauth';
import { User, AuthState, ReportConfig, FeedbackData, ActivityLog, UserGroup, ReportCategory, UserRole } from '../types';
import { db, auth, functions } from '../firebaseConfig'; 
import { sanitizeInput } from '../utils/security';
import { 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged, 
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc, 
  updateDoc, 
  addDoc, 
  query, 
  orderBy, 
  limit, 
  where,
  getDoc, 
  FirestoreError, 
  QuerySnapshot, 
  DocumentData 
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

// --- ROUTER SHIM (No changes) ---
const RouterContext = createContext<{ pathname: string; state: any; navigate: (to: string, opts?: any) => void } | null>(null);
export const HashRouter = ({ children }: { children: React.ReactNode }) => {
    const [path, setPath] = useState(() => window.location.hash.slice(1) || '/');
    const [state, setState] = useState<any>(null);
    useEffect(() => {
        const handler = () => setPath(window.location.hash.slice(1) || '/');
        window.addEventListener('hashchange', handler);
        return () => window.removeEventListener('hashchange', handler);
    }, []);
    const navigate = useCallback((to: string, opts?: { state?: any, replace?: boolean }) => {
        if (opts?.state !== undefined) setState(opts.state);
        const target = to.startsWith('/') ? to : '/' + to; 
        if (opts?.replace) window.location.replace('#' + target);
        else window.location.hash = target;
    }, []);
    return <RouterContext.Provider value={{ pathname: path, state, navigate }}>{children}</RouterContext.Provider>;
};
export const useLocation = () => {
    const ctx = useContext(RouterContext);
    return { pathname: ctx?.pathname || '/', state: ctx?.state, search: '', hash: window.location.hash };
};
export const useNavigate = () => {
    const ctx = useContext(RouterContext);
    return ctx?.navigate || (() => {});
};
export const Link = ({ to, children, className, onClick, ...props }: any) => (
    <a href={'#' + to} className={className} onClick={(e) => { if(onClick) onClick(e); }} {...props}>{children}</a>
);
export const Navigate = ({ to, state, replace }: any) => {
    const navigate = useNavigate();
    useEffect(() => { navigate(to, { state, replace }); }, [to, state, replace, navigate]);
    return null;
};
export const Routes = ({ children }: { children: React.ReactNode }) => {
    const { pathname } = useLocation();
    let match: React.ReactNode = null;
    React.Children.forEach(children, (child) => {
        if (match || !React.isValidElement(child)) return;
        const { path, element } = child.props as any;
        if (path === pathname || path === '*') match = element;
    });
    return <>{match}</>;
};
export const Route = ({ element }: any) => element;
// --- END ROUTER SHIM ---


interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<User | null>;
  verify2FA: (code: string) => Promise<boolean>;
  logout: () => void;
  users: User[];
  addUser: (user: User, password?: string) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  updateUser: (id: string, data: Partial<User>) => Promise<void>;
  changeUserPassword: (currentPass: string, newPass: string) => Promise<void>;
  resetUserPassword: (id: string) => Promise<void>;
  generate2FASecret: (email: string) => { secret: string, uri: string };
  enable2FA: (secret: string) => void;
  
  reports: ReportConfig[];
  groups: UserGroup[];
  categories: ReportCategory[];
  
  addReport: (report: ReportConfig) => Promise<void>;
  updateReport: (id: string, data: Partial<ReportConfig>) => Promise<void>;
  deleteReport: (id: string) => Promise<void>;
  
  addGroup: (group: UserGroup) => Promise<void>;
  updateGroup: (id: string, data: Partial<UserGroup>) => Promise<void>;
  deleteGroup: (id: string) => Promise<void>;
  
  addCategory: (cat: ReportCategory) => Promise<void>;
  updateCategory: (id: string, data: Partial<ReportCategory>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;

  feedback: FeedbackData[];
  addFeedback: (data: FeedbackData) => Promise<void>;
  
  logs: ActivityLog[];
  logActivity: (action: string, target: string, metadata?: any) => Promise<void>;

  backupData: () => void;
  restoreData: (file: File) => Promise<void>;
  resetSystem: () => Promise<void>;
  isLoading: boolean;
  connectionError: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: PropsWithChildren) => {
  // --- STATE ---
  const [users, setUsers] = useState<User[]>([]); 
  const [reports, setReports] = useState<ReportConfig[]>([]);
  const [groups, setGroups] = useState<UserGroup[]>([]);
  const [categories, setCategories] = useState<ReportCategory[]>([]);
  const [feedback, setFeedback] = useState<FeedbackData[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [is2FAVerified, setIs2FAVerified] = useState<boolean>(false);

  // --- LOGGING HELPER ---
  const logActivity = async (action: string, target: string, metadata?: any) => {
      if (!user) return;
      try {
          const logEntry: any = {
              action,
              target: sanitizeInput(target),
              userEmail: user.email,
              timestamp: new Date().toISOString(),
          };
          if (metadata) logEntry.metadata = metadata;
          if (!connectionError) await addDoc(collection(db, 'logs'), logEntry);
      } catch (e) { console.error("Log failed", e); }
  };

  // --- AUTH STATE OBSERVER ---
  useEffect(() => {
      setIsLoading(true);
      const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
          setFirebaseUser(currentUser);
          if (currentUser) {
              try {
                  const docRef = doc(db, "users", currentUser.uid);
                  const docSnap = await getDoc(docRef);
                  if (docSnap.exists()) {
                      const userData = docSnap.data() as User;
                      if (!userData.isActive) {
                          await signOut(auth);
                          setUser(null);
                          setIsAuthenticated(false);
                      } else {
                          setUser(userData);
                          setIsAuthenticated(true);
                          const session2FA = localStorage.getItem('biz_session_2fa') === 'true';
                          setIs2FAVerified(session2FA);
                      }
                  } else {
                      console.error("No profile found");
                      await signOut(auth);
                  }
              } catch (err: any) {
                  console.error("Profile load error:", err);
                  setConnectionError(`Profile Load Error: ${err.code}`);
              }
          } else {
              setUser(null);
              setIsAuthenticated(false);
              setIs2FAVerified(false);
              localStorage.removeItem('biz_session_2fa');
          }
          setIsLoading(false);
      });
      return () => unsubscribe();
  }, []);

  // --- FIRESTORE SUBSCRIPTIONS ---
  useEffect(() => {
    if (!isAuthenticated || !user || !firebaseUser) return;
    setConnectionError(null); // Reset error on new setup
    
    // Reset Data on User Switch
    setReports([]);
    setLogs([]);
    setUsers([]);
    setFeedback([]);

    const errorHandler = (err: FirestoreError) => {
        console.error("Firestore Sub Error:", err.code, err.message);
        // Explicitly show error codes to debug "Disconnected" issues
        if (err.code === 'permission-denied') {
             setConnectionError("Lỗi Quyền Truy Cập (Permission Denied).");
        } else if (err.code === 'failed-precondition') {
             setConnectionError("Lỗi Cấu Hình (Missing Index).");
        } else if (err.code === 'unavailable') {
             setConnectionError("Mất kết nối mạng (Unavailable).");
        } else {
             setConnectionError(`Lỗi Kết Nối: ${err.code} - ${err.message}`);
        }
    };

    // Use email from Auth Token (Canonical) for queries to ensure case-match with Rules
    const currentUserEmail = firebaseUser.email!;

    // 1. PUBLIC CONFIG DATA
    const unsubGroups = onSnapshot(collection(db, 'groups'), (snap) => setGroups(snap.docs.map(d => d.data() as UserGroup)), errorHandler);
    const unsubCategories = onSnapshot(collection(db, 'categories'), (snap) => setCategories(snap.docs.map(d => d.data() as ReportCategory)), errorHandler);

    // 2. FEEDBACK 
    // Optimization: Client-side sort for Non-Admins to avoid Composite Index
    let unsubFeedback = () => {};
    if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
        // Manager uses index for sorting
        unsubFeedback = onSnapshot(query(collection(db, 'feedback'), orderBy('date', 'desc')), (snap) => setFeedback(snap.docs.map(d => d.data() as FeedbackData)), errorHandler);
    } else {
        // Staff queries by their Auth Email
        const q = query(collection(db, 'feedback'), where('submittedBy', '==', currentUserEmail));
        unsubFeedback = onSnapshot(q, (snap) => {
            const data = snap.docs.map(d => d.data() as FeedbackData);
            data.sort((a, b) => b.date.localeCompare(a.date));
            setFeedback(data);
        }, errorHandler);
    }

    // 3. REPORTS
    let unsubReports1 = () => {};
    let unsubReports2 = () => {};
    
    if (user.role === UserRole.ADMIN) {
        unsubReports1 = onSnapshot(collection(db, 'reports'), (snap) => setReports(snap.docs.map(d => d.data() as ReportConfig)), errorHandler);
    } else {
        const reportMap = new Map<string, ReportConfig>();
        const updateMergedReports = () => {
            setReports(Array.from(reportMap.values()));
        };

        // Query 1: Reports assigned to User ID
        const qUser = query(collection(db, 'reports'), where('allowedUserIds', 'array-contains', user.id));
        unsubReports1 = onSnapshot(qUser, (snap) => {
            snap.docs.forEach(d => reportMap.set(d.id, d.data() as ReportConfig));
            updateMergedReports();
        }, errorHandler);

        // Query 2: Reports assigned to User Groups
        if (user.groupIds && user.groupIds.length > 0) {
            const groupBatches = user.groupIds.slice(0, 10); 
            const qGroup = query(collection(db, 'reports'), where('allowedGroupIds', 'array-contains-any', groupBatches));
            unsubReports2 = onSnapshot(qGroup, (snap) => {
                snap.docs.forEach(d => reportMap.set(d.id, d.data() as ReportConfig));
                updateMergedReports();
            }, errorHandler);
        }
    }

    // 4. LOGS
    // Optimization: Client-side sort for Non-Admins
    let unsubLogs = () => {};
    if (user.role === UserRole.ADMIN) {
        const logsQuery = query(collection(db, 'logs'), orderBy('timestamp', 'desc'), limit(50));
        unsubLogs = onSnapshot(logsQuery, (snap) => setLogs(snap.docs.map(d => ({id: d.id, ...d.data()} as ActivityLog))), errorHandler);
    } else {
        const logsQuery = query(collection(db, 'logs'), where('userEmail', '==', currentUserEmail));
        unsubLogs = onSnapshot(logsQuery, (snap) => {
            const data = snap.docs.map(d => ({id: d.id, ...d.data()} as ActivityLog));
            data.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
            setLogs(data.slice(0, 20));
        }, errorHandler);
    }

    // 5. USERS (Admin Only)
    let unsubUsers = () => {};
    if (user.role === UserRole.ADMIN) {
        unsubUsers = onSnapshot(collection(db, 'users'), (snap) => setUsers(snap.docs.map(d => d.data() as User)), errorHandler);
    }

    return () => { 
        unsubReports1(); 
        unsubReports2(); 
        unsubGroups(); 
        unsubCategories(); 
        unsubFeedback(); 
        unsubUsers(); 
        unsubLogs(); 
    };
  }, [isAuthenticated, user?.id, user?.role, user?.groupIds, firebaseUser]); 

  // --- ACTIONS ---
  const login = async (email: string, pass: string): Promise<User | null> => {
    try {
        await signInWithEmailAndPassword(auth, email, pass);
        // User state will update via observer
        return user; 
    } catch (error: any) { return null; }
  };

  const logout = useCallback(async () => {
    await signOut(auth);
    localStorage.removeItem('biz_session_2fa');
  }, []);

  const verify2FA = async (code: string): Promise<boolean> => {
    if (!user) return false;
    if (user.isTwoFactorEnabled && user.twoFactorSecret) {
        const totp = new OTPAuth.TOTP({
            issuer: 'VNPT CRM',
            label: user.email,
            algorithm: 'SHA1',
            digits: 6,
            period: 30,
            secret: OTPAuth.Secret.fromBase32(user.twoFactorSecret)
        });
        if (totp.validate({ token: code, window: 1 }) !== null) {
            setIs2FAVerified(true);
            localStorage.setItem('biz_session_2fa', 'true');
            return true;
        }
        return false;
    } 
    if (code === '123456') { setIs2FAVerified(true); localStorage.setItem('biz_session_2fa', 'true'); return true; }
    return false;
  };

  const handleCrudError = (err: any) => {
      console.error(err);
      if (err.code === 'permission-denied') alert("BẠN KHÔNG CÓ QUYỀN THỰC HIỆN THAO TÁC NÀY.");
      else alert("Lỗi: " + err.message);
      throw err;
  };

  // --- STAGE 4: CLOUD FUNCTIONS IMPLEMENTATION ---

  const addUser = async (newUser: User, password?: string) => {
    const createUserFn = httpsCallable(functions, 'createUser');
    try {
        const cleanUser = {
            name: sanitizeInput(newUser.name),
            email: sanitizeInput(newUser.email),
            role: newUser.role,
            groupIds: newUser.groupIds,
            password: password || 'Vnpt@123'
        };
        await createUserFn(cleanUser);
        await logActivity('CREATE', `User: ${cleanUser.email} (via Cloud Fn)`);
    } catch (e: any) {
        console.error("Add user failed:", e);
        if (e.message.includes('email-already-exists') || e.code === 'already-exists') {
             alert(`Email ${newUser.email} đã tồn tại.`);
        } else {
             alert("Lỗi Server: " + e.message);
        }
        throw e;
    }
  };

  const deleteUser = async (id: string) => {
      const deleteUserFn = httpsCallable(functions, 'deleteUser');
      try {
          if (id === user?.id) {
              alert("Không thể tự xóa chính mình.");
              return;
          }
          await deleteUserFn({ uid: id });
          await logActivity('DELETE', `User: ${id} (via Cloud Fn)`);
      } catch(e: any) {
          handleCrudError(e);
      }
  };

  const updateUser = async (id: string, data: Partial<User>) => {
    try {
        const cleanData = { ...data };
        if (cleanData.name) cleanData.name = sanitizeInput(cleanData.name);
        await updateDoc(doc(db, 'users', id), cleanData);
        if (user?.id === id) setUser(prev => prev ? ({...prev, ...cleanData}) : null);
        await logActivity('UPDATE', `User: ${id}`);
    } catch(e) { handleCrudError(e); }
  };

  // SECURITY FIX: Re-authenticate before changing password
  const changeUserPassword = async (currentPass: string, newPass: string) => {
      if (!firebaseUser || !user) throw new Error("Chưa đăng nhập.");
      
      try {
          // 1. Re-authenticate
          const credential = EmailAuthProvider.credential(firebaseUser.email!, currentPass);
          await reauthenticateWithCredential(firebaseUser, credential);
          
          // 2. Update Password
          await updatePassword(firebaseUser, newPass);
          await logActivity('SECURITY', 'Password changed');
      } catch(e: any) {
          if (e.code === 'auth/wrong-password') {
              throw new Error("Mật khẩu hiện tại không đúng.");
          } else if (e.code === 'auth/too-many-requests') {
              throw new Error("Quá nhiều lần thử thất bại. Vui lòng thử lại sau.");
          }
          throw new Error("Lỗi xác thực: " + e.message); 
      }
  };

  const resetUserPassword = async (id: string) => {
      alert("Tính năng này cần Backend gửi email (Sẽ triển khai sau).");
  };

  // --- STANDARD CRUD ---
  const addReport = async (report: ReportConfig) => {
      try { 
          const clean = { ...report, title: sanitizeInput(report.title), description: sanitizeInput(report.description) };
          await setDoc(doc(db, 'reports', clean.id), clean); 
      } catch(e) { handleCrudError(e); }
  };
  const updateReport = async (id: string, data: Partial<ReportConfig>) => {
      try { 
          const clean = { ...data };
          if (clean.title) clean.title = sanitizeInput(clean.title);
          if (clean.description) clean.description = sanitizeInput(clean.description);
          await updateDoc(doc(db, 'reports', id), clean); 
      } catch(e) { handleCrudError(e); }
  };
  const deleteReport = async (id: string) => { try { await deleteDoc(doc(db, 'reports', id)); } catch(e) { handleCrudError(e); } };
  
  const addGroup = async (group: UserGroup) => {
      try { 
          const clean = { ...group, name: sanitizeInput(group.name), description: sanitizeInput(group.description || '') };
          await setDoc(doc(db, 'groups', clean.id), clean); 
      } catch(e) { handleCrudError(e); }
  };
  const updateGroup = async (id: string, data: Partial<UserGroup>) => {
       try { 
           const clean = {...data};
           if (clean.name) clean.name = sanitizeInput(clean.name);
           if (clean.description) clean.description = sanitizeInput(clean.description);
           await updateDoc(doc(db, 'groups', id), clean); 
       } catch(e) { handleCrudError(e); }
  };
  const deleteGroup = async (id: string) => { try { await deleteDoc(doc(db, 'groups', id)); } catch(e) { handleCrudError(e); } };
  
  const addCategory = async (cat: ReportCategory) => {
      try { 
          const clean = { ...cat, name: sanitizeInput(cat.name), description: sanitizeInput(cat.description || '') };
          await setDoc(doc(db, 'categories', clean.id), clean); 
      } catch(e) { handleCrudError(e); }
  };
  const updateCategory = async (id: string, data: Partial<ReportCategory>) => {
      try { 
          const clean = {...data};
          if (clean.name) clean.name = sanitizeInput(clean.name);
          if (clean.description) clean.description = sanitizeInput(clean.description);
          await updateDoc(doc(db, 'categories', id), clean); 
      } catch(e) { handleCrudError(e); }
  };
  const deleteCategory = async (id: string) => { try { await deleteDoc(doc(db, 'categories', id)); } catch(e) { handleCrudError(e); } };
  
  const addFeedback = async (data: FeedbackData) => {
      try { 
          const clean = { ...data, content: sanitizeInput(data.content), category: sanitizeInput(data.category) };
          await setDoc(doc(db, 'feedback', clean.id), clean); 
      } catch(e) { handleCrudError(e); }
  };

  const generate2FASecret = (email: string) => {
      const secret = new OTPAuth.Secret({ size: 20 });
      const totp = new OTPAuth.TOTP({ issuer: 'VNPT CRM', label: email, algorithm: 'SHA1', digits: 6, period: 30, secret: secret });
      return { secret: secret.base32, uri: totp.toString() };
  };

  const enable2FA = async (secret: string) => {
      if (user) {
          await updateUser(user.id, { isTwoFactorEnabled: true, twoFactorSecret: secret });
          await logActivity('SECURITY', `Enabled 2FA`);
      }
  };

  const backupData = () => { /* ... */ };
  const restoreData = async (file: File) => { /* ... */ };
  const resetSystem = async () => { logout(); };

  return (
    <AuthContext.Provider value={{ 
      user, isAuthenticated, is2FAVerified, 
      login, verify2FA, logout,
      users, addUser, deleteUser, updateUser, changeUserPassword, resetUserPassword,
      generate2FASecret, enable2FA,
      reports, addReport, updateReport, deleteReport,
      groups, addGroup, updateGroup, deleteGroup,
      categories, addCategory, updateCategory, deleteCategory,
      feedback, addFeedback,
      logs, logActivity, 
      backupData, restoreData, resetSystem,
      isLoading, connectionError
    }}>
      {children}
    </AuthContext.Provider>
  );
};
