import type { NextConfig } from "next";

const PLAYER = 'https://www.youtube-nocookie.com';

// 'unsafe-inline' scripts is deliberate: Next's bootstrap scripts are inline, and a nonce would render every page per request.
const csp = [
  "default-src 'self'",
  // React needs eval for dev-server error stacks only.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https://i.ytimg.com",
  `frame-src ${PLAYER}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const permissionsPolicy = [
  ...['autoplay', 'encrypted-media', 'fullscreen', 'picture-in-picture'].map((feature) => `${feature}=(self "${PLAYER}")`),
  ...['camera', 'microphone', 'geolocation', 'payment', 'usb'].map((feature) => `${feature}=()`),
].join(', ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: permissionsPolicy },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  // Clip thumbnails are served straight from YouTube (`unoptimized`), so no image optimizer is billed.
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' }],
    // The optimizer overrides the header below with its own policy: this is Next's default plus frame-ancestors.
    contentSecurityPolicy: "script-src 'none'; frame-src 'none'; sandbox; frame-ancestors 'none'",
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
