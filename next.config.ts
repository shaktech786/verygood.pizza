import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Clip thumbnails are served straight from YouTube (`unoptimized`), so no image optimizer is billed.
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' }],
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.verygood.pizza' }],
        destination: 'https://verygood.pizza/:path*',
        permanent: true,
      },
      {
        source: '/discord',
        destination: 'https://discord.gg/MQ7zAJH6wt',
        permanent: false,
      },
      {
        // Namecheap's URL forward served http only; https links to the subdomain timed out.
        source: '/:path*',
        has: [{ type: 'host', value: 'discord.verygood.pizza' }],
        destination: 'https://discord.gg/MQ7zAJH6wt',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
