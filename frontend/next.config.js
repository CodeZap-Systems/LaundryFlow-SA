const backendApi =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

/** @type {import('next').NextConfig} */
const nextConfig = {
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

module.exports = nextConfig;
