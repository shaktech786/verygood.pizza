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
        destination: 'https://discord.gg/MQ7zAJH6wt',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
