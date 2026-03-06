import { z } from "zod";

export const qualificationExamSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(1, "Subject is required.")
    .max(80, "Subject must be 80 characters or fewer."),
  grade: z
    .string()
    .trim()
    .min(1, "Grade is required.")
    .max(20, "Grade must be 20 characters or fewer.")
});

export const qualificationSaveSchema = z.object({
  certificateId: z.number().int().positive().optional(),
  mediaId: z.number().int().positive("Certificate upload is required."),
  institute: z
    .string()
    .trim()
    .min(4, "Institute must be at least 4 characters.")
    .max(100, "Institute must be 100 characters or fewer."),
  level: z
    .string()
    .trim()
    .min(2, "Level must be at least 2 characters.")
    .max(25, "Level must be 25 characters or fewer."),
  certificateYear: z.coerce
    .number()
    .int("Certificate year must be a valid year.")
    .min(1900, "Certificate year must be a valid year.")
    .max(3000, "Certificate year must be a valid year."),
  exams: z.array(qualificationExamSchema).min(1, "At least one exam is required.")
});

export type QualificationSaveInput = z.infer<typeof qualificationSaveSchema>;
