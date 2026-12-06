'use client';

import { useEffect, useState } from 'react';
import styles from './FalcoGag.module.css';

/** How long the bird gets before the verdict lands, and how long the verdict stays. */
const BIRD_MS = 2600;
const VERDICT_MS = 2600;

const PALETTE: Record<string, string> = {
  D: '#2a1d10',
  B: '#7a5230',
  T: '#c79a5b',
  C: '#ddd4b1',
  Y: '#f0b429',
  K: '#10130d',
};

const COLS = 24;
const ROWS = 20;

// A pixel falcon, facing right. `.` is transparent; letters index PALETTE.
const BODY = [
  '',
  '',
  '',
  '',
  '',
  '',
  '...............DDDD',
  '..............DBBBBD',
  '.DD..........DBBCKCDYY',
  'DTTDD....DDDDBBBCCCYYY',
  '.DTTTDDDDBBBBBBCCCCD.Y',
  '..DDTTBBBBBBBBTCCCCD',
  '....DDBBBBBTTTCCCCD',
  '......DDDTTTCCCCDD',
  '.........DDDDDDD',
  '..........Y..Y',
];

const WING_UP = [
  '......DDD',
  '......DBBD',
  '.......DBBD',
  '.......DBBBD',
  '........DBBBD',
  '........DBTBBD',
  '.........DBTBBD',
  '.........DBTTBBD',
  '..........DBTTBD',
  '..........DBBTBD',
  '...........DBBD',
];

const WING_DOWN = [
  '',
  '',
  '',
  '',
  '',
  '',
  '',
  '',
  '',
  '',
  '...........DBBD',
  '..........DBTBBD',
  '..........DBTTBD',
  '.........DBTTBD',
  '.........DBTBBD',
  '........DBTBD',
  '........DBBBD',
  '.......DBBD',
  '......DBBD',
  '......DDD',
];

interface Run {
  x: number;
  y: number;
  width: number;
  fill: string;
}

/** Lay the wing over the body and merge same-colour neighbours into one rect each. */
function toRuns(wing: string[]): Run[] {
  const runs: Run[] = [];
  for (let y = 0; y < ROWS; y++) {
    let run: Run | null = null;
    for (let x = 0; x < COLS; x++) {
      const wingCell = wing[y]?.[x];
      const cell = wingCell && wingCell !== '.' ? wingCell : BODY[y]?.[x];
      const fill = cell ? PALETTE[cell] : undefined;
      if (fill && run && run.fill === fill) {
        run.width++;
      } else {
        run = fill ? { x, y, width: 1, fill } : null;
        if (run) runs.push(run);
      }
    }
  }
  return runs;
}

const FRAMES = [
  { className: styles.wingUp, runs: toRuns(WING_UP) },
  { className: styles.wingDown, runs: toRuns(WING_DOWN) },
];

/**
 * The `falco` console command: a pixel falcon swoops in, flaps for a moment,
 * then gets replaced by the verdict. Decorative only — the console log carries
 * the same message as text — so the whole layer is hidden from assistive tech.
 */
export default function FalcoGag({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<'bird' | 'verdict'>('bird');

  useEffect(() => {
    const toVerdict = setTimeout(() => setPhase('verdict'), BIRD_MS);
    const finish = setTimeout(onDone, BIRD_MS + VERDICT_MS);
    return () => {
      clearTimeout(toVerdict);
      clearTimeout(finish);
    };
  }, [onDone]);

  return (
    <div className={styles.layer} data-phase={phase} data-testid="falco-gag" aria-hidden="true">
      {phase === 'bird' ? (
        <div className={styles.swoop}>
          <div className={styles.bob}>
            <p className={styles.nameplate}>falco</p>
            <svg className={styles.bird} viewBox={`0 0 ${COLS} ${ROWS}`} shapeRendering="crispEdges">
              {FRAMES.map((frame) => (
                <g key={frame.className} className={frame.className}>
                  {frame.runs.map((r) => (
                    <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.width} height={1} fill={r.fill} />
                  ))}
                </g>
              ))}
            </svg>
          </div>
        </div>
      ) : (
        <p className={styles.verdict}>kirby is better</p>
      )}
    </div>
  );
}
