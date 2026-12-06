import { OG_SIZE, shareCard } from '@/lib/og';

export const alt = 'Very Good Pizza: Shak’s gaming stream, live on Twitch';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return shareCard({ kicker: 'VGP | verygoodpizza', title: 'Very Good Pizza', line: 'Shak’s gaming stream. Live on Twitch, clips on YouTube.' });
}
