/** @type {import('next').NextConfig} */
const publicMediaBaseUrl = process.env.PUBLIC_MEDIA_BASE_URL || "";
const appEnv = (process.env.APP_ENV || "local").trim().toLowerCase();
const bucketEnv = (
  process.env.BUCKET_ENV ||
  (appEnv === "local" ? "lcl" : appEnv)
)
  .trim()
  .toLowerCase();
const awsRegion = (process.env.AWS_REGION || "eu-west-2").trim();
const publicBucketName =
  process.env.AWS_S3_PUBLIC_BUCKET || `tutorseekers-co-uk-${bucketEnv}-public`;
const publicBucketHostname = `${publicBucketName}.s3.${awsRegion}.amazonaws.com`;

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
        protocol: "https",
        hostname: publicBucketHostname
      },
      {
        protocol: "http",
        hostname: publicBucketHostname
      },
      {
        protocol: "http",
        hostname: "localhost"
      },
      {
        protocol: "http",
        hostname: "127.0.0.1"
      }
    ]
  }
};

export default nextConfig;
