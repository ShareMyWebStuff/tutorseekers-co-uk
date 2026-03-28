export type KnowledgeSeedMark = {
  type: string;
  attrs?: Record<string, unknown>;
};

export type KnowledgeSeedNode = {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: KnowledgeSeedMark[];
  content?: KnowledgeSeedNode[];
};

export type KnowledgeSeedDocument = {
  type: "doc";
  content: KnowledgeSeedNode[];
};

export type KnowledgeCentreSeedSection = {
  slug: string;
  title: string;
  sortOrder: number;
};

export type KnowledgeCentreSeedLesson = {
  slug: string;
  sectionSlug: string;
  sortOrder: number;
  title: string;
  summary: string;
  tags: string[];
  headerImageSlug: string | null;
  contentImageSlugs: string[];
  content: KnowledgeSeedDocument;
};

export type KnowledgeCentreSeedCourse = {
  slug: string;
  title: string;
  summary: string;
  subjectName: string;
  levelMatchers: string[];
  tags: string[];
  visibilityScope: "P" | "S";
  publicationStatus: "A" | "D" | "P" | "R";
  headerImageSlug: string | null;
  sections: KnowledgeCentreSeedSection[];
  lessons: KnowledgeCentreSeedLesson[];
};
