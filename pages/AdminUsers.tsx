
import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole, User, UserGroup } from '../types';
import { Icons } from '../constants';

interface ImportResult {
    email: string;
    name: string;
    status: 'SUCCESS' | 'ERROR' | 'SKIPPED';
    action: 'CREATED' | 'UPDATED' | 'NONE';
    message: string;
}

export const AdminUsers = () => {
  const { users, groups, addUser, updateUser, deleteUser, addGroup, updateGroup, deleteGroup } = useAuth();
  const [activeTab, setActiveTab] = useState<'USERS' | 'GROUPS'>('USERS');

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'CREATE_USER' | 'EDIT_USER' | 'CREATE_GROUP' | 'EDIT_GROUP'>('CREATE_USER');
  const [isSaving, setIsSaving] = useState(false);

  // Import State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importResults, setImportResults] = useState<ImportResult[] | null>(null);
  const [isProcessingImport, setIsProcessingImport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [userForm, setUserForm] = useState<Partial<User>>({ name: '', email: '', role: UserRole.STAFF, groupIds: [], isActive: true });
  const [newPassword, setNewPassword] = useState('');
  const [groupForm, setGroupForm] = useState<Partial<UserGroup>>({ name: '', description: '' });

  // --- HELPER: CSV PARSING ---
  // Handle CSV lines ensuring commas inside quotes are respected
  const parseCSVLine = (text: string) => {
    const result = [];
    let start = 0;
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
        if (text[i] === '"') inQuotes = !inQuotes;
        else if (text[i] === ',' && !inQuotes) {
            result.push(text.substring(start, i).replace(/^"|"$/g, '').replace(/""/g, '"').trim());
            start = i + 1;
        }
    }
    result.push(text.substring(start).replace(/^"|"$/g, '').replace(/""/g, '"').trim());
    return result;
  };

  // --- ACTIONS ---
  const openCreateUser = () => {
      setUserForm({ name: '', email: '', role: UserRole.STAFF, groupIds: [], isActive: true });
      setNewPassword(''); 
      setDrawerMode('CREATE_USER');
      setIsDrawerOpen(true);
  };
  const openEditUser = (u: User) => {
      setUserForm({ ...u, groupIds: u.groupIds || [] }); // Ensure groupIds is array
      setNewPassword('');
      setDrawerMode('EDIT_USER');
      setIsDrawerOpen(true);
  };
  const openCreateGroup = () => {
      setGroupForm({ name: '', description: '' });
      setDrawerMode('CREATE_GROUP');
      setIsDrawerOpen(true);
  };
  const openEditGroup = (g: UserGroup) => {
      setGroupForm({ ...g });
      setDrawerMode('EDIT_GROUP');
      setIsDrawerOpen(true);
  };
  const closeDrawer = () => setIsDrawerOpen(false);

  // --- HANDLERS ---
  const toggleUserGroup = (groupId: string) => {
      const currentGroups = userForm.groupIds || [];
      const newGroups = currentGroups.includes(groupId)
          ? currentGroups.filter(id => id !== groupId)
          : [...currentGroups, groupId];
      setUserForm({ ...userForm, groupIds: newGroups });
  };

  const handleSaveUser = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsSaving(true);
      try {
          if (drawerMode === 'CREATE_USER') {
              if (!newPassword || newPassword.length < 6) {
                  alert("Vui lòng nhập mật khẩu khởi tạo (tối thiểu 6 ký tự).");
                  setIsSaving(false);
                  return;
              }
              const placeholderId = userForm.email?.replace(/[@.]/g, '_') || 'temp_id';
              const newUser: User = {
                  id: placeholderId,
                  email: userForm.email!,
                  name: userForm.name!,
                  role: userForm.role!,
                  isActive: userForm.isActive!,
                  isTwoFactorEnabled: false,
                  groupIds: userForm.groupIds
              };
              await addUser(newUser, newPassword);
          } else if (drawerMode === 'EDIT_USER' && userForm.id) {
              await updateUser(userForm.id, userForm);
          }
          closeDrawer();
      } catch (err: any) { 
          // Error handled in context
      }
      finally { setIsSaving(false); }
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsSaving(true);
      try {
          if (drawerMode === 'CREATE_GROUP') {
              await addGroup({ id: Math.random().toString(36).substr(2, 9), name: groupForm.name!, description: groupForm.description });
          } else if (drawerMode === 'EDIT_GROUP' && groupForm.id) {
              await updateGroup(groupForm.id, groupForm);
          }
          closeDrawer();
      } catch (err: any) { }
      finally { setIsSaving(false); }
  };

  // --- IMPORT LOGIC ---
  const downloadTemplate = () => {
      const headers = "Họ và tên,Email,Vai trò,Phân nhóm (Các nhóm cách nhau bằng dấu chấm phẩy)";
      const examples = [
          "Nguyễn Văn A,nhanvien@vnpt.com,STAFF,Phòng Kinh Doanh;Phòng Kỹ Thuật",
          "Trần Thị B,quanly@vnpt.com,MANAGER,Ban Giám Đốc",
          "Lê Văn C,admin@vnpt.com,ADMIN,"
      ];
      // Add BOM for Excel to read UTF-8 correctly
      const content = "\ufeff" + [headers, ...examples].join("\n");
      const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "template_import_nguoi_dung.csv";
      link.click();
  };

  const processImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setIsProcessingImport(true);
      setImportResults(null);
      const results: ImportResult[] = [];
      const reader = new FileReader();

      reader.onload = async (event) => {
          const text = event.target?.result as string;
          if (!text) return;

          const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
          // Skip header row
          const dataLines = lines.slice(1);

          for (const line of dataLines) {
              const cols = parseCSVLine(line);
              if (cols.length < 2) continue; // Skip invalid lines

              const [name, email, roleStr, groupsStr] = cols;
              const cleanEmail = email.trim().toLowerCase();
              const cleanName = name.trim();
              
              if (!cleanEmail || !cleanEmail.includes('@')) {
                  results.push({ email: cleanEmail || 'Unknown', name: cleanName, status: 'ERROR', action: 'NONE', message: 'Email không hợp lệ' });
                  continue;
              }

              // Determine Role
              let role = UserRole.STAFF;
              if (roleStr?.toUpperCase() === 'ADMIN') role = UserRole.ADMIN;
              else if (roleStr?.toUpperCase() === 'MANAGER') role = UserRole.MANAGER;

              // Determine Groups (Map Names to IDs)
              const groupIds: string[] = [];
              if (groupsStr) {
                  const groupNames = groupsStr.split(';').map(g => g.trim().toLowerCase());
                  groups.forEach(g => {
                      if (groupNames.includes(g.name.toLowerCase())) {
                          groupIds.push(g.id);
                      }
                  });
              }

              // Check if user exists
              const existingUser = users.find(u => u.email.toLowerCase() === cleanEmail);

              try {
                  if (existingUser) {
                      // UPDATE
                      await updateUser(existingUser.id, {
                          name: cleanName,
                          role: role,
                          groupIds: groupIds // Overwrite groups based on file, or you could merge them
                      });
                      results.push({ email: cleanEmail, name: cleanName, status: 'SUCCESS', action: 'UPDATED', message: 'Cập nhật thông tin thành công' });
                  } else {
                      // CREATE
                      const placeholderId = cleanEmail.replace(/[@.]/g, '_');
                      const defaultPassword = 'Vnpt@123'; // Default password for imported users
                      const newUser: User = {
                          id: placeholderId,
                          email: cleanEmail,
                          name: cleanName,
                          role: role,
                          isActive: true,
                          isTwoFactorEnabled: false,
                          groupIds: groupIds
                      };
                      await addUser(newUser, defaultPassword);
                      results.push({ email: cleanEmail, name: cleanName, status: 'SUCCESS', action: 'CREATED', message: `Tạo mới thành công. Pass mặc định: ${defaultPassword}` });
                  }
              } catch (err: any) {
                  results.push({ email: cleanEmail, name: cleanName, status: 'ERROR', action: existingUser ? 'UPDATED' : 'CREATED', message: err.message || 'Lỗi hệ thống' });
              }
          }

          setImportResults(results);
          setIsProcessingImport(false);
          if (fileInputRef.current) fileInputRef.current.value = ''; // Reset input
      };

      reader.readAsText(file);
  };

  return (
    <div className="relative h-full flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
            <h1 className="text-2xl font-bold text-slate-900">Quản lý Truy cập</h1>
            <p className="text-sm text-slate-500 mt-1">Quản lý người dùng, nhóm và phân quyền hệ thống.</p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg">
            <button onClick={() => setActiveTab('USERS')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${activeTab === 'USERS' ? 'bg-white shadow-sm' : 'text-slate-500'}`}>Người Dùng</button>
            <button onClick={() => setActiveTab('GROUPS')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${activeTab === 'GROUPS' ? 'bg-white shadow-sm' : 'text-slate-500'}`}>Nhóm</button>
        </div>
      </div>

      {/* Users Table */}
      {activeTab === 'USERS' && (
          <div className="animate-fade-in">
               <div className="flex justify-between items-center mb-4">
                   <div className="relative w-64"><Icons.Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" /><input className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm" placeholder="Tìm kiếm..." /></div>
                   <div className="flex space-x-2">
                       <button onClick={() => setIsImportModalOpen(true)} className="px-4 py-2 border bg-white rounded-lg text-sm flex items-center hover:bg-slate-50 transition"><Icons.Upload className="w-4 h-4 mr-2" /> Import CSV</button>
                       <button onClick={openCreateUser} className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm flex items-center shadow-md shadow-brand-200 hover:bg-brand-700 transition"><Icons.Users className="w-4 h-4 mr-2" /> Thêm Tài Khoản</button>
                   </div>
               </div>
               <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 border-b">
                            <tr>
                              <th className="p-4 text-xs font-bold text-slate-500 uppercase">Nhân viên</th>
                              <th className="p-4 text-xs font-bold text-slate-500 uppercase">Vai trò</th>
                              <th className="p-4 text-xs font-bold text-slate-500 uppercase">Nhóm</th>
                              <th className="p-4 text-xs font-bold text-slate-500 uppercase">Trạng thái</th>
                              <th className="p-4 text-right"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {users.map(u => (
                                <tr key={u.id} className="hover:bg-slate-50">
                                    <td className="p-4 flex items-center"><div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-600 mr-3">{u.name.charAt(0)}</div><div><div className="font-medium text-sm">{u.name}</div><div className="text-xs text-slate-500">{u.email}</div></div></td>
                                    <td className="p-4"><span className="text-xs bg-slate-100 px-2 py-1 rounded font-medium">{u.role}</span></td>
                                    <td className="p-4">
                                        <div className="flex flex-wrap gap-1">
                                            {(u.groupIds || []).map(gid => {
                                                const g = groups.find(gr => gr.id === gid);
                                                return g ? <span key={gid} className="text-[10px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-100 whitespace-nowrap">{g.name}</span> : null;
                                            })}
                                            {(!u.groupIds || u.groupIds.length === 0) && <span className="text-[10px] text-slate-400 italic">--</span>}
                                        </div>
                                    </td>
                                    <td className="p-4"><span className={`text-xs px-2 py-1 rounded font-bold ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{u.isActive ? 'Active' : 'Disabled'}</span></td>
                                    <td className="p-4 text-right space-x-2"><button onClick={() => openEditUser(u)} title="Sửa"><Icons.Edit className="w-4 h-4 text-slate-400 hover:text-brand-600" /></button><button onClick={() => deleteUser(u.id)} title="Xóa"><Icons.Trash className="w-4 h-4 text-slate-400 hover:text-red-600" /></button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
               </div>
          </div>
      )}

      {/* Groups View */}
      {activeTab === 'GROUPS' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {groups.map(g => (
                  <div key={g.id} className="bg-white p-4 rounded-lg border shadow-sm relative group hover:shadow-md transition">
                      <div className="absolute top-4 right-4 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={()=>openEditGroup(g)}><Icons.Edit className="w-4 h-4 text-slate-400 hover:text-brand-600" /></button></div>
                      <div className="flex items-center mb-2">
                          <Icons.Group className="w-5 h-5 text-brand-500 mr-2" />
                          <h4 className="font-bold text-slate-800">{g.name}</h4>
                      </div>
                      <p className="text-sm text-slate-500 line-clamp-2">{g.description}</p>
                  </div>
              ))}
              <button onClick={openCreateGroup} className="border-2 border-dashed border-slate-300 rounded-lg flex items-center justify-center text-slate-500 hover:border-brand-500 hover:text-brand-600 h-32 transition bg-slate-50/50">
                  <div className="text-center">
                      <Icons.Upload className="w-6 h-6 mx-auto mb-1" />
                      <span className="text-sm font-medium">Thêm Nhóm</span>
                  </div>
              </button>
          </div>
      )}

      {/* Drawer */}
      {isDrawerOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden">
              <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity" onClick={closeDrawer}></div>
              <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl flex flex-col animate-slide-in-right transform transition-transform duration-300">
                   <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                       <h2 className="text-lg font-bold text-slate-800">{drawerMode.includes('CREATE') ? 'Thêm Mới' : 'Cập nhật'}</h2>
                       <button onClick={closeDrawer} className="text-slate-400 hover:text-slate-600"><Icons.X className="w-5 h-5" /></button>
                   </div>
                   
                   <div className="flex-1 overflow-y-auto p-6">
                       {(drawerMode.includes('USER')) ? (
                           <form id="userForm" onSubmit={handleSaveUser} className="space-y-4">
                               <div><label className="label-std">Họ tên</label><input required className="input-std" value={userForm.name} onChange={e=>setUserForm({...userForm, name:e.target.value})} /></div>
                               <div><label className="label-std">Email</label><input required type="email" className="input-std" value={userForm.email} onChange={e=>setUserForm({...userForm, email:e.target.value})} disabled={drawerMode === 'EDIT_USER'} /></div>
                               <div><label className="label-std">Vai trò</label><select className="input-std" value={userForm.role} onChange={e=>setUserForm({...userForm, role:e.target.value as any})}><option value="STAFF">Staff</option><option value="MANAGER">Manager</option><option value="ADMIN">Admin</option></select></div>
                               
                               {/* Group Selection */}
                               <div>
                                   <label className="label-std mb-2">Phân nhóm chức năng</label>
                                   <div className="border border-slate-300 rounded-lg p-3 max-h-48 overflow-y-auto bg-slate-50 custom-scrollbar">
                                       {groups.length === 0 ? (
                                           <p className="text-xs text-slate-400 text-center py-4">Chưa có nhóm nào được tạo.</p>
                                       ) : (
                                           groups.map(g => (
                                               <label key={g.id} className="flex items-start space-x-3 p-2 hover:bg-white rounded cursor-pointer transition mb-1 border border-transparent hover:border-slate-100">
                                                   <input
                                                       type="checkbox"
                                                       className="mt-1 rounded text-brand-600 focus:ring-brand-500 border-slate-300"
                                                       checked={(userForm.groupIds || []).includes(g.id)}
                                                       onChange={() => toggleUserGroup(g.id)}
                                                   />
                                                   <div className="flex-1">
                                                       <div className="text-sm font-medium text-slate-700">{g.name}</div>
                                                       <div className="text-[10px] text-slate-500 leading-tight">{g.description || 'Không có mô tả'}</div>
                                                   </div>
                                               </label>
                                           ))
                                       )}
                                   </div>
                                   <p className="text-[10px] text-slate-500 mt-1.5 flex items-center"><Icons.ShieldCheck className="w-3 h-3 mr-1" /> Người dùng sẽ thừa hưởng quyền xem báo cáo từ các nhóm này.</p>
                               </div>

                               {/* Password Field (Only for Create) */}
                               {drawerMode === 'CREATE_USER' && (
                                   <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100 mt-6">
                                       <label className="label-std text-indigo-900">Mật khẩu khởi tạo <span className="text-red-500">*</span></label>
                                       <input required type="text" className="input-std border-indigo-200 focus:ring-indigo-500" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Tối thiểu 6 ký tự" />
                                       <p className="text-[10px] text-indigo-600 mt-1">Hệ thống sẽ tự động tạo tài khoản này trên Firebase Auth.</p>
                                   </div>
                               )}
                           </form>
                       ) : (
                           <form id="groupForm" onSubmit={handleSaveGroup} className="space-y-4">
                               <div><label className="label-std">Tên Nhóm</label><input required className="input-std" value={groupForm.name} onChange={e=>setGroupForm({...groupForm, name:e.target.value})} /></div>
                               <div><label className="label-std">Mô tả</label><textarea rows={3} className="input-std" value={groupForm.description} onChange={e=>setGroupForm({...groupForm, description:e.target.value})} /></div>
                           </form>
                       )}
                   </div>
                   
                   <div className="p-4 border-t border-slate-100 flex justify-end space-x-3 bg-slate-50">
                       <button onClick={closeDrawer} className="px-4 py-2 border bg-white rounded-lg text-sm text-slate-600 hover:bg-slate-100">Hủy</button>
                       <button 
                        onClick={drawerMode.includes('USER') ? handleSaveUser : handleSaveGroup} 
                        className="btn-primary" 
                        disabled={isSaving}
                       >
                           {isSaving ? 'Đang lưu...' : 'Lưu Thay Đổi'}
                       </button>
                   </div>
              </div>
          </div>
      )}
      
      {/* Import Modal */}
      {isImportModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl flex flex-col max-h-[90vh]">
                  {/* Header */}
                  <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                      <div>
                          <h3 className="font-bold text-xl text-slate-800">Import Người dùng từ CSV</h3>
                          <p className="text-sm text-slate-500">Tạo mới hoặc cập nhật hàng loạt người dùng.</p>
                      </div>
                      <button onClick={() => { setIsImportModalOpen(false); setImportResults(null); }} className="p-2 hover:bg-slate-100 rounded-full">
                          <Icons.X className="w-5 h-5 text-slate-500" />
                      </button>
                  </div>

                  {/* Body */}
                  <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                      {!importResults ? (
                          <div className="space-y-8">
                              {/* Step 1: Guide */}
                              <div className="space-y-4">
                                  <div className="flex items-center space-x-3">
                                      <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center font-bold">1</div>
                                      <h4 className="font-bold text-slate-800">Chuẩn bị file CSV</h4>
                                  </div>
                                  <div className="pl-11">
                                      <p className="text-sm text-slate-600 mb-3">Tải file mẫu để đảm bảo định dạng đúng. Các cột bắt buộc: Họ tên, Email, Vai trò.</p>
                                      <button onClick={downloadTemplate} className="text-sm text-brand-600 font-bold hover:underline flex items-center">
                                          <Icons.Download className="w-4 h-4 mr-1" /> Tải file mẫu (.csv)
                                      </button>
                                      
                                      <div className="mt-4 bg-yellow-50 border border-yellow-100 p-3 rounded text-xs text-yellow-800">
                                          <strong>Quy tắc xử lý:</strong>
                                          <ul className="list-disc pl-4 mt-1 space-y-1">
                                              <li><strong>Email:</strong> Là khóa duy nhất (Key).</li>
                                              <li><strong>Nếu Email đã tồn tại:</strong> Hệ thống sẽ CẬP NHẬT thông tin (Tên, Vai trò, Nhóm).</li>
                                              <li><strong>Nếu Email chưa tồn tại:</strong> Hệ thống sẽ TẠO MỚI với mật khẩu mặc định là <code className="bg-yellow-100 px-1 rounded">Vnpt@123</code>.</li>
                                          </ul>
                                      </div>
                                  </div>
                              </div>

                              {/* Step 2: Upload */}
                              <div className="space-y-4">
                                  <div className="flex items-center space-x-3">
                                      <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center font-bold">2</div>
                                      <h4 className="font-bold text-slate-800">Tải lên và Xử lý</h4>
                                  </div>
                                  <div className="pl-11">
                                      {isProcessingImport ? (
                                          <div className="flex flex-col items-center justify-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-300">
                                              <Icons.Refresh className="w-8 h-8 text-brand-500 animate-spin mb-2" />
                                              <p className="text-sm font-medium text-slate-600">Đang xử lý dữ liệu...</p>
                                          </div>
                                      ) : (
                                          <div className="relative group">
                                              <input 
                                                  type="file" 
                                                  accept=".csv" 
                                                  ref={fileInputRef} 
                                                  onChange={processImportFile} 
                                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                              />
                                              <div className="flex flex-col items-center justify-center py-10 bg-slate-50 rounded-lg border-2 border-dashed border-slate-300 group-hover:border-brand-500 group-hover:bg-brand-50 transition">
                                                  <Icons.Upload className="w-8 h-8 text-slate-400 group-hover:text-brand-500 mb-2" />
                                                  <p className="text-sm font-medium text-slate-700">Kéo thả file CSV vào đây hoặc <span className="text-brand-600">click để chọn</span></p>
                                              </div>
                                          </div>
                                      )}
                                  </div>
                              </div>
                          </div>
                      ) : (
                          <div className="space-y-4">
                              <div className="flex justify-between items-center">
                                  <h4 className="font-bold text-slate-800">Kết quả Import</h4>
                                  <div className="space-x-2 text-xs">
                                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded">Thành công: {importResults.filter(r => r.status === 'SUCCESS').length}</span>
                                      <span className="px-2 py-1 bg-red-100 text-red-700 rounded">Lỗi: {importResults.filter(r => r.status === 'ERROR').length}</span>
                                  </div>
                              </div>
                              
                              <div className="border border-slate-200 rounded-lg overflow-hidden max-h-[400px] overflow-y-auto">
                                  <table className="w-full text-left text-sm">
                                      <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                                          <tr>
                                              <th className="p-3 font-bold text-slate-600">Email</th>
                                              <th className="p-3 font-bold text-slate-600">Họ tên</th>
                                              <th className="p-3 font-bold text-slate-600">Hành động</th>
                                              <th className="p-3 font-bold text-slate-600">Thông báo</th>
                                          </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                          {importResults.map((res, idx) => (
                                              <tr key={idx} className={res.status === 'ERROR' ? 'bg-red-50' : 'bg-white'}>
                                                  <td className="p-3 font-mono text-xs">{res.email}</td>
                                                  <td className="p-3">{res.name}</td>
                                                  <td className="p-3">
                                                      {res.action === 'CREATED' && <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-bold">Tạo mới</span>}
                                                      {res.action === 'UPDATED' && <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded text-xs font-bold">Cập nhật</span>}
                                                      {res.action === 'NONE' && <span className="px-2 py-0.5 bg-slate-200 text-slate-600 rounded text-xs">Bỏ qua</span>}
                                                  </td>
                                                  <td className={`p-3 text-xs ${res.status === 'ERROR' ? 'text-red-600 font-bold' : 'text-slate-500'}`}>
                                                      {res.status === 'SUCCESS' && <Icons.ShieldCheck className="w-3 h-3 inline mr-1 text-green-500" />}
                                                      {res.message}
                                                  </td>
                                              </tr>
                                          ))}
                                      </tbody>
                                  </table>
                              </div>
                              <div className="flex justify-end pt-4">
                                  <button onClick={() => setImportResults(null)} className="mr-3 px-4 py-2 text-slate-600 hover:bg-slate-100 rounded">Import file khác</button>
                                  <button onClick={() => setIsImportModalOpen(false)} className="px-4 py-2 bg-brand-600 text-white rounded font-medium">Hoàn tất</button>
                              </div>
                          </div>
                      )}
                  </div>
              </div>
          </div>
      )}

      <style>{`.input-std { @apply w-full border rounded p-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none; } .label-std { @apply block text-xs font-bold uppercase mb-1 text-slate-600; } .btn-primary { @apply bg-brand-600 text-white p-2 rounded font-bold hover:bg-brand-700 transition; } .custom-scrollbar::-webkit-scrollbar { width: 6px; } .custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; } .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }`}</style>
    </div>
  );
};
