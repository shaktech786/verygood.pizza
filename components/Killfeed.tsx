'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { Clip, ClipKind } from '@/content/clips';
import { GAMES, type GameId } from '@/content/games';
import styles from './Killfeed.module.css';

const PAGE = 10;

const KIND: Record<ClipKind, string> = { short: 'Short', video: 'Video', stream: 'Full stream' };

const thumbnail = (id: string, size: 'mq' | 'hq') => `https://i.ytimg.com/vi/${id}/${size}default.jpg`;

type Filter = GameId | 'all';

/** `showFilters` is off on a game's own page, where every clip is already that game. */
export function Killfeed({ clips, showFilters = true }: { clips: readonly Clip[]; showFilters?: boolean }) {
  const [game, setGame] = useState<Filter>('all');
  // The first clip starts open as a poster, so the feed reads as video before anyone taps anything.
  const [open, setOpen] = useState<string | null>(clips[0]?.id ?? null);
  const [playing, setPlaying] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  // A clip the console asked for: scrolled into view once its row has rendered.
  const [target, setTarget] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const games = (Object.keys(GAMES) as GameId[]).filter((g) => clips.some((c) => c.game === g));
  const filtered = clips.filter((c) => game === 'all' || c.game === game);
  const shown = filtered.slice(0, limit);

  const pick = (next: Filter) => {
    setGame(next);
    setOpen(clips.find((c) => next === 'all' || c.game === next)?.id ?? null);
    setPlaying(false);
    setLimit(PAGE);
  };

  // The games list links to #clips/<game>, and the console sends #clip/<id>; follow both here.
  useEffect(() => {
    const follow = () => {
      const { hash } = window.location;
      const byGame = /^#clips\/(\w+)$/.exec(hash);
      if (byGame && (byGame[1] === 'all' || byGame[1] in GAMES)) {
        const next = byGame[1] as Filter;
        setGame(next);
        setOpen(clips.find((c) => next === 'all' || c.game === next)?.id ?? null);
        setPlaying(false);
        setLimit(PAGE);
        root.current?.scrollIntoView({ block: 'start' });
        return;
      }
      const byClip = /^#clip\/([\w-]+)$/.exec(hash);
      const index = byClip ? clips.findIndex((c) => c.id === byClip[1]) : -1;
      if (index < 0) return;
      setGame('all');
      setLimit(Math.ceil((index + 1) / PAGE) * PAGE);
      setOpen(clips[index].id);
      setPlaying(true);
      setTarget(clips[index].id);
    };
    follow();
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, [clips]);

  useEffect(() => {
    if (!target) return;
    document.getElementById(`clip-row-${target}`)?.scrollIntoView({ block: 'start' });
    setTarget(null);
  }, [target]);

  return (
    <div ref={root} className={styles.root}>
      {showFilters && (
      <div className={styles.filters} role="group" aria-label="Filter clips by game">
        <button type="button" className={styles.filter} aria-pressed={game === 'all'} onClick={() => pick('all')}>
          All
        </button>
        {games.map((g) => (
          <button key={g} type="button" className={styles.filter} aria-pressed={game === g} onClick={() => pick(g)}>
            {GAMES[g].name}
          </button>
        ))}
      </div>
      )}

      <ol className={styles.feed}>
        {shown.map((clip) => {
          const isOpen = open === clip.id;
          const panelId = `clip-${clip.id}`;
          return (
            <li key={clip.id} className={styles.item}>
              <button
                type="button"
                id={`clip-row-${clip.id}`}
                className={styles.line}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => {
                  const closing = isOpen && playing;
                  setOpen(closing ? null : clip.id);
                  setPlaying(!closing);
                }}
              >
                <span className={styles.thumb}>
                  <Image src={thumbnail(clip.id, 'mq')} alt="" width={96} height={54} unoptimized loading="lazy" />
                </span>
                <span className={styles.attacker}>Shak</span>
                <span className={styles.weapon} data-tag title={clip.game ? GAMES[clip.game].name : undefined}>
                  {clip.game ? GAMES[clip.game].tag : clip.kind === 'stream' ? 'VOD' : 'CLIP'}
                </span>
                <span className={styles.victim}>{clip.title}</span>
                <span className={styles.kind}>{KIND[clip.kind]}</span>
              </button>
              {isOpen && (
                <div id={panelId} className={styles.player} data-kind={clip.kind} data-playing={playing || undefined}>
                  {playing ? (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${clip.id}?autoplay=1&playsinline=1&rel=0`}
                      title={clip.title}
                      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                      allowFullScreen
                    />
                  ) : (
                    <button type="button" className={styles.poster} onClick={() => setPlaying(true)} aria-label={`Play: ${clip.title}`}>
                      <Image src={thumbnail(clip.id, 'hq')} alt="" fill sizes="(min-width: 52rem) 52rem, 100vw" unoptimized />
                      <span className={styles.play}>Play clip</span>
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {filtered.length > limit && (
        <button type="button" className={styles.more} onClick={() => setLimit((n) => n + PAGE)}>
          Show {Math.min(PAGE, filtered.length - limit)} more
        </button>
      )}
    </div>
  );
}
