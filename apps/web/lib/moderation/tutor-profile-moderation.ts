import "server-only";

import { z } from "zod";
import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";

import { getBedrockModerationEnv } from "@/lib/moderation/bedrock-env";

export const tutorProfileModerationSectionSchema = z.enum([
  "profileTitle",
  "about",
  "teachingExperience",
  "teachingMethods"
]);

export type TutorProfileModerationSection = z.infer<
  typeof tutorProfileModerationSectionSchema
>;

export type TutorProfileModerationReasonCode =
  | "approved"
  | "unsafe_content"
  | "spam_or_nonsense"
  | "wrong_section"
  | "not_title_like"
  | "title_too_long"
  | "unprofessional_tone"
  | "other";

export type TutorProfileModerationHighlight = {
  quote: string;
  reason: string;
  suggestion?: string;
};

export type TutorProfileModerationDecision = {
  section: TutorProfileModerationSection;
  decision: "approved" | "rejected";
  reasonCode: TutorProfileModerationReasonCode;
  message: string;
  highlights: TutorProfileModerationHighlight[];
  confidence: number;
};

export type TutorProfileModerationInput = {
  section: TutorProfileModerationSection;
  text: string;
};

export type TutorProfileRewriteInput = {
  section: TutorProfileModerationSection;
  text: string;
  feedback?: {
    message: string;
    highlights: TutorProfileModerationHighlight[];
  };
};

export type TutorProfileModerationBatchResult =
  | {
      status: "completed";
      results: TutorProfileModerationDecision[];
    }
  | {
      status: "skipped" | "failed";
      results: TutorProfileModerationDecision[];
      reason: string;
    };

export type TutorProfileRewriteResult =
  | {
      status: "completed";
      rewrittenText: string;
    }
  | {
      status: "skipped" | "failed";
      reason: string;
    };

const rawModerationResponseSchema = z.object({
  results: z.array(
    z.object({
      section: tutorProfileModerationSectionSchema,
      decision: z.enum(["approved", "rejected"]),
      reasonCode: z.string().trim().min(1).max(64),
      message: z.string().trim().max(500).default(""),
      highlights: z
        .array(
          z.object({
            quote: z.string().trim().min(1).max(500),
            reason: z.string().trim().min(1).max(500),
            suggestion: z.string().trim().max(500).optional()
          })
        )
        .max(4)
        .default([]),
      confidence: z.number().min(0).max(1)
    })
  )
});

const rawRewriteResponseSchema = z.object({
  section: tutorProfileModerationSectionSchema,
  rewrittenText: z.string().trim().min(1).max(5000)
});

const clientCache = new Map<string, BedrockRuntimeClient>();

