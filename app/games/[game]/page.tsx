import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Footer } from '@/components/Footer';
import { JsonLd } from '@/components/JsonLd';
import { Killfeed } from '@/components/Killfeed';
import { TopBar } from '@/components/TopBar';
import { GAMES, type GameId } from '@/content/games';
import { LINKS } from '@/content/links';
import { GAME_PAGES, SITE_NAME, gameClips, gameJsonLd, gamePath } from '@/lib/seo';
import { getChannelStatus } from '@/lib/twitch';
import home from '../../page.module.css';
import styles from './game.module.css';

export const revalidate = 60;
export const dynamicParams = false;

interface Props {
  params: Promise<{ game: string }>;
}

export function generateStaticParams() {
  return GAME_PAGES.map((game) => ({ game }));
}

const isGamePage = (id: string): id is GameId => GAME_PAGES.includes(id as GameId);

const countLabel = (count: number) => `${count} ${count === 1 ? 'clip' : 'clips'}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game: id } = await params;
  if (!isGamePage(id)) return {};
  const game = GAMES[id];
  const title = `${game.name} clips and streams`;
  const description = `${countLabel(gameClips(id).length)} of ${game.name} from Shak’s Very Good Pizza stream, playable right on the page. ${game.note ?? ''} Live on Twitch.`
    .replace(/\s+/g, ' ')
    .trim();
  return {
    title,
    description,
    alternates: { canonical: gamePath(id) },
    openGraph: { title: `${title} | ${SITE_NAME}`, description, url: gamePath(id), siteName: SITE_NAME, type: 'website', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: `${title} | ${SITE_NAME}`, description, images: ['/opengraph-image'] },
  };
}

export default async function GamePage({ params }: Props) {
  const { game: id } = await params;
  if (!isGamePage(id)) notFound();
  const game = GAMES[id];
  const clips = gameClips(id);
  const status = await getChannelStatus({
    clientId: process.env.TWITCH_CLIENT_ID,
    clientSecret: process.env.TWITCH_CLIENT_SECRET,
  });

  return (
    <>
      <TopBar status={status} />
      <main id="main">
        <section className={`wrap ${home.section}`} aria-labelledby="game-title">
          <nav aria-label="Breadcrumb" className={styles.crumbs}>
            <Link href="/">{SITE_NAME}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{game.name}</span>
          </nav>
          <div className={home.sectionHead}>
            <h1 id="game-title" className={styles.title}>
              {game.name} clips
            </h1>
            <p>
              {game.genre}. {game.note} {countLabel(clips.length)} from my stream: tap a line and the video plays right here.
            </p>
          </div>
          <Killfeed clips={clips} showFilters={false} />
          <div className={styles.actions}>
            <a className={styles.primary} href={LINKS.twitch} target="_blank" rel="noopener noreferrer">
              {status.state === 'live' ? 'Shak is live: watch on Twitch' : `Catch ${game.name} live on Twitch`}
            </a>
            <a className={home.youtube} href={LINKS.youtubeSubscribe} target="_blank" rel="noopener noreferrer">
              Subscribe on YouTube for new clips
            </a>
          </div>
        </section>

        <section className={`wrap ${home.section}`} aria-labelledby="more-title">
          <h2 id="more-title">More games</h2>
          <ul className={styles.more}>
            {GAME_PAGES.filter((other) => other !== id).map((other) => (
              <li key={other}>
                <Link href={gamePath(other)} className={styles.moreLink}>
                  <span className={styles.moreName}>{GAMES[other].name}</span>
                  <span className={styles.moreCount}>{countLabel(gameClips(other).length)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/" className={home.youtube}>
            Back to everything
          </Link>
        </section>
      </main>
      <Footer />
      <JsonLd data={gameJsonLd(id)} />
    </>
  );
}
