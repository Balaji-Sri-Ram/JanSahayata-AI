import React from 'react';

/**
 * Clean line-art Indian architectural landmark SVG icons using currentColor
 * so they transition smoothly between civic navy (#0b2545) and white on hover.
 */
export default function StateLandmarkIcon({ type = 'civic-hall', className = 'w-11 h-11' }) {
  const strokeProps = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.6',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  switch (type) {
    case 'india-gate':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M10 54h44M14 54V22h36v32" />
          <path {...strokeProps} d="M12 22h40M16 17h32v5H16zM22 12h20v5H22z" />
          <path {...strokeProps} d="M25 54V37a7 7 0 0 1 14 0v17" />
          <path {...strokeProps} d="M19 30h4M41 30h4M19 38h3M42 38h3M20 22v32M44 22v32" />
        </svg>
      );

    case 'gateway-arch':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 54h48M12 54V28h40v26" />
          <path {...strokeProps} d="M12 28l6-6h28l6 6" />
          <path {...strokeProps} d="M24 22V14a8 8 0 0 1 16 0v8" />
          <path {...strokeProps} d="M15 22v-5M49 22v-5M26 54V38a6 6 0 0 1 12 0v16" />
          <path {...strokeProps} d="M17 54V42a3 3 0 0 1 6 0v12M41 54V42a3 3 0 0 1 6 0v12" />
        </svg>
      );

    case 'heritage-pavilion':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M10 54h44M14 54V26h36v28" />
          <path {...strokeProps} d="M12 26h40M21 26V15h22v11" />
          <path {...strokeProps} d="M28 15v-4h8v4M32 8v3" />
          <path {...strokeProps} d="M27 54V40a5 5 0 0 1 10 0v14M18 54V43a3 3 0 0 1 6 0v11M40 54V43a3 3 0 0 1 6 0v11" />
          <circle cx="32" cy="20.5" r="2" {...strokeProps} />
        </svg>
      );

    case 'dome-arch':
    case 'charminar-arch':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M10 54h44M16 54V26h32v28" />
          <path {...strokeProps} d="M16 26V14l3-4 3 4v12M42 26V14l3-4 3 4v12" />
          <path {...strokeProps} d="M24 26c0-5 3.6-9 8-9s8 4 8 9" />
          <path {...strokeProps} d="M32 14v3M26 54V39a6 6 0 0 1 12 0v15" />
          <path {...strokeProps} d="M16 32h32M21 44h2M41 44h2" />
        </svg>
      );

    case 'temple-gopuram':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M10 54h44M16 54l4-32h24l4 32" />
          <path {...strokeProps} d="M18 44h28M19 36h26M20 28h24" />
          <path {...strokeProps} d="M24 22v-5h16v5M28 13h8M32 9v4" />
          <path {...strokeProps} d="M27 54V42h10v12" />
        </svg>
      );

    case 'vidhana-domes':
    case 'memorial-hall':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 54h48M12 54V30h40v24" />
          <path {...strokeProps} d="M10 30h44M22 30c0-7 4.5-12 10-12s10 5 10 12" />
          <path {...strokeProps} d="M32 12v6M15 30v-6M49 30v-6" />
          <path {...strokeProps} d="M20 54V38M26 54V38M32 54V38M38 54V38M44 54V38" />
        </svg>
      );

    case 'stupa-dome':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M10 54h44M14 54V42h36v12" />
          <path {...strokeProps} d="M18 42c0-10 6.3-18 14-18s14 8 14 18" />
          <path {...strokeProps} d="M27 24v-5h10v5M32 12v7M28 15h8" />
          <path {...strokeProps} d="M28 54v-8h8v8" />
        </svg>
      );

    case 'hill-pavilion':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 54h48M10 46l12-16 8 9 10-14 14 21" />
          <path {...strokeProps} d="M22 54V38h20v16M19 38l13-8 13 8" />
          <path {...strokeProps} d="M29 54v-9h6v9" />
        </svg>
      );

    case 'coastal-arch':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M8 50c6-3 12 3 18 0s12 3 18 0 10-2 12 0" />
          <path {...strokeProps} d="M16 44V26h32v18M14 26l18-10 18 10" />
          <path {...strokeProps} d="M27 44V34a5 5 0 0 1 10 0v10" />
          <path {...strokeProps} d="M32 12v4" />
        </svg>
      );

    case 'civic-hall':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path {...strokeProps} d="M10 54h44M14 54V30h36v24" />
          <path {...strokeProps} d="M10 30l22-13 22 13" />
          <path {...strokeProps} d="M32 11v6M20 54V36M28 54V36M36 54V36M44 54V36" />
        </svg>
      );
  }
}
