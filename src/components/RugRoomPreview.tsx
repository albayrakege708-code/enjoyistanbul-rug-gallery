import { useState } from 'react';
import type { Locale, RugItem, TourMode } from '../types';
import { tLocale } from '../i18n';

interface Props {
  rug: RugItem;
  locale: Locale;
  tourMode: TourMode;
}

const ROOMS = [
  { id: 'travertine', src: '/rooms/travertine_salon.jpg', key: 'roomTravertine' as const },
  { id: 'walnut', src: '/rooms/walnut_study.jpg', key: 'roomWalnut' as const },
  { id: 'loft', src: '/rooms/bosphorus_loft.jpg', key: 'roomLoft' as const },
];

export function RugRoomPreview({ rug, locale, tourMode }: Props) {
  const t = tLocale(locale);
  const [roomId, setRoomId] = useState(ROOMS[0].id);
  const [scale, setScale] = useState(() => {
    // Larger real-world rugs start larger on the floor
    const area = (rug.widthCm * rug.heightCm) / 10000;
    return area > 4.5 ? 108 : area < 1.5 ? 76 : 94;
  });
  const [depthOffset, setDepthOffset] = useState(4);
  const [rotation, setRotation] = useState(0);

  const activeRoom = ROOMS.find((r) => r.id === roomId) ?? ROOMS[0];
  const aspect = rug.widthCm / rug.heightCm;
  const baseWidthPx = Math.min(460, Math.max(200, rug.widthCm * 1.65));
  const widthPx = (baseWidthPx * scale) / 100;
  const heightPx = Math.min(460, widthPx / aspect);

  return (
    <>
      <div className="stage-toolbar">
        <div className="stage-chip-group">
          {ROOMS.map((room) => (
            <button
              key={room.id}
              type="button"
              className="stage-chip"
              aria-pressed={roomId === room.id}
              onClick={() => setRoomId(room.id)}
            >
              {t[room.key]}
            </button>
          ))}
        </div>
        <span style={{ fontSize: '0.67rem', color: 'var(--ink-secondary)', letterSpacing: '0.06em' }}>
          {t.roomShadowNote}
        </span>
      </div>

      <div className={`room-preview-viewport ${tourMode === 'night' ? 'is-night' : ''}`}>
        <img
          src={activeRoom.src}
          alt={t[activeRoom.key]}
          className="room-backdrop-img"
        />
        <div className="room-night-vignette" aria-hidden="true" />
        <div className="room-scale-badge">
          {rug.sizeLabel} · #{rug.sku}
        </div>
        <div className="room-floor-perspective">
          <div
            className="room-rug-plane"
            style={{
              width: `${widthPx}px`,
              height: `${heightPx}px`,
              marginBottom: `${depthOffset}%`,
              transform: `rotateX(62deg) rotateZ(${rotation}deg)`,
            }}
          >
            <img src={rug.image} alt={rug.title[locale]} />
          </div>
        </div>
      </div>

      <div className="stage-footer-controls">
        <label className="slider-control">
          <span>{t.roomScale}</span>
          <input
            type="range"
            className="museum-range"
            min={55}
            max={135}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
          />
        </label>
        <label className="slider-control">
          <span>{t.roomPosition}</span>
          <input
            type="range"
            className="museum-range"
            min={-4}
            max={20}
            value={depthOffset}
            onChange={(e) => setDepthOffset(Number(e.target.value))}
          />
        </label>
        <label className="slider-control">
          <span>{t.roomRotate}</span>
          <input
            type="range"
            className="museum-range"
            min={-90}
            max={90}
            step={15}
            value={rotation}
            onChange={(e) => setRotation(Number(e.target.value))}
          />
        </label>
      </div>
    </>
  );
}
