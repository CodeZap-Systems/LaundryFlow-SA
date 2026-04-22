import type { NextConfig } from "next";

const backendApi =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {
    root: __dirname,
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendApi}/:path*`,
      },
    ];
  },
};

export default nextConfig;
