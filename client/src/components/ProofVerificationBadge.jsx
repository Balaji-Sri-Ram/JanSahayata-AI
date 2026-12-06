import React from 'react';
import { MapPinCheck, MapPinOff } from 'lucide-react';

export default function ProofVerificationBadge({ proofVerification, size = 'sm' }) {
  if (!proofVerification || !proofVerification.checkedAt) {
    return null;
  }

  const { withinRange, distanceMeters } = proofVerification;
  const sizeClass = size === 'sm' ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  if (withinRange) {
    return (
      <span
        className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap rounded-md border bg-emerald-50 text-emerald-800 border-emerald-200 ${sizeClass}`}
        title="Officer's location matched the reported complaint site within 150 m"
      >
        <MapPinCheck className="w-3.5 h-3.5 shrink-0" />
        <span>
          Verified: {distanceMeters !== null && distanceMeters !== undefined ? `${distanceMeters} m` : 'within 150 m'} from the reported spot
        </span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap rounded-md border bg-red-50 text-red-700 border-red-200 ${sizeClass}`}
      title="Officer's resolution location was out of range or unavailable"
    >
      <MapPinOff className="w-3.5 h-3.5 shrink-0" />
      <span>
        Location not verified{distanceMeters !== null && distanceMeters !== undefined ? ` (${distanceMeters} m away)` : ''}
      </span>
    </span>
  );
}
