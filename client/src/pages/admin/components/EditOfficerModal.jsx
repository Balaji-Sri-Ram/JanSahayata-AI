import React, { useState, useEffect } from "react";
import {
  Building2, UserPlus, CheckCircle2, AlertTriangle, RefreshCw, X, User, Lock, Mail, Phone, Briefcase, Edit2, Key
} from "lucide-react";
import { adminApi } from "../../../services/api";

export default function EditOfficerModal({ officer, onClose, onUpdated }) {
  const [form, setForm] = useState({
    name: officer.name || '',
    phone: officer.phone || '',
    designation: officer.designation || '',
    departmentId: officer.department?.id || 'railway',
    status: officer.status || 'Active',
    resetPassword: false
  });
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  useEffect(() => {
    adminApi.getDepartments().then(res => {
      if (res.data?.success) {
        const deptList = Object.values(res.data.departments || res.data.data || {});
        if (deptList.length > 0) setDepartments(deptList);
      }
    }).catch(() => {});
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || form.name.trim().length < 2) {
      setError('Please provide a valid officer name.');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.updateEmployee(officer._id, form);
      if (res.data?.success) {
        const updated = res.data.data || res.data.employee || { ...officer, ...form };
        setSuccessMsg(res.data.message || 'Officer profile updated successfully.');
        onUpdated && onUpdated(updated);
        setTimeout(() => {
          onClose();
        }, 1200);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update officer profile.');
    } finally {
      setLoading(false);
    }
  };

  const fallbackDepts = [
    { id: 'railway', code: 'RLY', name: 'Railway Department' },
    { id: 'water', code: 'WTR', name: 'Water Supply & Sewerage Board' },
    { id: 'municipal', code: 'MUN', name: 'Municipal Corporation' },
    { id: 'roads', code: 'RDS', name: 'Roads & Transport Department' },
    { id: 'electricity', code: 'ELE', name: 'Electricity Board (DISCOM)' },
    { id: 'health', code: 'HLT', name: 'Public Health & Sanitation' }
  ];

  const deptOptions = departments.length > 0 ? departments : fallbackDepts;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden transition-all duration-200 animate-in fade-in zoom-in-95 my-auto">
        
        {/* Tricolor National Accent Strip */}
        <div className="h-1 bg-gradient-to-r from-[#ff671f] via-white to-[#046a38]" />

        {/* Modal Header */}
        <div className="bg-[#0b2545] p-5 sm:p-6 text-white flex items-start justify-between gap-4 border-b border-[#163b6b]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-900 text-[10px] font-black uppercase tracking-wider">
                Officer Management
              </span>
              <span className="text-[11px] text-slate-300 font-medium">
                DARPG • Officer Directory
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center gap-2 mt-1">
              <Edit2 className="w-5 h-5 text-amber-400 shrink-0" />
              <span>Manage Officer Account</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Update designation, assigned department, contact info, or dispatch a temporary credentials reset.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2 shadow-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 flex items-start gap-2 shadow-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span className="font-bold">{successMsg}</span>
            </div>
          )}

          {/* Quick Officer Identity Badge */}
          <div className="mb-5 p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3 text-xs">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-bold text-[#0b2545] bg-white px-2 py-0.5 rounded border border-slate-200 shadow-xs">
                  {officer.employeeId || 'ID PENDING'}
                </span>
                <span className="font-bold text-slate-900">{officer.name}</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[11px] mt-1">
                <Mail className="w-3 h-3 text-slate-400" />
                <span>{officer.email}</span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold ${
                form.status === 'Active'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                  : 'bg-red-50 text-red-700 border border-red-300'
              }`}>
                {form.status}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Officer Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Officer Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  className="gov-input pl-9 text-xs py-2 w-full"
                  placeholder="e.g. Allada Pavan"
                />
              </div>
            </div>

            {/* Phone & Designation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Contact Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    className="gov-input pl-9 text-xs py-2 w-full font-mono"
                    placeholder="+91 94400 55667"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Designation / Role
                </label>
                <div className="relative">
                  <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    name="designation"
                    value={form.designation}
                    onChange={handleChange}
                    className="gov-input pl-9 text-xs py-2 w-full"
                    placeholder="e.g. Assistant Divisional Engineer"
                  />
                </div>
              </div>
            </div>

            {/* Department & Account Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Assigned Department <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <select
                    name="departmentId"
                    value={form.departmentId}
                    onChange={handleChange}
                    className="gov-input pl-9 text-xs py-2 w-full font-medium"
                  >
                    {deptOptions.map(dept => (
                      <option key={dept.id || dept.code} value={dept.id}>
                        {dept.name} ({dept.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Account Status <span className="text-red-500">*</span>
                </label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="gov-input text-xs py-2 w-full font-medium"
                >
                  <option value="Active">Active (Permitted to Resolve Cases)</option>
                  <option value="Disabled">Disabled (Suspended from Portal)</option>
                </select>
              </div>
            </div>

            {/* Password Reset Security Option */}
            <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  name="resetPassword"
                  checked={form.resetPassword}
                  onChange={handleChange}
                  className="mt-0.5 rounded border-amber-300 text-amber-600 focus:ring-amber-500 w-4 h-4"
                />
                <div className="text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Key className="w-3.5 h-3.5 text-amber-600" />
                    <span>Reset & Dispatch New Temporary Password</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                    Auto-generates a secure confidential password and immediately sends official credentials to <span className="font-mono font-bold text-slate-800">{officer.email}</span>. The officer will be required to create their own password on next login.
                  </p>
                </div>
              </label>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="gov-btn-secondary text-xs py-2 px-4 text-slate-600 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="bg-[#0b2545] hover:bg-[#163b6b] text-white font-bold text-xs px-5 py-2 rounded-lg shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
                    <span>Saving Changes...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Save Officer Profile</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
}