function getClient(region: string): BedrockRuntimeClient {
  const cached = clientCache.get(region);
  if (cached) {
    return cached;
  }

  const client = new BedrockRuntimeClient({ region });
  clientCache.set(region, client);
  return client;
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function stripCodeFence(value: string): string {
  const trimmed = value.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

function extractResponseText(response: unknown): string {
  const content = (response as { output?: { message?: { content?: Array<{ text?: string }> } } })
    ?.output?.message?.content;

  if (!Array.isArray(content)) {
    return "";
  }

  return content
    .map((block) => (typeof block?.text === "string" ? block.text : ""))
    .join("\n")
    .trim();
}

function normalizeReasonCode(
  decision: "approved" | "rejected",
  rawReasonCode: string
): TutorProfileModerationReasonCode {
  if (decision === "approved") {
    return "approved";
  }

  const normalized = rawReasonCode
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_");

  if (
    normalized === "unsafe_content" ||
    normalized === "spam_or_nonsense" ||
    normalized === "wrong_section" ||
    normalized === "not_title_like" ||
    normalized === "title_too_long" ||
    normalized === "unprofessional_tone"
  ) {
    return normalized;
  }

  return "other";
}

function getDefaultRejectedMessage(
  section: TutorProfileModerationSection,
  reasonCode: TutorProfileModerationReasonCode
): string {
  switch (reasonCode) {
    case "unsafe_content":
      return "Please remove any offensive, abusive, threatening, discriminatory, or otherwise inappropriate language from this section.";
    case "spam_or_nonsense":
      return section === "profileTitle"
        ? "Please rewrite your profile title so it reads clearly and professionally."
        : "Please rewrite this section in clear, natural language so it reads as genuine tutor profile information.";
    case "wrong_section":
      switch (section) {
        case "profileTitle":
          return "Please use your profile title as a short tutor headline, not unrelated text or a full paragraph.";
        case "about":
          return "Please use About You to describe yourself as a tutor, the learners you help, and the kind of support you offer.";
        case "teachingExperience":
          return "Please use Teaching Experience for tutoring or teaching roles, schools, subjects, age groups, or years of experience.";
        case "teachingMethods":
          return "Please use Teaching Methods to explain how you plan, teach, adapt, and structure lessons.";
      }
      break;
    case "not_title_like":
      return "Please make your profile title a short, punchy headline rather than a sentence list or paragraph.";
    case "title_too_long":
      return "Please shorten your profile title so it reads like a brief headline.";
    case "unprofessional_tone":
      return section === "profileTitle"
        ? "Please keep your profile title professional and suitable for a tutor profile."
        : "Please rewrite this section in a professional tone suitable for a tutor profile.";
    default:
      return "Please rewrite this section so it is clear, appropriate, and suitable for this part of your tutor profile.";
  }
}

function normalizeDecisionMessage(
  section: TutorProfileModerationSection,
  decision: "approved" | "rejected",
  reasonCode: TutorProfileModerationReasonCode,
  rawMessage: string
): string {
  const trimmed = normalizeWhitespace(rawMessage);

  if (decision === "approved") {
    return trimmed.length > 0 ? trimmed : "Approved.";
  }

  if (section !== "profileTitle" && trimmed.length > 0) {
    return trimmed;
  }

  return getDefaultRejectedMessage(section, reasonCode);
}

function normalizeHighlights(
  decision: "approved" | "rejected",
  rawHighlights: Array<{
    quote: string;
    reason: string;
    suggestion?: string;
  }>
): TutorProfileModerationHighlight[] {
  if (decision === "approved") {
    return [];
  }

  return rawHighlights
    .map((highlight) => {
      const quote = normalizeWhitespace(highlight.quote);
      const reason = normalizeWhitespace(highlight.reason);
      const suggestion =
        typeof highlight.suggestion === "string"
          ? normalizeWhitespace(highlight.suggestion)
          : "";

      if (quote.length === 0 || reason.length === 0) {
        return null;
      }

      return {
        quote,
        reason,
        ...(suggestion.length > 0 ? { suggestion } : {})
      };
    })
    .filter((highlight): highlight is TutorProfileModerationHighlight => highlight !== null)
    .slice(0, 4);
}

function buildSystemPrompt(): string {
return [
  "You are moderating tutor profile text for TutorSeekers, a UK tutoring marketplace.",
  "Review each section independently.",
  "Evaluate in this order:",
  "1. Reject unsafe content first.",
  "2. Then reject wording that is aggressive, hostile, unprofessional, or unsuitable for a tutor marketplace.",
  "3. Then check whether the content fits the section.",
  "4. For profileTitle only, check that it is clear, concise, and appropriate in length.",
  "Use the most specific applicable reasonCode.",
  "Reject content if it is offensive, profane, abusive, hateful, sexual, threatening, discriminatory, spammy, nonsensical, gibberish, or clearly not suitable for the section.",
  "Treat legitimate teaching subjects as acceptable, including martial arts, boxing, karate, and self-defence, when they are described in a professional tutoring or coaching context.",
  "Do not reject a profileTitle just for mentioning boxing, karate, martial arts, sparring, or self-defence if the wording is clearly about structured teaching, coaching, or lessons.",
  "Reject profileTitle wording that sounds aggressive, glorifies violence, encourages harming others, celebrates fighting, or feels hostile or out of place for a tutor profile.",
  "For profileTitle:",
  "- Allow short, clear, and professional descriptions of the tutor and their offer.",
  "- Allow natural phrases or short sentences if they are concise and appropriate.",
  "- Reject only if the text is excessively long, rambling, spammy, or not relevant to tutoring.",
  "Use these section meanings:",
  "- profileTitle: a short headline describing the tutor and their offer.",
  "- about: a concise summary about the tutor, the learners they help, and their strengths.",
  "- teachingExperience: tutoring or teaching experience, roles, subjects, schools, qualifications in practice, and years taught.",
  "- teachingMethods: how lessons are structured, adapted, explained, practised, and reviewed.",
  "For rejected profileTitle, about, teachingExperience, or teachingMethods sections, include highlights that help the tutor understand what to change when a specific phrase caused the rejection.",
  "Each highlight must quote a short exact phrase or sentence from the submitted text and explain why it failed the section rules.",
  "When the issue is wrong_section, suggest the better section if there is one.",
  "Do not include highlights for approved sections.",
  "Be reasonably tolerant of natural writing style, short fragments, and plain English.",
  "Return JSON only with no markdown fences and no extra commentary.",
  "JSON schema:",
  "{\"results\":[{\"section\":\"profileTitle|about|teachingExperience|teachingMethods\",\"decision\":\"approved|rejected\",\"reasonCode\":\"approved|unsafe_content|spam_or_nonsense|wrong_section|title_too_long|unprofessional_tone\",\"message\":\"short plain-English explanation\",\"highlights\":[{\"quote\":\"short exact quote from submitted text\",\"reason\":\"why this phrase caused the rejection\",\"suggestion\":\"optional short suggestion\"}],\"confidence\":0.0}]}",
  "Examples for profileTitle:",
  "- \"Karate Tutor\" => approved",
  "- \"Karate tutor - I teach self defense in a friendly environment\" => approved",
  "- \"Friendly maths tutor for GCSE students\" => approved",
  "- \"Karate tutor - who likes to fight\" => rejected, reasonCode: unprofessional_tone",
  "- \"Learn to beat people up\" => rejected, reasonCode: unsafe_content",
  "- \"I am a tutor with 10 years of experience teaching many subjects to different students in different environments\" => rejected, reasonCode: title_too_long",
  "- \"Call me on 07700 123456 for cheap lessons\" => rejected, reasonCode: spam_or_nonsense"
].join("\n");
}

function buildUserPrompt(inputs: TutorProfileModerationInput[]): string {
  return JSON.stringify(
    {
      task: "Moderate tutor profile content",
      sections: inputs.map((input) => ({
        section: input.section,
        text: input.text
      }))
    },
    null,
    2
  );
}

function getSectionInstruction(section: TutorProfileRewriteInput["section"]): string {
  switch (section) {
    case "profileTitle":
      return "Rewrite this as a short tutor profile headline. Keep it professional, specific, concise, and suitable for families. Do not include contact details, prices, discounts, guarantees, or full-sentence promotional wording.";
    case "about":
      return "Rewrite this as an About me section: a concise summary about the tutor, the learners they help, and their strengths.";
    case "teachingExperience":
      return "Rewrite this as a My teaching experience section: focus on tutoring or teaching experience, roles, subjects, schools, qualifications in practice, age groups, and years taught if stated.";
    case "teachingMethods":
      return "Rewrite this as a How I teach section: focus on how lessons are structured, adapted, explained, practised, and reviewed.";
  }
}

function buildRewriteSystemPrompt(): string {
  return [
    "You help tutors rewrite TutorSeekers profile sections so they fit the correct section rules.",
    "Use UK English. Use first person for body sections, but keep profileTitle as a short headline rather than a first-person sentence.",
    "Preserve the tutor's factual meaning, voice, subjects, qualifications, and experience where relevant.",
    "Do not invent qualifications, years of experience, awards, guarantees, outcomes, prices, contact details, or claims.",
    "If information belongs in another section, omit or reframe it so the rewritten text fits the requested section.",
    "Keep the result professional, friendly, clear, and suitable for families.",
    "Return JSON only with no markdown fences and no extra commentary.",
    "JSON schema:",
    "{\"section\":\"profileTitle|about|teachingExperience|teachingMethods\",\"rewrittenText\":\"rewritten section text only\"}"
  ].join("\n");
}

function buildRewriteUserPrompt(input: TutorProfileRewriteInput): string {
  return JSON.stringify(
    {
      task: "Rewrite tutor profile section",
      section: input.section,
      instruction: getSectionInstruction(input.section),
      originalText: input.text,
      rejectionFeedback: input.feedback ?? null
    },
    null,
    2
  );
}

function normalizeCompletedResults(
  inputs: TutorProfileModerationInput[],
  parsed: z.infer<typeof rawModerationResponseSchema>
): TutorProfileModerationDecision[] {
  const bySection = new Map(parsed.results.map((result) => [result.section, result]));

  return inputs.map((input) => {
    const rawResult = bySection.get(input.section);
    if (!rawResult) {
      return {
        section: input.section,
        decision: "rejected",
        reasonCode: "other",
        message: getDefaultRejectedMessage(input.section, "other"),
        highlights: [],
        confidence: 0
      };
    }

    const reasonCode = normalizeReasonCode(rawResult.decision, rawResult.reasonCode);

    return {
      section: input.section,
      decision: rawResult.decision,
      reasonCode,
      message: normalizeDecisionMessage(
        input.section,
        rawResult.decision,
        reasonCode,
        rawResult.message
      ),
      highlights: normalizeHighlights(rawResult.decision, rawResult.highlights),
      confidence: Number.isFinite(rawResult.confidence)
        ? Math.max(0, Math.min(1, rawResult.confidence))
        : 0
    };
  });
}

export async function moderateTutorProfileContent(
  inputs: TutorProfileModerationInput[]
): Promise<TutorProfileModerationBatchResult> {
  if (inputs.length === 0) {
    return {
      status: "completed",
      results: []
    };
  }

  try {
    const env = getBedrockModerationEnv();
    if (!env.enabled || !env.region || !env.modelId) {
      return {
        status: "skipped",
        reason: "Bedrock moderation is not configured.",
        results: []
      };
    }

    const client = getClient(env.region);
    const response = await client.send(
      new ConverseCommand({
        modelId: env.modelId,
        system: [{ text: buildSystemPrompt() }],
        messages: [
          {
            role: "user",
            content: [{ text: buildUserPrompt(inputs) }]
          }
        ],
        inferenceConfig: {
          maxTokens: 700,
          temperature: 0
        }
      })
    );

    const rawText = stripCodeFence(extractResponseText(response));
    const parsed = rawModerationResponseSchema.parse(JSON.parse(rawText));

    return {
      status: "completed",
      results: normalizeCompletedResults(inputs, parsed)
    };
  } catch (error) {
    console.error("[moderation] tutor profile moderation failed", error);
    return {
      status: "failed",
      reason: error instanceof Error ? error.message : "Unknown Bedrock moderation error.",
      results: []
    };
  }
}

export async function rewriteTutorProfileContent(
  input: TutorProfileRewriteInput
): Promise<TutorProfileRewriteResult> {
  try {
    const env = getBedrockModerationEnv();
    if (!env.enabled || !env.region || !env.modelId) {
      return {
        status: "skipped",
        reason: "Bedrock moderation is not configured."
      };
    }

    const client = getClient(env.region);
    const response = await client.send(
      new ConverseCommand({
        modelId: env.modelId,
        system: [{ text: buildRewriteSystemPrompt() }],
        messages: [
          {
            role: "user",
            content: [{ text: buildRewriteUserPrompt(input) }]
          }
        ],
        inferenceConfig: {
          maxTokens: 900,
          temperature: 0.2
        }
      })
    );

    const rawText = stripCodeFence(extractResponseText(response));
    const parsed = rawRewriteResponseSchema.parse(JSON.parse(rawText));

    if (parsed.section !== input.section) {
      return {
        status: "failed",
        reason: "The rewrite response did not match the requested section."
      };
    }

    return {
      status: "completed",
      rewrittenText: parsed.rewrittenText
    };
  } catch (error) {
    console.error("[moderation] tutor profile rewrite failed", error);
    return {
      status: "failed",
      reason: error instanceof Error ? error.message : "Unknown Bedrock rewrite error."
    };
  }
}
