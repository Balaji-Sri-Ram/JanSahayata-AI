import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, ZoomIn, ZoomOut, Crosshair } from 'lucide-react';

const TILE_SIZE = 256;
const DEFAULT_LAT = 28.6139;
const DEFAULT_LNG = 77.209;

function latLngToWorld(lat, lng, zoom) {
  const n = Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * n * TILE_SIZE;
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const latRad = (clampedLat * Math.PI) / 180;
  const y =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) *
    n *
    TILE_SIZE;
  return { x, y };
}

function worldToLatLng(x, y, zoom) {
  const n = Math.pow(2, zoom);
  const lng = (x / (n * TILE_SIZE)) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / (n * TILE_SIZE))));
  const lat = (latRad * 180) / Math.PI;
  return {
    lat: Math.max(-85.0511, Math.min(85.0511, lat)),
    lng: ((lng + 540) % 360) - 180
  };
}

export default function InteractiveMapPicker({
  latitude,
  longitude,
  onSelectLocation
}) {
  const containerRef = useRef(null);
  const [zoom, setZoom] = useState(14);
  const [size, setSize] = useState({ w: 600, h: 240 });

  const hasPinnedCoords =
    latitude !== null &&
    latitude !== undefined &&
    longitude !== null &&
    longitude !== undefined &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude));

  const pinLat = hasPinnedCoords ? Number(latitude) : DEFAULT_LAT;
  const pinLng = hasPinnedCoords ? Number(longitude) : DEFAULT_LNG;

  const [viewCenter, setViewCenter] = useState({
    lat: pinLat,
    lng: pinLng
  });

  // Track last coordinates emitted by this component so external updates (e.g. GPS button) recenter the map
  const lastEmittedRef = useRef(null);

  useEffect(() => {
    if (!hasPinnedCoords) return;
    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    const last = lastEmittedRef.current;
    if (
      last &&
      Math.abs(last.lat - latNum) < 1e-6 &&
      Math.abs(last.lng - lngNum) < 1e-6
    ) {
      return;
    }
    setViewCenter({ lat: latNum, lng: lngNum });
  }, [latitude, longitude, hasPinnedCoords]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const update = () => {
      setSize({ w: el.clientWidth || 600, h: el.clientHeight || 240 });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const centerWorld = useMemo(
    () => latLngToWorld(viewCenter.lat, viewCenter.lng, zoom),
    [viewCenter.lat, viewCenter.lng, zoom]
  );

  const pinPosition = useMemo(() => {
    const w = latLngToWorld(pinLat, pinLng, zoom);
    return {
      left: w.x - (centerWorld.x - size.w / 2),
      top: w.y - (centerWorld.y - size.h / 2)
    };
  }, [pinLat, pinLng, centerWorld, size, zoom]);

  const tiles = useMemo(() => {
    const topLeftX = centerWorld.x - size.w / 2;
    const topLeftY = centerWorld.y - size.h / 2;
    const minTileX = Math.floor(topLeftX / TILE_SIZE);
    const maxTileX = Math.floor((topLeftX + size.w) / TILE_SIZE);
    const minTileY = Math.floor(topLeftY / TILE_SIZE);
    const maxTileY = Math.floor((topLeftY + size.h) / TILE_SIZE);
    const maxIdx = Math.pow(2, zoom);

    const list = [];
    for (let ty = minTileY; ty <= maxTileY; ty++) {
      if (ty < 0 || ty >= maxIdx) continue;
      for (let tx = minTileX; tx <= maxTileX; tx++) {
        const wrappedX = ((tx % maxIdx) + maxIdx) % maxIdx;
        list.push({
          key: `${zoom}-${tx}-${ty}`,
          left: tx * TILE_SIZE - topLeftX,
          top: ty * TILE_SIZE - topLeftY,
          src: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`
        });
      }
    }
    return list;
  }, [centerWorld, size, zoom]);

  const dragStateRef = useRef(null);

  const emitPin = (lat, lng) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));
    lastEmittedRef.current = { lat: roundedLat, lng: roundedLng };
    onSelectLocation?.(roundedLat, roundedLng);
  };

  const clientToLatLng = (clientX, clientY) => {
    const el = containerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const clickX = clientX - rect.left;
    const clickY = clientY - rect.top;
    const worldX = centerWorld.x - size.w / 2 + clickX;
    const worldY = centerWorld.y - size.h / 2 + clickY;
    return worldToLatLng(worldX, worldY, zoom);
  };

  const handleMapPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      startWorld: { ...centerWorld },
      moved: false
    };
  };

  const handlePinPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      mode: 'pin',
      startX: e.clientX,
      startY: e.clientY,
      moved: false
    };
  };

  const handlePointerMove = (e) => {
    const state = dragStateRef.current;
    if (!state) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      state.moved = true;
    }

    if (state.mode === 'pan' && state.moved) {
      const nextCenter = worldToLatLng(
        state.startWorld.x - dx,
        state.startWorld.y - dy,
        zoom
      );
      setViewCenter(nextCenter);
    } else if (state.mode === 'pin') {
      const coords = clientToLatLng(e.clientX, e.clientY);
      if (coords) emitPin(coords.lat, coords.lng);
    }
  };

  const handlePointerUp = (e) => {
    const state = dragStateRef.current;
    if (!state) return;
    dragStateRef.current = null;

    if (state.mode === 'pan' && !state.moved) {
      const coords = clientToLatLng(e.clientX, e.clientY);
      if (coords) emitPin(coords.lat, coords.lng);
    } else if (state.mode === 'pin') {
      const coords = clientToLatLng(e.clientX, e.clientY);
      if (coords) emitPin(coords.lat, coords.lng);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <span className="font-semibold flex items-center gap-1.5">
          <Crosshair className="w-3.5 h-3.5 text-blue-700" />
          Drag map to pan • Click anywhere or drag the pin to set coordinates
        </span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /> Your Pin
          </span>
        </div>
      </div>

      <div
        ref={containerRef}
        onPointerDown={handleMapPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragStateRef.current = null;
        }}
        className="relative w-full h-60 rounded-xl border border-slate-300 bg-slate-100 overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none"
      >
        {/* Slippy Map Tiles */}
        {tiles.map((t) => (
          <img
            key={t.key}
            src={t.src}
            alt=""
            draggable={false}
            style={{ left: t.left, top: t.top, width: TILE_SIZE, height: TILE_SIZE }}
            className="absolute pointer-events-none max-w-none"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ))}

        {/* Subtle fallback grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-15"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
            backgroundSize: '32px 32px'
          }}
        />

        {/* Draggable User Pin */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Drag pin to set location"
          onPointerDown={handlePinPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragStateRef.current = null;
          }}
          style={{ left: pinPosition.left, top: pinPosition.top }}
          className="absolute -translate-x-1/2 -translate-y-full drop-shadow-md cursor-grab active:cursor-grabbing z-10 p-1"
        >
          <MapPin className="w-8 h-8 text-blue-700 fill-blue-500" />
        </div>

        {/* Zoom Controls */}
        <div
          className="absolute top-2.5 right-2.5 flex flex-col gap-1 z-20"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(18, z + 1))}
            aria-label="Zoom in"
            className="w-7 h-7 rounded-md bg-white/95 border border-slate-300 shadow-xs flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(4, z - 1))}
            aria-label="Zoom out"
            className="w-7 h-7 rounded-md bg-white/95 border border-slate-300 shadow-xs flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <p className="text-[10px] font-mono text-slate-500">
        Pinned Coordinates: {pinLat.toFixed(5)}, {pinLng.toFixed(5)} (Zoom {zoom})
      </p>
    </div>
  );
}
