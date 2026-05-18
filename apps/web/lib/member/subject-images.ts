export type SubjectImageFamily =
  | "maths"
  | "english"
  | "biology"
  | "chemistry"
  | "physics"
  | "science"
  | "computer-science"
  | "languages"
  | "humanities"
  | "business"
  | "music"
  | "art"
  | "default";

type SubjectImage = {
  family: SubjectImageFamily;
  src: string;
  alt: string;
};

const FAMILY_KEYWORDS: Array<{
  family: SubjectImageFamily;
  keywords: string[];
}> = [
  { family: "maths", keywords: ["math", "maths", "mathematics", "algebra", "calculus", "statistics", "numeracy"] },
  { family: "english", keywords: ["english", "literacy", "literature", "grammar", "writing"] },
  { family: "biology", keywords: ["biology", "botany", "zoology", "anatomy", "physiology"] },
  { family: "chemistry", keywords: ["chemistry", "organic chemistry", "inorganic chemistry"] },
  { family: "physics", keywords: ["physics", "mechanics", "astronomy"] },
  { family: "science", keywords: ["science", "combined science", "environmental science"] },
  { family: "computer-science", keywords: ["computer", "computing", "coding", "programming", "ict", "information technology"] },
  {
    family: "languages",
    keywords: [
      "language",
      "french",
      "spanish",
      "german",
      "italian",
      "latin",
      "greek",
      "mandarin",
      "chinese",
      "japanese",
      "arabic",
      "urdu",
      "hindi",
      "portuguese",
      "russian",
      "welsh",
      "esol",
      "efl"
    ]
  },
  {
    family: "humanities",
    keywords: ["history", "geography", "politics", "sociology", "psychology", "philosophy", "religious", "law"]
  },
  { family: "business", keywords: ["business", "economics", "accounting", "finance", "marketing", "management"] },
  { family: "music", keywords: ["music", "piano", "guitar", "singing", "violin", "drums"] },
  { family: "art", keywords: ["art", "design", "drama", "theatre", "photography", "media"] }
];

const FAMILY_SVGS: Record<SubjectImageFamily, string> = {
  maths: subjectSvg(`
    <rect x="16" y="16" width="32" height="32" rx="6"/>
    <path d="M24 25h8M28 21v8M36 25h8M24 39h8M37 36l6 6M43 36l-6 6"/>
  `),
  english: subjectSvg(`
    <path d="M17 20h20a6 6 0 0 1 6 6v20H21a4 4 0 0 1-4-4V20Z"/>
    <path d="M43 24h4v24H25a4 4 0 0 0-4 4M25 29h10M25 36h12"/>
  `),
  biology: subjectSvg(`
    <path d="M22 44c11 0 20-9 20-20 0 0-20 0-20 20Z"/>
    <path d="M42 20C31 20 22 29 22 40M23 23c6 6 13 9 21 9"/>
    <circle cx="25" cy="25" r="2"/><circle cx="34" cy="30" r="2"/>
  `),
  chemistry: subjectSvg(`
    <path d="M25 15h14M29 15v11L19 44a6 6 0 0 0 5 9h16a6 6 0 0 0 5-9L35 26V15"/>
    <path d="M24 42h16M27 49h10"/>
  `),
  physics: subjectSvg(`
    <circle cx="32" cy="32" r="3"/>
    <ellipse cx="32" cy="32" rx="20" ry="8"/>
    <ellipse cx="32" cy="32" rx="20" ry="8" transform="rotate(60 32 32)"/>
    <ellipse cx="32" cy="32" rx="20" ry="8" transform="rotate(120 32 32)"/>
  `),
  science: subjectSvg(`
    <path d="M23 16h18M28 16v12L20 44a6 6 0 0 0 5 9h14a6 6 0 0 0 5-9l-8-16V16"/>
    <path d="M25 41h14"/><circle cx="32" cy="47" r="2"/>
  `),
  "computer-science": subjectSvg(`
    <rect x="15" y="18" width="34" height="26" rx="4"/>
    <path d="M25 50h14M29 44v6M35 44v6M27 26l-6 5 6 5M37 26l6 5-6 5"/>
  `),
  languages: subjectSvg(`
    <path d="M18 21h28a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5H31l-10 7v-7h-3a5 5 0 0 1-5-5V26a5 5 0 0 1 5-5Z"/>
    <circle cx="25" cy="33" r="2"/><circle cx="32" cy="33" r="2"/><circle cx="39" cy="33" r="2"/>
  `),
  humanities: subjectSvg(`
    <path d="M17 20h16a8 8 0 0 1 8 8v20H25a8 8 0 0 1-8-8V20Z"/>
    <path d="M41 24h6v24h-6M25 28h9M25 35h10M25 42h8"/>
  `),
  business: subjectSvg(`
    <rect x="16" y="24" width="32" height="24" rx="4"/>
    <path d="M25 24v-5h14v5M16 32h32M32 32v5"/>
  `),
  music: subjectSvg(`
    <path d="M38 17v25a6 6 0 1 1-4-6V22l14-4v20a6 6 0 1 1-4-6V16"/>
  `),
  art: subjectSvg(`
    <path d="M32 15a17 17 0 0 0 0 34h3a4 4 0 0 0 2-7 3 3 0 0 1 2-5h3a7 7 0 0 0 7-7A17 17 0 0 0 32 15Z"/>
    <circle cx="25" cy="28" r="2"/><circle cx="32" cy="24" r="2"/><circle cx="39" cy="29" r="2"/>
  `),
  default: subjectSvg(`
    <circle cx="32" cy="32" r="17"/>
    <path d="M24 32h16M32 24v16"/>
  `)
};

function subjectSvg(paths: string): string {
  return `data:image/svg+xml,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="32" fill="#E8F7F5"/>
      <circle cx="32" cy="32" r="24" fill="#F8FBFE" stroke="#B9D8D5" stroke-width="1.5"/>
      <g fill="none" stroke="#0F766E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
        ${paths}
      </g>
    </svg>
  `)}`;
}

export function getSubjectImage(subject: string): SubjectImage {
  const normalizedSubject = subject.trim().toLowerCase();
  const match = FAMILY_KEYWORDS.find(({ keywords }) =>
    keywords.some((keyword) => normalizedSubject.includes(keyword))
  );
  const family = match?.family ?? "default";
  const label = family.replace(/-/g, " ");

  return {
    family,
    src: FAMILY_SVGS[family],
    alt: `${label} subject image`
  };
}
