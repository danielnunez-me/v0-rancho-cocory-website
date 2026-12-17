/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@rancho-cocory/shared", "@rancho-cocory/cms-server"],
  serverExternalPackages: ["@prisma/client", "prisma", "bcryptjs"],
  turbopack: {
    root: "../..",
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "**.cdninstagram.com" },
      { protocol: "https", hostname: "**.fbcdn.net" },
      { protocol: "https", hostname: "scontent-*.cdninstagram.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "**.googleusercontent.com" },
      // S3-compatible public hosts (Coolify MinIO / R2 / AWS)
      { protocol: "https", hostname: "**" },
    ],
  },
}

export default nextConfig
