import React, { useState, useEffect } from "react";
import {
  Building2, UserPlus, CheckCircle2, AlertCircle, AlertTriangle, RefreshCw, X, User, Lock, Mail, Phone, Briefcase, Edit2, Key, ShieldCheck
} from "lucide-react";
import { adminApi } from "../../../services/api";

export default function CreateEmployeeModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    designation: '',
    departmentId: '',
    phone: ''
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [createdOfficer, setCreatedOfficer] = useState(null);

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
        setDepartments(deptList);
      }
    }).catch(() => {});
  }, []);

  const validateField = (name, value) => {
    let err = '';
    if (name === 'name') {
      if (!value || value.trim().length < 3) {
        err = 'Full name must be at least 3 characters long.';
      } else if (!/^[a-zA-Z\s.]+$/.test(value.trim())) {
        err = 'Name can only contain alphabetic letters, dots, and spaces.';
      }
    } else if (name === 'email') {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!value || !emailRegex.test(value.trim())) {
        err = 'Please enter a valid official email (e.g. officer@department.gov.in).';
      }
    } else if (name === 'departmentId') {
      if (!value) {
        err = 'Please select an assigned Government Department.';
      }
    } else if (name === 'phone') {
      if (value && value.trim()) {
        const digits = value.replace(/\D/g, '').replace(/^(91|0)/, '');
        if (digits.length !== 10) {
          err = 'Mobile number must be exactly 10 digits.';
        } else if (!/^[6-9]/.test(digits)) {
          err = 'Indian mobile numbers must start with 6, 7, 8, or 9.';
        }
      }
    }
    setFieldErrors(prev => ({ ...prev, [name]: err }));
    return !err;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let formattedValue = value;
    if (name === 'phone') {
      // Allow only numbers, space, and leading '+'
      formattedValue = value.replace(/[^\d\s+]/g, '');
      // Limit to 14 chars (+91 XXXXX XXXXX)
      if (formattedValue.length > 14) return;
    }
    setForm(prev => ({ ...prev, [name]: formattedValue }));
    validateField(name, formattedValue);
  };

  const validateAll = () => {
    const errors = {};
    if (!form.name || form.name.trim().length < 3) {
      errors.name = 'Full name must be at least 3 characters long.';
    } else if (!/^[a-zA-Z\s.]+$/.test(form.name.trim())) {
      errors.name = 'Name can only contain alphabetic letters, dots, and spaces.';
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!form.email || !emailRegex.test(form.email.trim())) {
      errors.email = 'Please enter a valid official email address.';
    }

    if (!form.departmentId) {
      errors.departmentId = 'Please select an assigned Department.';
    }

    if (form.phone && form.phone.trim()) {
      const digits = form.phone.replace(/\D/g, '').replace(/^(91|0)/, '');
      if (digits.length !== 10 || !/^[6-9]/.test(digits)) {
        errors.phone = 'Mobile number must be a valid 10-digit Indian number (e.g. 98480 22334).';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAll()) {
      setError('Please correct the validation errors below before submitting.');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.createEmployee(form);
      if (res.data?.success) {
        const officer = res.data.data || res.data.employee || { name: form.name, email: form.email };
        setCreatedOfficer(officer);
        onCreated && onCreated(officer);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register officer account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain">
      <div className="bg-white w-full max-w-2xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden transition-all duration-200 animate-in fade-in zoom-in-95 my-auto">
        
        {/* Tricolor National Accent Strip */}
        <div className="h-1 bg-gradient-to-r from-[#ff671f] via-white to-[#046a38]" />

        {/* Modal Header with High-Contrast White Text */}
        <div className="bg-[#0b2545] p-5 sm:p-6 text-white flex items-start justify-between gap-4 border-b border-[#163b6b]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-900 text-[10px] font-black uppercase tracking-wider">
                Authority Onboarding
              </span>
              <span className="text-[11px] text-slate-300 font-medium">
                Government of India • DARPG
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center gap-2 mt-1">
              <UserPlus className="w-5 h-5 text-amber-400 shrink-0" />
              <span>Add Department Officer</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Create an official employee account and designate departmental grievance redressal authority.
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
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2.5 shadow-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          {createdOfficer ? (
            <div className="py-6 text-center space-y-4 animate-in fade-in duration-200">
              <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-sm border border-emerald-200">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">Officer Registered Successfully</h4>
                <p className="text-xs text-slate-500 mt-1">
                  The designated officer has been assigned to the department directory.
                </p>
              </div>

              <div className="max-w-md mx-auto p-4 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Official ID:</span>
                  <span className="font-mono font-bold text-[#0b2545]">{createdOfficer.employeeId || 'Generated'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Officer Name:</span>
                  <span className="font-bold text-slate-900">{createdOfficer.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Official Email:</span>
                  <span className="font-mono text-slate-700">{createdOfficer.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Department:</span>
                  <span className="font-semibold text-blue-700">{createdOfficer.department?.name || form.departmentId}</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-slate-200">
                  <span className="text-slate-500">Welcome Email:</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Dispatched via Gmail to {createdOfficer.email}
                  </span>
                </div>
                <div className="p-2.5 bg-amber-50 rounded-lg border border-amber-200 text-[11px] text-amber-900 mt-2">
                  <strong>🔒 Confidential Password:</strong> The temporary access password was generated automatically by the server and sent directly to <strong>{createdOfficer.email}</strong>. Even Super Admin does not know this password.
                </div>
                <div className="flex justify-between items-center pt-1">
                  <span className="text-slate-500">First-Time Login:</span>
                  <span className="text-amber-800 font-semibold text-[11px] bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    Mandatory Password Reset Active
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="gov-btn-primary text-xs py-2.5 px-6 font-bold"
                >
                  Done & Return to Directory
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* 1. Officer Full Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Officer Full Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      name="name"
                      required
                      value={form.name}
                      onChange={handleChange}
                      placeholder="e.g. K. Kiran Sai Karthik"
                      className={`gov-input pl-9 text-xs py-2 w-full ${fieldErrors.name ? 'border-red-500 focus:border-red-500 focus:ring-red-200 bg-red-50/20' : ''}`}
                    />
                  </div>
                  {fieldErrors.name && (
                    <p className="text-[11px] text-red-600 font-medium mt-1 animate-in fade-in">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                {/* 2. Official Email */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Official Email <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="email"
                      name="email"
                      required
                      value={form.email}
                      onChange={handleChange}
                      placeholder="officer.railway@jansahayata.gov.in"
                      className={`gov-input pl-9 text-xs py-2 w-full ${fieldErrors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-200 bg-red-50/20' : ''}`}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p className="text-[11px] text-red-600 font-medium mt-1 animate-in fade-in">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                {/* 3. Assigned Department */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Assigned Department <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <select
                      name="departmentId"
                      required
                      value={form.departmentId}
                      onChange={handleChange}
                      className={`gov-select pl-9 text-xs py-2 w-full ${fieldErrors.departmentId ? 'border-red-500 focus:border-red-500 focus:ring-red-200 bg-red-50/20' : ''}`}
                    >
                      <option value="">Choose a Department...</option>
                      <option value="railway">Railway Department (RLY)</option>
                      <option value="water_supply">Water Supply & Sewerage Board (WTR)</option>
                      <option value="municipality">Municipal Corporation (MUN)</option>
                      <option value="roads_infra">Roads & Infrastructure PWD (RDS)</option>
                      <option value="electricity">Electricity Board DISCOM (ELE)</option>
                      <option value="health_sanitation">Public Health & Sanitation (HLT)</option>
                    </select>
                  </div>
                  {fieldErrors.departmentId && (
                    <p className="text-[11px] text-red-600 font-medium mt-1 animate-in fade-in">
                      {fieldErrors.departmentId}
                    </p>
                  )}
                </div>

                {/* 4. Designation / Role */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Official Designation
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      name="designation"
                      value={form.designation}
                      onChange={handleChange}
                      placeholder="e.g. Assistant Executive Engineer"
                      className="gov-input pl-9 text-xs py-2 w-full"
                    />
                  </div>
                </div>

                {/* 5. Official Phone */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Official Phone / Mobile
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+91 98480 22334"
                      className={`gov-input pl-9 text-xs py-2 w-full ${fieldErrors.phone ? 'border-red-500 focus:border-red-500 focus:ring-red-200 bg-red-50/20' : ''}`}
                    />
                  </div>
                  {fieldErrors.phone ? (
                    <p className="text-[11px] text-red-600 font-medium mt-1 animate-in fade-in">
                      {fieldErrors.phone}
                    </p>
                  ) : (
                    <p className="text-[10px] text-slate-400 mt-1">
                      10-digit Indian mobile number
                    </p>
                  )}
                </div>

              </div>

              {/* Informational Guidance Box */}
              <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-3 shadow-sm">
                <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-[#0b2545]">
                    Automated & Confidential Government Password Generation:
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    A cryptographically randomized temporary password will be generated automatically and dispatched directly via Gmail to <strong>{form.email || "the officer's official email"}</strong>.
                  </p>
                  <p className="text-[11px] text-blue-800 leading-relaxed font-semibold">
                    🔒 For security compliance, even administrators (including Super Admin) will not know this password. Upon first sign-in, the officer will be prompted to set their private permanent password.
                  </p>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="border-t border-slate-200 pt-4 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-black text-xs px-5 py-2 rounded-lg shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{loading ? 'Registering Officer...' : 'Register Officer'}</span>
                </button>
              </div>

            </form>
          )}

        </div>

      </div>
    </div>
  );
}

// ─── Manage Officer Modal (Profile, Department & Temporary Password Reset) ─────
