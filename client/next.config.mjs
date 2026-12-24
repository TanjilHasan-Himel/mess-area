/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    const defaultOrigin =
      process.env.NODE_ENV === "production"
        ? "https://mess-area.onrender.com"
        : "http://localhost:5000";
    const backendOrigin = process.env.BACKEND_ORIGIN || defaultOrigin;
    return [
      {
        source: "/api/:path*",
        destination: `${backendOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
