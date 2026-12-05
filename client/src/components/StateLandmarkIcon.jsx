import React from 'react';

/**
 * Detailed blue-line architectural landmark SVG icons using currentColor
 * so they match civic blueprint line art by default and transition cleanly to white on hover.
 */
export default function StateLandmarkIcon({
  type = 'civic-hall',
  className = 'w-12 h-12',
  strokeWidth = '1.25',
}) {
  const strokeProps = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  switch (type) {
    case 'india-gate':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Base steps & ground line */}
          <path {...strokeProps} d="M8 55h48M13 55v-3h10v3M41 55v-3h10v3" />
          {/* Main left & right piers */}
          <path {...strokeProps} d="M15 52V25h34v27" />
          <path {...strokeProps} d="M18 52V31M22 52V31M42 52V31M46 52V31" />
          <path {...strokeProps} d="M15 39h9M40 39h9M15 34h9M40 34h9" />
          {/* Central tall archway & keystone */}
          <path {...strokeProps} d="M24 52V36a8 8 0 0 1 16 0v16" />
          <path {...strokeProps} d="M26 52V37a6 6 0 0 1 12 0v15" />
          <path {...strokeProps} d="M30 28h4v4h-4z" />
          {/* Side medallions */}
          <circle cx="19.5" cy="29" r="1.5" {...strokeProps} />
          <circle cx="44.5" cy="29" r="1.5" {...strokeProps} />
          {/* Cornice & frieze */}
          <path {...strokeProps} d="M13 25h38M14 22h36v3H14z" />
          <path {...strokeProps} d="M17 22v3M21 22v3M25 22v3M29 22v3M33 22v3M37 22v3M41 22v3M45 22v3" />
          {/* Stepped upper attic & crown */}
          <path {...strokeProps} d="M16 22v-4h32v4M19 18v-4h26v4M23 14v-3h18v3M27 11V9h10v2" />
          <path {...strokeProps} d="M27 15.5h10v2H27z" />
          <circle cx="22.5" cy="16" r="1.2" {...strokeProps} />
          <circle cx="41.5" cy="16" r="1.2" {...strokeProps} />
        </svg>
      );

    case 'gateway-arch':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 55h48M11 55V29h42v26" />
          {/* Side wings & arches */}
          <path {...strokeProps} d="M15 55V41a4 4 0 0 1 8 0v14M41 55V41a4 4 0 0 1 8 0v14" />
          <path {...strokeProps} d="M15 35h8M41 35h8" />
          {/* Central monumental arch */}
          <path {...strokeProps} d="M25 55V37a7 7 0 0 1 14 0v18" />
          <path {...strokeProps} d="M27 55V38a5 5 0 0 1 10 0v17" />
          {/* Cornice & upper central dome */}
          <path {...strokeProps} d="M10 29h44M13 25h38v4H13z" />
          <path {...strokeProps} d="M14 25v-5l2-2 2 2v5M46 25v-5l2-2 2 2v5" />
          <path {...strokeProps} d="M22 25v-4h20v4M25 21a7 7 0 0 1 14 0" />
          <path {...strokeProps} d="M32 10v4M30 12h4" />
          <path {...strokeProps} d="M25 29v26M39 29v26" />
        </svg>
      );

    case 'heritage-pavilion':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 55h48M13 55V27h38v28" />
          <path {...strokeProps} d="M11 27h42M14 23h36v4H14z" />
          {/* Upper clock tower / pavilion */}
          <path {...strokeProps} d="M22 23V14h20v9M26 14v-3h12v3M32 7v4" />
          <circle cx="32" cy="18.5" r="2.5" {...strokeProps} />
          <path {...strokeProps} d="M32 17v1.5l1 1" />
          {/* Side turrets */}
          <path {...strokeProps} d="M15 23v-4h4v4M45 23v-4h4v4" />
          {/* Triple lower arches & columns */}
          <path {...strokeProps} d="M17 55V41a3 3 0 0 1 6 0v14M28 55V39a4 4 0 0 1 8 0v16M41 55V41a3 3 0 0 1 6 0v14" />
          <path {...strokeProps} d="M17 33h6M28 31h8M41 33h6M25 27v28M39 27v28" />
        </svg>
      );

    case 'dome-arch':
    case 'charminar-arch':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 55h48M16 55V28h32v27" />
          {/* Left & right minarets */}
          <path {...strokeProps} d="M13 55V17h5v38M46 55V17h5v38" />
          <path {...strokeProps} d="M12.5 17l3-6 3 6M45.5 17l3-6 3 6M13 28h5M46 28h5M13 40h5M46 40h5" />
          {/* Central facade & domes */}
          <path {...strokeProps} d="M18 28h28M20 24h24v4H20z" />
          <path {...strokeProps} d="M25 24c0-4.5 3.1-8 7-8s7 3.5 7 8M32 13v3" />
          <path {...strokeProps} d="M26 55V38a6 6 0 0 1 12 0v17M22 33h20" />
        </svg>
      );

    case 'temple-gopuram':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 55h48M15 55l4-34h26l4 34" />
          <path {...strokeProps} d="M17 47h30M18 40h28M19 33h26M20 26h24" />
          <path {...strokeProps} d="M22 21v-5h20v5M25 16v-4h14v4M29 10h6M32 7v5" />
          <path {...strokeProps} d="M27 55V42h10v13M23 55V48M41 55V48" />
        </svg>
      );

    case 'vidhana-domes':
    case 'memorial-hall':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 55h48M12 55V31h40v24" />
          <path {...strokeProps} d="M10 31h44M21 31c0-6.5 4.9-12 11-12s11 5.5 11 12" />
          <path {...strokeProps} d="M32 13v6M14 31v-6h4v6M46 31v-6h4v6" />
          <path {...strokeProps} d="M19 55V38M25 55V38M32 55V38M39 55V38M45 55V38" />
          <path {...strokeProps} d="M16 38h32" />
        </svg>
      );

    case 'stupa-dome':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 55h48M14 55V42h36v13" />
          <path {...strokeProps} d="M17 42c0-10 6.7-18 15-18s15 8 15 18" />
          <path {...strokeProps} d="M26 24v-5h12v5M32 11v8M28 14h8M29 17h6" />
          <path {...strokeProps} d="M27 55v-9h10v9M19 46h26" />
        </svg>
      );

    case 'hill-pavilion':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 55h48M10 47l12-16 8 9 10-14 14 21" />
          <path {...strokeProps} d="M21 55V38h22v17M18 38l14-8 14 8" />
          <path {...strokeProps} d="M29 55v-9h6v9M24 44h3M37 44h3" />
        </svg>
      );

    case 'coastal-arch':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 51c6-3 12 3 18 0s12 3 18 0 10-2 12 0" />
          <path {...strokeProps} d="M15 45V27h34v18M13 27l19-11 19 11" />
          <path {...strokeProps} d="M27 45V35a5 5 0 0 1 10 0v10M20 45V34M44 45V34" />
          <path {...strokeProps} d="M32 11v5" />
        </svg>
      );

    case 'civic-hall':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 55h48M13 55V30h38v25" />
          <path {...strokeProps} d="M10 30l22-13 22 13M13 34h38" />
          <path {...strokeProps} d="M32 11v6M20 55V37M28 55V37M36 55V37M44 55V37" />
        </svg>
      );
  }
}
