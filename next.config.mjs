/** @type {import('next').NextConfig} */
const FIREBASE_AUTH_HOST = "https://tapasvi-91c28.firebaseapp.com";

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Serve Firebase's sign-in handler from this same domain. Installed apps on Android lose the
  // sign-in result when it is stored on a different domain (firebaseapp.com), which causes the loop.
  async rewrites() {
    return [
      { source: "/__/auth/:path*", destination: `${FIREBASE_AUTH_HOST}/__/auth/:path*` },
      { source: "/__/firebase/:path*", destination: `${FIREBASE_AUTH_HOST}/__/firebase/:path*` },
    ];
  },
};

export default nextConfig;
