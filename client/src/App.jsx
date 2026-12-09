import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';
import Header from './components/Header';
import Footer from './components/Footer';
import StaffFooter from './components/StaffFooter';
import ScrollToTop from './components/ScrollToTop';
import SevaAssistant from './components/SevaAssistant';
import ScrollRestoration from './components/ScrollRestoration';
import ProtectedRoute from './components/ProtectedRoute';
import FirstTimePasswordResetModal from './components/FirstTimePasswordResetModal';
import AshokaEmblemLoader from './components/AshokaEmblemLoader';
import { useRealtimeEvents } from './hooks/useRealtimeEvents';

// Auth Pages
import CitizenLogin from './pages/auth/CitizenLogin';
import CitizenRegister from './pages/auth/CitizenRegister';
import StaffLogin from './pages/auth/StaffLogin';

// Citizen Pages
import CitizenHome from './pages/citizen/CitizenHome';
import CitizenDashboard from './pages/citizen/CitizenDashboard';
import ReportProblem from './pages/citizen/ReportProblem';
import MyComplaints from './pages/citizen/MyComplaints';
import ComplaintDetails from './pages/citizen/ComplaintDetails';
import TrackComplaint from './pages/citizen/TrackComplaint';
import HelpPage from './pages/citizen/HelpPage';
import VoiceHelpline from './pages/citizen/VoiceHelpline';
import StatesSolvedPage from './pages/citizen/StatesSolvedPage';
import CitizenProfile from './pages/citizen/CitizenProfile';

// Staff / Government Employee Pages
import StaffDashboard from './pages/staff/StaffDashboard';
import StaffComplaints from './pages/staff/StaffComplaints';
import StaffComplaintDetail from './pages/staff/StaffComplaintDetail';
import StaffHotspotMap from './pages/staff/StaffHotspotMap';
import StaffTransferRequests from './pages/staff/StaffTransferRequests';
import StaffReopenedCases from './pages/staff/StaffReopenedCases';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminAuditLogs from './pages/admin/AdminAuditLogs';
import AdminTransferRequests from './pages/admin/AdminTransferRequests';

// Legacy Railway Pages (backward compatibility)
import RailwayDashboard from './pages/railway/RailwayDashboard';
import RailwayComplaints from './pages/railway/RailwayComplaints';
import RailwayComplaintDetail from './pages/railway/RailwayComplaintDetail';

