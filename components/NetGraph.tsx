'use client';

import { useEffect, useState } from 'react';
import styles from './Console.module.css';

/** The `net_graph` overlay: a real frame rate, the rest is set dressing. */
export function NetGraph() {
  const [fps, setFps] = useState(0);

  useEffect(() => {
    let frames = 0;
    let since = performance.now();
    let handle = requestAnimationFrame(function tick(now) {
      frames++;
      if (now - since >= 500) {
        setFps(Math.round((frames * 1000) / (now - since)));
        frames = 0;
        since = now;
      }
      handle = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(handle);
  }, []);

  return (
    <p className={styles.netgraph} aria-hidden="true">
      fps: {fps} &nbsp; loss: 0 &nbsp; choke: 0
    </p>
  );
}
