/** @type {import('next').NextConfig} */
const nextConfig = {
  // Required for pdf-parse to work in API routes (it uses Node.js fs module)
  serverExternalPackages: ["pdf-parse"],

  // Security headers applied to every response
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options",           value: "DENY" },
          { key: "X-Content-Type-Options",     value: "nosniff" },
          { key: "Referrer-Policy",            value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy",         value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://clerk.accounts.dev https://*.clerk.accounts.dev blob:",
              "worker-src 'self' blob:",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: https://*.clerk.accounts.dev",
              "frame-src 'self' https://clerkaccounts.dev",
              "connect-src 'self' https://*.clerk.accounts.dev https://*.supabase.co https://generativelanguage.googleapis.com https://*.upstash.io",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
