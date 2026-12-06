import type { Metadata } from 'next';
import Image from 'next/image';
import { Footer } from '@/components/Footer';
import { GameList } from '@/components/GameList';
import { JsonLd } from '@/components/JsonLd';
import { Killfeed } from '@/components/Killfeed';
import { OpenConsoleButton } from '@/components/OpenConsoleButton';
import { Prelive } from '@/components/Prelive';
import { ServerBrowser } from '@/components/ServerBrowser';
import { TopBar } from '@/components/TopBar';
import { ABOUT } from '@/content/about';
import { CLIPS } from '@/content/clips';
import { LINKS } from '@/content/links';
import { homeJsonLd } from '@/lib/seo';
import { getChannelStatus } from '@/lib/twitch';
import styles from './page.module.css';

export const revalidate = 60;

// Set here, not in the layout: a layout canonical would be inherited by every other route.
export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const status = await getChannelStatus({
    clientId: process.env.TWITCH_CLIENT_ID,
    clientSecret: process.env.TWITCH_CLIENT_SECRET,
  });
  const now = new Date();

  return (
    <>
      <TopBar status={status} />
      <main id="main">
        <section className={`wrap ${styles.hero}`} aria-labelledby="hero-title">
          <div className={styles.intro}>
            <h1 id="hero-title" className={styles.wordmark}>
              Very Good Pizza
            </h1>
            <p className={styles.lede}>
              Shak’s gaming stream. Shooters, sandbox, card games and retro nights, and at my best when friends are in the call.
            </p>
          </div>
          <div className={styles.server}>
            <ServerBrowser status={status} now={now} />
          </div>
          <Image
            src="/shak-pixel.png"
            alt=""
            width={571}
            height={550}
            className={styles.mascot}
            data-mascot
            priority
          />
        </section>

        <div className={`wrap ${styles.section}`}>
          <GameList clips={CLIPS} />
        </div>

        <section id="clips" className={`wrap ${styles.section}`} aria-labelledby="killfeed-title">
          <div className={styles.sectionHead}>
            <h2 id="killfeed-title">Clips</h2>
            <p>This is the killfeed. Every line is one of my clips from stream: tap it and the video plays right here.</p>
          </div>
          <Killfeed clips={CLIPS} />
          <a className={styles.youtube} href={LINKS.youtubeSubscribe} target="_blank" rel="noopener noreferrer">
            Subscribe on YouTube for new clips
          </a>
        </section>

        <div className={`wrap ${styles.section}`}>
          <Prelive />
        </div>

        <section id="about" className={`wrap ${styles.section}`} aria-labelledby="motd-title">
          <div className={`panel ${styles.motd}`}>
            <h2 id="motd-title" className={styles.motdTitle}>
              About Shak: message of the day
            </h2>
            <div className={`sunken ${styles.motdBody}`}>
              {ABOUT.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              <p>
                This site also has a game console with over a hundred commands. Open it and tap <code>menu</code>, or type <code>connect</code> to join the stream the old way.
              </p>
              <OpenConsoleButton className={styles.openConsole}>Open the console</OpenConsoleButton>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <JsonLd data={homeJsonLd()} />
    </>
  );
}
