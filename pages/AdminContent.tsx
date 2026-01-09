
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole, ReportConfig, ReportCategory } from '../types';
import { Icons } from '../constants';

export const AdminContent = () => {
  const { reports, categories, groups, users, addReport, updateReport, deleteReport, addCategory, updateCategory, deleteCategory } = useAuth();
  
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(categories.length > 0 ? categories[0].id : null);
  
  // --- DRAWER STATE ---
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'CATEGORY' | 'REPORT'>('REPORT');
  
  const [catForm, setCatForm] = useState<Partial<ReportCategory>>({ name: '', description: '', order: 1 });
  const [repForm, setRepForm] = useState<Partial<ReportConfig>>({ 
      title: '', type: 'SHEET', url: '', description: '', 
      allowedGroupIds: [], allowedUserIds: [] 
  });
  
  // Track if we are editing (ID exists) or creating (ID null)
  const [editingId, setEditingId] = useState<string | null>(null);

  // --- ACTIONS ---
  const openCreateCategory = () => {
      setCatForm({ name: '', description: '', order: categories.length + 1 });
      setEditingId(null);
      setDrawerMode('CATEGORY');
      setIsDrawerOpen(true);
  };

  const openEditCategory = (c: ReportCategory) => {
      setCatForm({ ...c });
      setEditingId(c.id);
      setDrawerMode('CATEGORY');
      setIsDrawerOpen(true);
  };

  const openCreateReport = () => {
      setRepForm({ 
          title: '', type: 'SHEET', url: '', description: '', 
          categoryId: selectedCategoryId || '',
          allowedGroupIds: [], allowedUserIds: [] 
      });
      setEditingId(null);
      setDrawerMode('REPORT');
      setIsDrawerOpen(true);
  };

  const openEditReport = (r: ReportConfig) => {
      setRepForm({ ...r });
      setEditingId(r.id);
      setDrawerMode('REPORT');
      setIsDrawerOpen(true);
  };

  const closeDrawer = () => setIsDrawerOpen(false);

  // --- SAVE HANDLERS ---
  const handleSave = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
          if (drawerMode === 'CATEGORY') {
              if (editingId) await updateCategory(editingId, catForm);
              else await addCategory({ id: Math.random().toString(36).substr(2, 9), ...catForm } as ReportCategory);
          } else {
              if (!repForm.categoryId) { alert("Vui lòng chọn danh mục"); return; }
              const payload = { ...repForm } as ReportConfig;
              if (editingId) await updateReport(editingId, payload);
              else await addReport({ id: Math.random().toString(36).substr(2, 9), ...payload });
          }
          closeDrawer();
      } catch (err: any) { alert(err.message); }
  };

  const handleDeleteCategory = async (id: string) => {
      const hasReports = reports.some(r => r.categoryId === id);
      if (hasReports) { alert("Không thể xóa danh mục đang chứa báo cáo."); return; }
      if (window.confirm("Xóa danh mục này?")) await deleteCategory(id);
  };

  const toggleRepGroup = (gid: string) => {
      const current = repForm.allowedGroupIds || [];
      const updated = current.includes(gid) ? current.filter(id => id !== gid) : [...current, gid];
      setRepForm({ ...repForm, allowedGroupIds: updated });
  };
  const toggleRepUser = (uid: string) => {
      const current = repForm.allowedUserIds || [];
      const updated = current.includes(uid) ? current.filter(id => id !== uid) : [...current, uid];
      setRepForm({ ...repForm, allowedUserIds: updated });
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-6 relative">
      
      {/* LEFT: Categories Sidebar */}
      <div className="w-72 flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex-shrink-0">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-slate-800 text-sm uppercase tracking-wide">Danh mục</h2>
              <button onClick={openCreateCategory} className="p-1.5 hover:bg-white hover:shadow-sm rounded text-slate-500 hover:text-brand-600 transition">
                  <Icons.Library className="w-4 h-4" />
              </button>
          </div>
          <div className="overflow-y-auto flex-1 p-2 space-y-1 custom-scrollbar">
              {categories.map(cat => (
                  <div 
                    key={cat.id} 
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`p-3 rounded-lg cursor-pointer flex justify-between items-center group transition-all ${selectedCategoryId === cat.id ? 'bg-brand-50 border border-brand-200 shadow-sm' : 'hover:bg-slate-50 border border-transparent'}`}
                  >
                      <div className="flex items-center overflow-hidden">
                          <Icons.Folder className={`w-4 h-4 mr-3 flex-shrink-0 ${selectedCategoryId === cat.id ? 'text-brand-500' : 'text-slate-400'}`} />
                          <div className="truncate">
                              <div className={`text-sm font-medium ${selectedCategoryId === cat.id ? 'text-brand-700' : 'text-slate-700'}`}>{cat.name}</div>
                          </div>
                      </div>
                      <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                           <button onClick={(e) => { e.stopPropagation(); openEditCategory(cat); }} className="p-1 text-slate-400 hover:text-brand-600"><Icons.Edit className="w-3 h-3" /></button>
                           <button onClick={(e) => { e.stopPropagation(); handleDeleteCategory(cat.id); }} className="p-1 text-slate-400 hover:text-red-600"><Icons.Trash className="w-3 h-3" /></button>
                      </div>
                  </div>
              ))}
          </div>
      </div>

      {/* RIGHT: Reports Grid */}
      <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          {selectedCategoryId ? (
              <>
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-white">
                    <div>
                        <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-0.5">Nội dung trong</p>
                        <h2 className="text-xl font-bold text-slate-900">{categories.find(c => c.id === selectedCategoryId)?.name}</h2>
                    </div>
                    <button onClick={openCreateReport} className="btn-primary flex items-center shadow-sm">
                        <Icons.Library className="w-4 h-4 mr-2" /> Thêm Báo cáo
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                     <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
                        {reports.filter(r => r.categoryId === selectedCategoryId).map(report => (
                            <div key={report.id} className="bg-white border border-slate-200 rounded-xl p-5 hover:border-brand-300 hover:shadow-md transition-all group flex flex-col">
                                <div className="flex justify-between items-start mb-3">
                                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide ${
                                        report.type === 'SHEET' ? 'bg-green-50 text-green-700 border border-green-100' : 
                                        report.type === 'POWERBI' ? 'bg-yellow-50 text-yellow-700 border border-yellow-100' : 'bg-purple-50 text-purple-700 border border-purple-100'
                                    }`}>{report.type}</span>
                                    <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => openEditReport(report)} className="p-1.5 hover:bg-slate-100 rounded text-slate-500"><Icons.Edit className="w-4 h-4" /></button>
                                        <button onClick={() => { if(window.confirm('Xóa?')) deleteReport(report.id) }} className="p-1.5 hover:bg-red-50 rounded text-red-500"><Icons.Trash className="w-4 h-4" /></button>
                                    </div>
                                </div>
                                <h3 className="font-bold text-slate-800 text-sm mb-2 line-clamp-1" title={report.title}>{report.title}</h3>
                                <p className="text-xs text-slate-500 line-clamp-2 mb-4 flex-1">{report.description}</p>
                                
                                {/* Footer Info */}
                                <div className="pt-3 border-t border-slate-50 flex items-center justify-between mt-auto">
                                    <div className="flex items-center space-x-2">
                                        {(report.allowedGroupIds?.length || 0) > 0 && (
                                            <div className="flex items-center text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded" title="Phân quyền theo Nhóm">
                                                <Icons.Group className="w-3 h-3 mr-1" />
                                                {report.allowedGroupIds?.length}
                                            </div>
                                        )}
                                        {(report.allowedUserIds?.length || 0) > 0 && (
                                            <div className="flex items-center text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded" title="Phân quyền theo Người dùng">
                                                <Icons.Users className="w-3 h-3 mr-1" />
                                                {report.allowedUserIds?.length}
                                            </div>
                                        )}
                                        {(!report.allowedGroupIds?.length && !report.allowedUserIds?.length) && (
                                             <span className="text-[10px] text-red-400 italic">Chưa phân quyền</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {reports.filter(r => r.categoryId === selectedCategoryId).length === 0 && (
                            <div className="col-span-full flex flex-col items-center justify-center py-16 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                                <Icons.FileSpreadsheet className="w-10 h-10 mb-3 opacity-20" />
                                <p className="text-sm">Chưa có báo cáo nào trong danh mục này.</p>
                                <button onClick={openCreateReport} className="mt-3 text-brand-600 text-xs font-bold hover:underline">Tạo báo cáo ngay</button>
                            </div>
                        )}
                     </div>
                </div>
              </>
          ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-50/50">
                  <Icons.Folder className="w-16 h-16 mb-4 opacity-10" />
                  <p className="font-medium">Chọn một danh mục bên trái để quản lý nội dung.</p>
              </div>
          )}
      </div>

      {/* --- DRAWER (SLIDE-OVER) --- */}
      {isDrawerOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden">
              <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity" onClick={closeDrawer}></div>
              
              <div className="absolute inset-y-0 right-0 max-w-lg w-full flex">
                  <div className="w-full h-full bg-white shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out animate-slide-in-right">
                      {/* Drawer Header */}
                      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                          <h2 className="text-lg font-bold text-slate-900">
                              {drawerMode === 'CATEGORY' ? (editingId ? 'Cập nhật Danh mục' : 'Thêm Danh mục Mới') : (editingId ? 'Cập nhật Báo cáo' : 'Thêm Báo cáo Mới')}
                          </h2>
                          <button onClick={closeDrawer} className="text-slate-400 hover:text-slate-600 p-1">
                              <Icons.X className="w-5 h-5" />
                          </button>
                      </div>

                      {/* Drawer Body */}
                      <div className="flex-1 overflow-y-auto p-6">
                          <form id="contentForm" onSubmit={handleSave} className="space-y-6">
                              {drawerMode === 'CATEGORY' ? (
                                  <>
                                      <div>
                                          <label className="label-std">Tên Danh mục <span className="text-red-500">*</span></label>
                                          <input required className="input-std" value={catForm.name} onChange={e => setCatForm({...catForm, name: e.target.value})} placeholder="Vd: Tài chính Q4" />
                                      </div>
                                      <div>
                                          <label className="label-std">Mô tả</label>
                                          <textarea rows={3} className="input-std" value={catForm.description} onChange={e => setCatForm({...catForm, description: e.target.value})} placeholder="Mô tả ngắn gọn..." />
                                      </div>
                                  </>
                              ) : (
                                  <>
                                      <div>
                                          <label className="label-std">Tiêu đề Báo cáo <span className="text-red-500">*</span></label>
                                          <input required className="input-std" value={repForm.title} onChange={e => setRepForm({...repForm, title: e.target.value})} />
                                      </div>
                                      
                                      <div className="grid grid-cols-2 gap-4">
                                          <div>
                                              <label className="label-std">Loại báo cáo</label>
                                              <select className="input-std" value={repForm.type} onChange={e => setRepForm({...repForm, type: e.target.value as any})}>
                                                  <option value="SHEET">Google Sheet</option>
                                                  <option value="POWERBI">Power BI</option>
                                                  <option value="CUSTOM">Custom Embed</option>
                                              </select>
                                          </div>
                                          <div>
                                              <label className="label-std">Danh mục cha</label>
                                              <select className="input-std" value={repForm.categoryId} onChange={e => setRepForm({...repForm, categoryId: e.target.value})}>
                                                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                              </select>
                                          </div>
                                      </div>

                                      <div>
                                          <label className="label-std">URL Embed <span className="text-red-500">*</span></label>
                                          <input required className="input-std font-mono text-xs" value={repForm.url} onChange={e => setRepForm({...repForm, url: e.target.value})} placeholder="https://..." />
                                      </div>
                                      
                                      <div>
                                          <label className="label-std">Mô tả</label>
                                          <textarea rows={2} className="input-std" value={repForm.description} onChange={e => setRepForm({...repForm, description: e.target.value})} />
                                      </div>

                                      <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 space-y-4">
                                          <h4 className="label-std text-slate-800 border-b border-slate-200 pb-2">Ma trận Phân quyền</h4>
                                          
                                          {/* Groups Permission */}
                                          <div>
                                              <p className="text-xs font-bold text-slate-500 mb-2">Cho phép Nhóm (Groups)</p>
                                              <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                                                  {groups.map(g => (
                                                      <label key={g.id} className="flex items-center space-x-2 p-2 bg-white rounded border border-slate-200 cursor-pointer hover:border-indigo-300">
                                                          <input type="checkbox" className="rounded text-indigo-600" checked={(repForm.allowedGroupIds || []).includes(g.id)} onChange={() => toggleRepGroup(g.id)} />
                                                          <span className="text-xs truncate">{g.name}</span>
                                                      </label>
                                                  ))}
                                              </div>
                                          </div>

                                          {/* Users Permission */}
                                          <div>
                                              <p className="text-xs font-bold text-slate-500 mb-2 mt-4">Cho phép Người dùng cụ thể (Exceptions)</p>
                                              <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                                                  {users.map(u => (
                                                      <label key={u.id} className="flex items-center space-x-2 p-2 bg-white rounded border border-slate-200 cursor-pointer hover:border-indigo-300">
                                                          <input type="checkbox" className="rounded text-indigo-600" checked={(repForm.allowedUserIds || []).includes(u.id)} onChange={() => toggleRepUser(u.id)} />
                                                          <div className="truncate">
                                                              <div className="text-xs font-medium truncate">{u.name}</div>
                                                              <div className="text-[10px] text-slate-400 truncate">{u.email}</div>
                                                          </div>
                                                      </label>
                                                  ))}
                                              </div>
                                          </div>
                                      </div>
                                  </>
                              )}
                          </form>
                      </div>

                      {/* Drawer Footer */}
                      <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end space-x-3">
                          <button onClick={closeDrawer} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 text-sm font-medium">Hủy bỏ</button>
                          <button type="submit" form="contentForm" className="btn-primary flex items-center">
                              <Icons.Send className="w-4 h-4 mr-2" /> Lưu lại
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      <style>{`
        .input-std { @apply w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition; }
        .label-std { @apply block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5; }
        .btn-primary { @apply px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-medium transition shadow-sm; }
        @keyframes slide-in-right { from { transform: translateX(100%); } to { transform: translateX(0); } }
        .animate-slide-in-right { animation: slide-in-right 0.3s ease-out; }
      `}</style>
    </div>
  );
};
