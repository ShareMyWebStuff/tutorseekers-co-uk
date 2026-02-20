import { z } from "zod";

export const contactUsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(100, "Name must be 100 characters or fewer."),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .pipe(z.string().email("Enter a valid email address.")),
  message: z
    .string()
    .trim()
    .min(1, "Message is required.")
    .max(2000, "Message must be 2000 characters or fewer.")
});

export type ContactUsInput = z.infer<typeof contactUsSchema>;
