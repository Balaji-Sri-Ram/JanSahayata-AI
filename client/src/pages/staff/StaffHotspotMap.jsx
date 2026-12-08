import React, { Suspense, lazy } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Building2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const AdminHotspotMap = lazy(() => import('../admin/AdminHotspotMap'));

export default function StaffHotspotMap() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const departmentName = user?.department?.name || 'Department';

  const rawLat = parseFloat(searchParams.get('lat'));
  const rawLng = parseFloat(searchParams.get('lng'));
  const focusLat = Number.isFinite(rawLat) ? rawLat : null;
  const focusLng = Number.isFinite(rawLng) ? rawLng : null;
  const focusComplaintId = searchParams.get('complaintId') || '';

  return (
    <div className="space-y-3 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          {focusComplaintId && (
            <Link
              to={`/staff/complaints/${encodeURIComponent(focusComplaintId)}`}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-slate-200 shadow-xs text-xs font-bold text-[#0b2545] hover:bg-slate-50 hover:text-blue-700 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to {focusComplaintId}</span>
            </Link>
          )}
          <Link
            to="/staff/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0b2545] hover:text-blue-700 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Officer Workspace</span>
          </Link>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold">
          <Building2 className="w-3.5 h-3.5" />
          <span>{departmentName} Only</span>
        </span>
      </div>

      <Suspense
        fallback={
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#0b2545] border-t-amber-500 rounded-full animate-spin mx-auto" />
            <p className="text-xs font-semibold text-slate-500">
              Loading {departmentName} Hotspot Map...
            </p>
          </div>
        }
      >
        <AdminHotspotMap
          mode="staff"
          departmentName={departmentName}
          focusLat={focusLat}
          focusLng={focusLng}
          focusComplaintId={focusComplaintId}
        />
      </Suspense>
    </div>
  );
}
