/** @type {import('next').NextConfig} */
const nextConfig = {
  // Framer Motion için gerekli experimental özellikler
  experimental: {
    // App Router optimizasyonları
    optimizePackageImports: ["framer-motion"],
  },

  // Performans optimizasyonları
  compiler: {
    // Framer Motion için gerekli
    removeConsole: process.env.NODE_ENV === "production",
  },

  // Image optimizasyonu (salon görselleri için)
  images: {
    formats: ["image/webp", "image/avif"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "picsum.photos",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "via.placeholder.com",
        pathname: "/**",
      },
    ],
  },
};

module.exports = nextConfig;
