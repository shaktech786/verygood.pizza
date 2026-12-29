import Link from 'next/link';
import type { ChannelStatus } from '@/lib/twitch';
import { ConsoleToggle } from './ConsoleToggle';
import styles from './TopBar.module.css';

/** Plain-word links to each part of the home page, for visitors who don't read the game-client metaphor.
    Rooted at `/` so they also work from a game's page. */
const SECTIONS = [
  { href: '/#live', label: 'Live' },
  { href: '/#clips', label: 'Clips' },
  { href: '/#games', label: 'Games' },
  { href: '/#about', label: 'About' },
];

export function TopBar({ status }: { status: ChannelStatus }) {
  return (
    <header className={styles.bar}>
      <div className={`wrap ${styles.inner}`}>
        <Link href="/" className={styles.mark}>
          VGP
        </Link>
        <nav className={styles.nav} aria-label="Sections">
          {SECTIONS.map((section) => (
            <Link key={section.href} href={section.href} className={styles.navLink}>
              {section.label}
            </Link>
          ))}
        </nav>
        <ConsoleToggle status={status} />
      </div>
    </header>
  );
}
