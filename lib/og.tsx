import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * The share card: wordmark, one line of context and the mascot, in the site's
 * olive palette. Rendered at build time, so it costs nothing per request.
 */
export async function shareCard({ kicker, title, line }: { kicker: string; title: string; line: string }) {
  const mascot = await readFile(join(process.cwd(), 'public/shak-pixel.png'));
  const mascotSrc = `data:image/png;base64,${mascot.toString('base64')}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 64,
          background: '#1b2016',
          border: '12px solid #4c5844',
          color: '#ddd4b1',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 720 }}>
          <div style={{ display: 'flex', fontSize: 30, color: '#f0b429', letterSpacing: 2 }}>{kicker}</div>
          <div style={{ display: 'flex', marginTop: 16, fontSize: title.length > 18 ? 84 : 112, fontWeight: 900, lineHeight: 0.95, textTransform: 'uppercase' }}>
            {title}
          </div>
          <div style={{ display: 'flex', marginTop: 28, fontSize: 34, color: '#b4b59b' }}>{line}</div>
          <div style={{ display: 'flex', marginTop: 36, alignItems: 'center' }}>
            <div style={{ display: 'flex', padding: '14px 28px', background: '#c8321f', color: '#fff', fontSize: 30, fontWeight: 700 }}>
              twitch.tv/verygoodpizza
            </div>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img> only */}
        <img src={mascotSrc} alt="" width={353} height={340} />
      </div>
    ),
    OG_SIZE,
  );
}
