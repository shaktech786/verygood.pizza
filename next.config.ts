import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Clip thumbnails are served straight from YouTube (`unoptimized`), so no image optimizer is billed.
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' }],
  },
  async redirects() {
    return [
      {
        source: '/discord',
        destination: 'https://discord.gg/aQpsUZ5Knm',
        permanent: false,
      },
      {
        // Namecheap's URL forward served http only; https links to the subdomain timed out.
        source: '/:path*',
        has: [{ type: 'host', value: 'discord.verygood.pizza' }],
        destination: 'https://discord.gg/aQpsUZ5Knm',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
