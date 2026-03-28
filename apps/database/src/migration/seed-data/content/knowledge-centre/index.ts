import { gcseMathsAqaCourse } from "./courses/gcse-maths-aqa.js";
import type { KnowledgeCentreSeedCourse } from "./types.js";

export const knowledgeCentreSeedCourses: readonly KnowledgeCentreSeedCourse[] = [gcseMathsAqaCourse];

export type {
  KnowledgeCentreSeedCourse,
  KnowledgeCentreSeedLesson,
  KnowledgeCentreSeedSection,
  KnowledgeSeedDocument,
  KnowledgeSeedNode
} from "./types.js";
