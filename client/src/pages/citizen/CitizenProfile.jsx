import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/api';
import ChangePasswordModal from '../../components/ChangePasswordModal';
import CitizenEmailChangeModal from '../../components/CitizenEmailChangeModal';
import {
  User,
  Mail,
  Phone,
  KeyRound,
  Pencil,
  Check,
  X,
  ShieldCheck,
  AlertTriangle,
  Trash2,
  Eye,
  EyeOff,
  ArrowLeft,
  Calendar,
  Loader2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function CitizenProfile() {
  const { user, updateUser, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  // Name editing state
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name || '');
  const [savingName, setSavingName] = useState(false);

  // Phone editing state (only active when user.phone is present)
  const [editingPhone, setEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState(user?.phone || '');
  const [savingPhone, setSavingPhone] = useState(false);

  // Feedback banner
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  // Security modals & status
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [pendingEmailRequest, setPendingEmailRequest] = useState(null);

  // Danger Zone delete confirmation modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    setNameInput(user?.name || '');
    setPhoneInput(user?.phone || '');
  }, [user?.name, user?.phone]);

  useEffect(() => {
    let active = true;
    authApi
      .getCitizenEmailChangeStatus()
      .then((res) => {
        if (active && res.data?.success) {
          setPendingEmailRequest(res.data.data || null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showEmailModal]);

  const hasPhone = Boolean(user?.phone && user.phone.trim());
  const initials = (user?.name || 'C')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : 'Registered Citizen';

  const handleSaveName = async (e) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (trimmed.length < 2) {
      setFeedback({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    if (trimmed === user?.name) {
      setEditingName(false);
      return;
    }

    setSavingName(true);
    setFeedback(null);
    try {
      const res = await authApi.updateProfile({ name: trimmed });
      if (res.data?.success && res.data.user) {
        updateUser(res.data.user);
        setEditingName(false);
        setFeedback({ type: 'success', text: 'Your full name has been updated.' });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update name. Please try again.'
      });
    } finally {
      setSavingName(false);
    }
  };

  const handleSavePhone = async (e) => {
    e.preventDefault();
    const trimmed = phoneInput.trim();
    if (!/^[+]?[\d\s-]{10,15}$/.test(trimmed)) {
      setFeedback({
        type: 'error',
        text: 'Please enter a valid phone number (e.g., 9876543210 or +91 9876543210).'
      });
      return;
    }
    if (trimmed === user?.phone) {
      setEditingPhone(false);
      return;
    }

    setSavingPhone(true);
    setFeedback(null);
    try {
      const res = await authApi.updateProfile({ phone: trimmed });
      if (res.data?.success && res.data.user) {
        updateUser(res.data.user);
        setEditingPhone(false);
        setFeedback({ type: 'success', text: 'Your phone number has been updated.' });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update phone number.'
      });
    } finally {
      setSavingPhone(false);
    }
  };

  const openDeleteModal = () => {
    setDeleteConfirmText('');
    setDeletePassword('');
    setShowDeletePassword(false);
    setDeleteError('');
    setShowDeleteModal(true);
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (deleteConfirmText.trim() !== 'DELETE') {
      setDeleteError('Please type DELETE in uppercase to confirm.');
      return;
    }
    if (!deletePassword) {
      setDeleteError('Please enter your current password.');
      return;
    }

    setDeletingAccount(true);
    setDeleteError('');
    try {
      const res = await authApi.deleteAccount({ password: deletePassword });
      if (res.data?.success) {
        await logout();
        navigate('/', { replace: true });
      }
    } catch (err) {
      setDeleteError(
        err.response?.data?.message || 'Could not delete account. Please verify your password.'
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/citizen/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b2545] hover:text-[#004c91] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Citizen Dashboard</span>
        </Link>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Citizen Profile & Account Settings
        </span>
      </div>

      {/* Profile Header Card */}
      <section className="rounded-xl bg-[#0b2545] text-white border border-slate-800 shadow-md overflow-hidden">
        <div className="h-1.5 flex">
          <div className="flex-1 bg-[#FF9933]" />
          <div className="flex-1 bg-white" />
          <div className="flex-1 bg-[#138808]" />
        </div>
        <div className="p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-white/15 border-2 border-white/30 flex items-center justify-center text-xl font-bold text-white shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-white truncate">
                  {user?.name || 'Citizen User'}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified Citizen
                </span>
              </div>
              <p className="text-sm text-slate-300 truncate mt-0.5">{user?.email}</p>
              <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-300" />
                  Member since {joinedDate}
                </span>
                {hasPhone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-sky-300" />
                    {user.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="alert"
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-current/70 hover:text-current p-1"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Personal Information Card */}
      <section className="rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2.5">
          <User className="w-4 h-4 text-[#004c91]" />
          <h2 className="text-sm font-bold text-[#0b2545] uppercase tracking-wider">
            Personal Details
          </h2>
        </div>

        <div className="divide-y divide-slate-200">
          {/* Edit Name Row */}
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Full Name
              </p>
              {editingName ? (
                <form onSubmit={handleSaveName} className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    maxLength={80}
                    autoFocus
                    className="w-full sm:max-w-sm px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#004c91] focus:border-[#004c91]"
                    placeholder="Enter your full name"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={savingName}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0b2545] hover:bg-[#163b6b] text-white text-xs font-semibold transition-colors disabled:opacity-60"
                    >
                      {savingName ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNameInput(user?.name || '');
                        setEditingName(false);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <p className="text-base font-semibold text-slate-900">{user?.name}</p>
              )}
            </div>

            {!editingName && (
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setEditingName(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0b2545] text-xs font-semibold transition-colors shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Name
              </button>
            )}
          </div>

          {/* Change Phone Number Row (Editable if present during registration/login) */}
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Phone Number
              </p>
              {hasPhone ? (
                editingPhone ? (
                  <form onSubmit={handleSavePhone} className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      maxLength={15}
                      autoFocus
                      className="w-full sm:max-w-sm px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#004c91] focus:border-[#004c91]"
                      placeholder="e.g. 9876543210"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={savingPhone}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0b2545] hover:bg-[#163b6b] text-white text-xs font-semibold transition-colors disabled:opacity-60"
                      >
                        {savingPhone ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPhoneInput(user?.phone || '');
                          setEditingPhone(false);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-base font-semibold text-slate-900">{user.phone}</p>
                )
              ) : (
                <p className="text-sm text-slate-500 italic">
                  No phone number was provided during registration.
                </p>
              )}
            </div>

            {hasPhone && !editingPhone && (
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setEditingPhone(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0b2545] text-xs font-semibold transition-colors shrink-0"
              >
                <Phone className="w-3.5 h-3.5" />
                Change Phone Number
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Security & Login Credentials Card */}
      <section className="rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#004c91]" />
          <h2 className="text-sm font-bold text-[#0b2545] uppercase tracking-wider">
            Account Security & Credentials
          </h2>
        </div>

        <div className="divide-y divide-slate-200">
          {/* Change Email Row */}
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Registered Email Address
              </p>
              <p className="text-base font-semibold text-slate-900">{user?.email}</p>
              {pendingEmailRequest && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2.5 py-1 inline-block mt-1">
                  Pending admin review to change email to{' '}
                  <span className="font-semibold">{pendingEmailRequest.requestedEmail}</span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowEmailModal(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0b2545] hover:bg-[#163b6b] text-white text-xs font-semibold transition-colors shrink-0"
            >
              <Mail className="w-3.5 h-3.5" />
              Change Email
            </button>
          </div>

          {/* Change Password Row */}
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Account Password
              </p>
              <p className="text-base font-semibold text-slate-700 tracking-widest">
                ••••••••••••
              </p>
              <p className="text-xs text-slate-500">
                Verified via OTP sent to your registered email address.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswordModal(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0b2545] text-xs font-semibold transition-colors shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Change Password
            </button>
          </div>
        </div>
      </section>

      {/* Danger Zone Card */}
      <section className="rounded-xl bg-white border border-red-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-red-50/80 border-b border-red-200 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-red-600" />
          <h2 className="text-sm font-bold text-red-700 uppercase tracking-wider">
            Danger Zone
          </h2>
        </div>
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h3 className="text-base font-bold text-slate-900">Delete Citizen Account</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Permanently remove your citizen account and sign out from the JanSahayata portal.
              This action cannot be undone.
            </p>
          </div>
          <button
            type="button"
            onClick={openDeleteModal}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition-colors shrink-0"
          >
            <Trash2 className="w-4 h-4" />
            Delete Account
          </button>
        </div>
      </section>

      {/* Existing Verified Email & Password Modals */}
      <CitizenEmailChangeModal
        isOpen={showEmailModal}
        onClose={() => {
          setShowEmailModal(false);
          refreshUser();
        }}
      />
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />

      {/* Second Confirmation Modal for Account Deletion */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-modal-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white border border-red-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-red-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                <h3 id="delete-account-modal-title" className="text-sm font-bold uppercase tracking-wider">
                  Confirm Account Deletion
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !deletingAccount && setShowDeleteModal(false)}
                className="text-white/80 hover:text-white"
                aria-label="Close confirmation dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDeleteAccount} className="p-5 space-y-4">
              <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800 leading-relaxed">
                Are you sure you want to permanently delete your account (
                <span className="font-semibold">{user?.email}</span>)? You will lose access to
                your citizen dashboard and saved profile immediately.
              </div>

              {deleteError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Type <span className="font-bold text-red-600">DELETE</span> to confirm
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Enter your current password
                </label>
                <div className="relative">
                  <input
                    type={showDeletePassword ? 'text' : 'password'}
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Current password"
                    className="w-full px-3 py-2 pr-10 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDeletePassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                    aria-label={showDeletePassword ? 'Hide password' : 'Show password'}
                  >
                    {showDeletePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    deletingAccount ||
                    deleteConfirmText.trim() !== 'DELETE' ||
                    !deletePassword
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deletingAccount ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      Permanently Delete
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