function NotFound() {
  return (
    <div className="py-20 text-center space-y-3">
      <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <span className="text-3xl font-bold text-slate-400">404</span>
      </div>
      <h2 className="text-xl font-bold text-slate-800">Page Not Found</h2>
      <p className="text-sm text-slate-500">The page you requested does not exist.</p>
      <a href="/" className="gov-btn-primary inline-flex mt-4 text-xs py-2 px-4">
        Return to Home
      </a>
    </div>
  );
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }
  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || String(error || 'Unknown render error'),
    };
  }
  componentDidCatch(error, info) {
    console.error('[AppErrorBoundary] Uncaught render error:', error, info?.componentStack);
    const prebootEl = document.getElementById('preboot-ashoka-loader');
    if (prebootEl && prebootEl.parentNode) {
      prebootEl.parentNode.removeChild(prebootEl);
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6 text-center">
          <div className="bg-white border border-slate-200 rounded-xl shadow-md p-6 max-w-md space-y-3">
            <h2 className="text-lg font-bold text-[#0b2545]">Something went wrong</h2>
            <p className="text-xs text-slate-600">
              An unexpected display error occurred. Please reload the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#0b2545] text-white text-xs font-semibold cursor-pointer"
            >
              Reload Portal
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const { user, token, role, isAuthenticated, loading, isSuperAdmin, isEmployee, isCitizen } = useAuth();
  useRealtimeEvents({ token, isAuthenticated, userRole: role });
  const { currentLang, reapplyTranslation } = useLanguage();
  const location = useLocation();

  // Re-apply active language translation to newly mounted route views immediately
  useEffect(() => {
    if (!currentLang || currentLang === 'en') return undefined;
    const rafId = window.requestAnimationFrame(() => {
      reapplyTranslation();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [location.pathname, location.search, currentLang, reapplyTranslation]);
  const authenticatedDashboardPath = isSuperAdmin
    ? '/admin/dashboard'
    : isEmployee
    ? '/staff/dashboard'
    : isCitizen
    ? '/citizen/dashboard'
    : null;

  // Check if viewing a standalone policy document (terms, privacy, website-policies, etc.)
  const searchParams = new URLSearchParams(location.search);
  const tabParam = searchParams.get('tab');
  const isPolicyDocPage = location.pathname === '/help' && Boolean(tabParam) && tabParam !== 'help';
  const isStaffLoginPage =
    location.pathname === '/staff/login' || location.pathname === '/staff-login';
  const hideSevaAssistant = isPolicyDocPage || isEmployee || isSuperAdmin || isStaffLoginPage;
  const hideFooterRoutes = [
    '/login',
    '/register',
    '/staff-login',
    '/report',
    '/report-problem',
    '/voice-helpline',
    '/ai-helpline',
    '/my-complaints',
  ];
  const shouldHideFooter =
    isPolicyDocPage ||
    hideFooterRoutes.includes(location.pathname) ||
    location.pathname.startsWith('/complaint/');

  const [hasPrebootOverlay] = useState(
    () => typeof document !== 'undefined' && Boolean(document.getElementById('preboot-ashoka-loader'))
  );
  const [minAnimationDone, setMinAnimationDone] = useState(false);
  const [loaderFadingOut, setLoaderFadingOut] = useState(false);
  const [showInitialLoader, setShowInitialLoader] = useState(true);

  useEffect(() => {
    const bootStart = (typeof window !== 'undefined' && window.__ASHOKA_BOOT_START__) || Date.now();
    const remaining = Math.max(0, 1650 - (Date.now() - bootStart));
    const timerId = window.setTimeout(() => {
      setMinAnimationDone(true);
    }, remaining);

    // Hard fail-safe: never allow the boot loader to remain stuck past 5s
    const failsafeId = window.setTimeout(() => {
      const prebootEl = document.getElementById('preboot-ashoka-loader');
      if (prebootEl && prebootEl.parentNode) {
        prebootEl.parentNode.removeChild(prebootEl);
      }
      setMinAnimationDone(true);
      setShowInitialLoader(false);
    }, 5000);

    return () => {
      window.clearTimeout(timerId);
      window.clearTimeout(failsafeId);
    };
  }, []);

  useEffect(() => {
    if (!loading && minAnimationDone && showInitialLoader) {
      const prebootEl = document.getElementById('preboot-ashoka-loader');
      if (prebootEl) {
        prebootEl.classList.add('is-fading');
      }
      setLoaderFadingOut(true);
      const hideTimer = window.setTimeout(() => {
        if (prebootEl && prebootEl.parentNode) {
          prebootEl.parentNode.removeChild(prebootEl);
        }
        setShowInitialLoader(false);
      }, 300);
      return () => window.clearTimeout(hideTimer);
    }
    return undefined;
  }, [loading, minAnimationDone, showInitialLoader]);

  if (showInitialLoader && !hasPrebootOverlay) {
    return <AshokaEmblemLoader fadingOut={loaderFadingOut} />;
  }

  return (
    <AppErrorBoundary>
      <div key={`app-${currentLang}`} className={`min-h-screen flex flex-col font-sans ${isPolicyDocPage ? 'bg-slate-900 text-white overflow-hidden' : 'bg-slate-100 text-slate-900'}`}>
      <ScrollRestoration />
      {user?.mustResetPassword && <FirstTimePasswordResetModal />}
      {!isPolicyDocPage && <Header key={`header-${currentLang}`} />}
      <main key={`main-${currentLang}`} className={isPolicyDocPage ? "flex-1 w-full h-screen overflow-hidden p-0 m-0 max-w-none" : "flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6"}>
        <Routes>
          {/* Public Routes */}
          <Route
            path="/"
            element={
              authenticatedDashboardPath ? (
                <Navigate to={authenticatedDashboardPath} replace />
              ) : (
                <CitizenHome />
              )
            }
          />
          <Route
            path="/home"
            element={
              <Navigate to={authenticatedDashboardPath || '/'} replace />
            }
          />
          <Route path="/login" element={<CitizenLogin />} />
          <Route path="/register" element={<CitizenRegister />} />
          <Route path="/staff/login" element={<StaffLogin />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/policies" element={<Navigate to="/help?tab=website-policies" replace />} />
          <Route path="/terms" element={<Navigate to="/help?tab=terms" replace />} />
          <Route path="/privacy" element={<Navigate to="/help?tab=privacy" replace />} />
          <Route path="/citizen-charter" element={<Navigate to="/help?tab=citizen-charter" replace />} />
          <Route path="/track" element={<TrackComplaint />} />
          <Route path="/states" element={<StatesSolvedPage />} />

          {/* Public Complaint Tracking (works without auth) */}
          <Route path="/complaint/:id" element={<ComplaintDetails />} />

          {/* Public Emergency Complaint Filing & AI Voice Helpline (No login required) */}
          <Route path="/report" element={<ReportProblem />} />
          <Route path="/report-problem" element={<Navigate to="/report" replace />} />
          <Route path="/voice-helpline" element={<VoiceHelpline />} />
          <Route path="/ai-helpline" element={<Navigate to="/voice-helpline" replace />} />

          {/* Citizen Protected Routes */}
          <Route
            path="/citizen/dashboard"
            element={
              <ProtectedRoute allowedRoles={['CITIZEN']}>
                <CitizenDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-complaints"
            element={
              <ProtectedRoute allowedRoles={['CITIZEN']}>
                <MyComplaints />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={['CITIZEN']}>
                <CitizenProfile />
              </ProtectedRoute>
            }
          />

          {/* Government Staff Routes */}
          <Route
            path="/staff/dashboard"
            element={
              <ProtectedRoute allowedRoles={['EMPLOYEE', 'SUPER_ADMIN']}>
                <StaffDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/complaints"
            element={
              <ProtectedRoute allowedRoles={['EMPLOYEE', 'SUPER_ADMIN']}>
                <StaffComplaints />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/complaints/:id"
            element={
              <ProtectedRoute allowedRoles={['EMPLOYEE', 'SUPER_ADMIN']}>
                <StaffComplaintDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/hotspots"
            element={
              <ProtectedRoute allowedRoles={['EMPLOYEE', 'SUPER_ADMIN']}>
                <StaffHotspotMap />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/transfers"
            element={
              <ProtectedRoute allowedRoles={['EMPLOYEE', 'SUPER_ADMIN']}>
                <StaffTransferRequests />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/reopened"
            element={
              <ProtectedRoute allowedRoles={['EMPLOYEE', 'SUPER_ADMIN']}>
                <StaffReopenedCases />
              </ProtectedRoute>
            }
          />

          {/* Super Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/audit-logs"
            element={
              <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                <AdminAuditLogs />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/transfers"
            element={
              <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                <AdminTransferRequests />
              </ProtectedRoute>
            }
          />

          {/* Legacy Railway Routes (backward compatibility) */}
          <Route path="/railway-dashboard" element={<Navigate to="/staff/dashboard" replace />} />
          <Route path="/railway-dashboard/complaints" element={<Navigate to="/staff/complaints" replace />} />
          <Route
            path="/railway-dashboard/complaints/:id"
            element={
              <ProtectedRoute allowedRoles={['EMPLOYEE', 'SUPER_ADMIN']}>
                <RailwayComplaintDetail />
              </ProtectedRoute>
            }
          />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!shouldHideFooter &&
        (isSuperAdmin || isEmployee ? (
          <StaffFooter key={`staff-footer-${currentLang}`} />
        ) : (
          <Footer key={`footer-${currentLang}`} />
        ))}
      {!hideSevaAssistant && !showInitialLoader && <SevaAssistant />}
      {!isPolicyDocPage && !showInitialLoader && <ScrollToTop />}
      </div>
    </AppErrorBoundary>
  );
}
