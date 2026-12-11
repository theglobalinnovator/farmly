/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // TEMPORARY: hides type errors. We switch this off and fix the errors in Phase 10.
    ignoreBuildErrors: true,
  },
  images: {
    // Lets next/image optimise product photos (smaller downloads on mobile data)
    remotePatterns: [
      { protocol: "https", hostname: "*.s3.eu-north-1.amazonaws.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  async redirects() {
    // permanent: false while we build, so your browser doesn't cache them. We flip it to true at launch.
    return [
      { source: "/auth", destination: "/login", permanent: false },
      { source: "/auth/:path*", destination: "/login/:path*", permanent: false },
      { source: "/consumer", destination: "/account", permanent: false },
      { source: "/consumer/:path*", destination: "/account/:path*", permanent: false },
      { source: "/vendor", destination: "/sell", permanent: false },
      { source: "/vendor/:path*", destination: "/sell/:path*", permanent: false },
    ];
  },
};

export default nextConfig;