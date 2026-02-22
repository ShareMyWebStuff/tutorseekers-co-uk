/** @type {import('next').NextConfig} */
const publicMediaBaseUrl = process.env.PUBLIC_MEDIA_BASE_URL || "";
let publicMediaHostname;
try {
  publicMediaHostname = publicMediaBaseUrl ? new URL(publicMediaBaseUrl).hostname : undefined;
} catch {
  publicMediaHostname = undefined;
}

const nextConfig = {
  transpilePackages: ["@acme/ui"],
  output: "standalone",
  images: {
    remotePatterns: [
      ...(publicMediaHostname
        ? [
            {
              protocol: "https",
              hostname: publicMediaHostname
            },
            {
              protocol: "http",
              hostname: publicMediaHostname
            }
          ]
        : []),
      {
        protocol: "http",
        hostname: "localhost"
      },
      {
        protocol: "http",
        hostname: "127.0.0.1"
      },
      {
        protocol: "http",
        hostname: "s3.localhost.localstack.cloud"
      }
    ]
  }
};

export default nextConfig;
