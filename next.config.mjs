/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Build should pass even if a lint rule trips; type-checking stays ON below.
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Keep strict type-checking as a hard gate on the build.
    ignoreBuildErrors: false,
  },
  images: {
    remotePatterns: [
      // Hostaway listing images
      { protocol: "https", hostname: "**.hostaway.com" },
      { protocol: "https", hostname: "**.muscache.com" },
    ],
  },
};

export default nextConfig;
