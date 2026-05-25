import { spawnSync } from "node:child_process";

const expectedStaticRoutes = [
  "/",
  "/become-a-tutor",
  "/blogs",
  "/company/contact-us",
  "/company/faq",
  "/company/legal/[doc]",
  "/services/[slug]",
  "/tutor-courses",
  "/video-courses"
];

const expectedDynamicRoutes = [
  "/admin/verify/check-about",
  "/api/member/header-notifications",
  "/api/member/header-session",
  "/member/[userId]/profile",
  "/members/[memberId]",
  "/tutor-search"
];

function routeLine(output, route) {
  const escapedRoute = route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = output.match(new RegExp(`^[┌├└] (.) ${escapedRoute}(?:\\s+.*)?$`, "m"));
  return match?.[1] ?? null;
}

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const result = spawnSync(npmCommand, ["--workspace", "web", "run", "build"], {
  cwd: process.cwd(),
  encoding: "utf8"
});

const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
process.stdout.write(result.stdout ?? "");
process.stderr.write(result.stderr ?? "");

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

const failures = [];

for (const route of expectedStaticRoutes) {
  const marker = routeLine(output, route);
  if (!marker) {
    failures.push(`Missing route in build output: ${route}`);
    continue;
  }

  if (marker === "ƒ") {
    failures.push(`Expected ${route} to be static/cached, but build marked it dynamic.`);
  }
}

for (const route of expectedDynamicRoutes) {
  const marker = routeLine(output, route);
  if (!marker) {
    failures.push(`Missing route in build output: ${route}`);
    continue;
  }

  if (marker !== "ƒ") {
    failures.push(`Expected ${route} to remain dynamic, but build marker was "${marker}".`);
  }
}

if (failures.length > 0) {
  console.error("\nRoute mode assertion failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log("\nRoute mode assertion passed.");
