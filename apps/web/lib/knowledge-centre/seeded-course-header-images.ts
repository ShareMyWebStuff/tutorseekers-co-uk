import { existsSync } from "node:fs";
import path from "node:path";

const seededCourseHeaderImagesByTitle: Record<string, string> = {
  "gcse maths aqa": "knowledge-center/gcse-maths-aqa-study-desk.png"
};

function normalizeCourseTitle(value: string | null | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  return normalized.length > 0 ? normalized : null;
}

function resolvePublicAssetPath(relativePath: string): string {
  const appPublicPath = path.resolve(process.cwd(), "public", relativePath);
  if (existsSync(appPublicPath)) {
    return appPublicPath;
  }

  return path.resolve(process.cwd(), "apps", "web", "public", relativePath);
}

export function getSeededCourseHeaderImageUrl(courseTitle: string | null | undefined): string | null {
  const normalizedTitle = normalizeCourseTitle(courseTitle);
  if (!normalizedTitle) {
    return null;
  }

  const relativePath = seededCourseHeaderImagesByTitle[normalizedTitle];
  if (!relativePath) {
    return null;
  }

  if (!existsSync(resolvePublicAssetPath(relativePath))) {
    return null;
  }

  return `/${relativePath.replace(/\\/g, "/")}`;
}
