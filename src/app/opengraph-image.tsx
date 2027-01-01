import { ImageResponse } from 'next/og';

export const alt = 'Creaze — Cricket Performance Tracker & Live Scorer';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        background: 'linear-gradient(135deg, #09090b 0%, #18181b 55%, #3f0d1d 100%)',
        color: '#fafafa',
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '14px',
            background: '#e11d48',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '28px',
            fontWeight: 800,
            color: '#ffffff',
          }}
        >
          C
        </div>
        <span
          style={{
            fontSize: '30px',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            color: '#ffffff',
          }}
        >
          Creaze
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '960px' }}>
        <div
          style={{
            fontSize: '58px',
            fontWeight: 800,
            lineHeight: 1.12,
            letterSpacing: '-0.03em',
            color: '#ffffff',
          }}
        >
          Cricket Performance Tracker & Live Scorer
        </div>
        <div
          style={{
            fontSize: '26px',
            lineHeight: 1.4,
            color: '#d4d4d8',
          }}
        >
          Mobile-first live ball-by-ball cricket scorer, matchday scoreboard, and coaching
          analytics.
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '24px',
          fontSize: '20px',
          color: '#fda4af',
        }}
      >
        <span>Live Scoring</span>
        <span>•</span>
        <span>Team Roster</span>
        <span>•</span>
        <span>Player Analytics</span>
      </div>
    </div>,
    size,
  );
}
