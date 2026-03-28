import type {
  KnowledgeCentreSeedLesson,
  KnowledgeSeedDocument,
  KnowledgeSeedNode
} from "./types.js";

type LessonWorkedExample = {
  title: string;
  explanation: string[];
};

type LessonContentSpec = {
  introduction: string[];
  keyIdeas: string[];
  workedExamples: LessonWorkedExample[];
  practiceQuestions: string[];
  answers: string[];
  examTip?: string[];
};

function textNode(text: string): KnowledgeSeedNode {
  return {
    type: "text",
    text
  };
}

function paragraph(text: string): KnowledgeSeedNode {
  return {
    type: "paragraph",
    content: text.trim().length > 0 ? [textNode(text)] : []
  };
}

function heading(text: string, level: 2 | 3 | 4 = 2): KnowledgeSeedNode {
  return {
    type: "heading",
    attrs: { level },
    content: text.trim().length > 0 ? [textNode(text)] : []
  };
}

function listItem(text: string): KnowledgeSeedNode {
  return {
    type: "listItem",
    content: [paragraph(text)]
  };
}

function bulletList(items: string[]): KnowledgeSeedNode {
  return {
    type: "bulletList",
    content: items.map((item) => listItem(item))
  };
}

function orderedList(items: string[]): KnowledgeSeedNode {
  return {
    type: "orderedList",
    content: items.map((item) => listItem(item))
  };
}

export function buildLessonContent(spec: LessonContentSpec): KnowledgeSeedDocument {
  const content: KnowledgeSeedNode[] = [];

  for (const paragraphText of spec.introduction) {
    content.push(paragraph(paragraphText));
  }

  content.push(heading("Key ideas"));
  content.push(bulletList(spec.keyIdeas));

  for (const example of spec.workedExamples) {
    content.push(heading(example.title));
    for (const paragraphText of example.explanation) {
      content.push(paragraph(paragraphText));
    }
  }

  if (spec.examTip && spec.examTip.length > 0) {
    content.push(heading("Exam tip"));
    for (const paragraphText of spec.examTip) {
      content.push(paragraph(paragraphText));
    }
  }

  content.push(heading("Practice questions"));
  content.push(orderedList(spec.practiceQuestions));
  content.push(heading("Answer outlines"));
  content.push(orderedList(spec.answers));

  return {
    type: "doc",
    content
  };
}

export function defineLesson(
  lesson: Omit<KnowledgeCentreSeedLesson, "headerImageSlug" | "contentImageSlugs" | "content"> & {
    spec: LessonContentSpec;
  }
): KnowledgeCentreSeedLesson {
  return {
    slug: lesson.slug,
    sectionSlug: lesson.sectionSlug,
    sortOrder: lesson.sortOrder,
    title: lesson.title,
    summary: lesson.summary,
    tags: lesson.tags,
    headerImageSlug: null,
    contentImageSlugs: [],
    content: buildLessonContent(lesson.spec)
  };
}
