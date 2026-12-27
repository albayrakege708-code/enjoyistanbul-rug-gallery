import type { Locale, RoomItem, RugItem } from '../types';
import { tLocale } from '../i18n';

interface Props {
  rooms: RoomItem[];
  rugs: RugItem[];
  locale: Locale;
  onEnterRoom: (roomId: string) => void;
  onVisitInGallery: (rugId: string) => void;
  onInspectRug: (rugId: string) => void;
}

export function RoomsDirectory({
  rooms,
  rugs,
  locale,
  onEnterRoom,
  onVisitInGallery,
  onInspectRug,
}: Props) {
  const t = tLocale(locale);

  return (
    <section className="page-section rooms-page" aria-label={t.roomsTitle}>
      <div className="page-hero">
        <p className="page-eyebrow">{t.roomsEyebrow}</p>
        <h1 className="page-title">{t.roomsTitle}</h1>
        <p className="page-lead">{t.roomsLead}</p>
      </div>

      <nav className="room-jump-strip" aria-label="Jump to room">
        {rooms.map((room) => (
          <a key={room.id} href={`#room-${room.id}`} className="room-jump-link">
            <span className="dock-num">{room.code[locale]}</span>
            <span>{room.title[locale]}</span>
          </a>
        ))}
      </nav>

      <div className="rooms-chapter-list">
        {rooms.map((room) => {
          const roomRugs = rugs.filter((r) => r.roomId === room.id);
          return (
            <article key={room.id} id={`room-${room.id}`} className="room-chapter">
              <div className="room-chapter-hero">
                <div className="room-chapter-media">
                  <img src={room.coverImage} alt={room.title[locale]} loading="lazy" />
                  <div className="room-chapter-scrim" aria-hidden="true" />
                  <span className="room-code-tag">
                    {room.code[locale]} · {t.roomRugsCount(roomRugs.length)}
                  </span>
                </div>

                <div className="room-chapter-body">
                  <div className="room-palette-row" aria-hidden="true">
                    {room.ambientPalette.map((hex) => (
                      <span
                        key={hex}
                        className="palette-chip"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <h2 className="room-chapter-title">{room.title[locale]}</h2>
                  <p className="room-chapter-sub">{room.subtitle[locale]}</p>
                  <p className="room-chapter-note">{room.architectureNote[locale]}</p>

                  <div className="room-lighting-line">
                    <span className="room-detail-label">{t.roomLightingLabel}</span>
                    <span>{room.lightingNote[locale]}</span>
                  </div>

                  <div className="room-artifacts-wrap">
                    <span className="room-detail-label">{t.roomArtifactsLabel}</span>
                    <div className="room-artifacts-list">
                      {room.artifacts.map((art) => (
                        <a
                          key={art.url + art.name.en}
                          href={art.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="artifact-link"
                        >
                          {art.name[locale]} ↗
                        </a>
                      ))}
                    </div>
                  </div>

                  <div className="room-chapter-cta">
                    <button
                      type="button"
                      className="btn-primary-brass"
                      onClick={() => onEnterRoom(room.id)}
                    >
                      {t.enterRoom3D} →
                    </button>
                  </div>
                </div>
              </div>

              <div className="collection-grid room-rug-grid">
                {roomRugs.map((rug) => (
                  <article key={rug.id} className="catalog-card">
                    <div className="brass-rod-slim" aria-hidden="true" />
                    <button
                      type="button"
                      className="catalog-img-btn"
                      onClick={() => onInspectRug(rug.id)}
                      aria-label={rug.title[locale]}
                    >
                      <img src={rug.image} alt={rug.title[locale]} loading="lazy" />
                    </button>
                    <div className="catalog-meta-top">
                      <span>{rug.region[locale].split('·')[0].trim()}</span>
                      <span>#{rug.sku}</span>
                    </div>
                    <h3 className="catalog-title">{rug.title[locale]}</h3>
                    <p className="catalog-size">
                      {rug.sizeLabel} · ${rug.priceUsd.toLocaleString('en-US')}
                    </p>
                    <div className="catalog-actions">
                      <button
                        type="button"
                        className="text-action-btn"
                        onClick={() => onVisitInGallery(rug.id)}
                      >
                        {t.seeInRoom} →
                      </button>
                      <button
                        type="button"
                        className="text-action-btn"
                        onClick={() => onInspectRug(rug.id)}
                      >
                        {t.openStudio}
                      </button>
                      <a
                        href={rug.productUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-action-btn"
                        style={{ marginLeft: 'auto' }}
                      >
                        enjoyistanbul.com ↗
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
