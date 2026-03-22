import { z } from "zod";

export const searchMailUsersSchema = z.object({
  search: z.string().trim().min(2, "Enter at least 2 characters.").max(80, "Search is too long.")
});

export const sendMailMessageSchema = z
  .object({
    threadId: z.number().int().positive().nullable().optional(),
    recipientId: z.number().int().positive().nullable().optional(),
    recipientKind: z.enum(["user", "group"]).nullable().optional(),
    message: z
      .string()
      .trim()
      .min(1, "Enter a message.")
      .max(1000, "Messages cannot exceed 1000 characters.")
  })
  .superRefine((value, ctx) => {
    if (value.threadId) {
      return;
    }

    if (!value.recipientId || !value.recipientKind) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["recipientId"],
        message: "Select who you want to message."
      });
    }
  });

export const deleteMailMessageSchema = z.object({
  msgId: z.number().int().positive()
});

export const deleteMailThreadSchema = z.object({
  threadId: z.number().int().positive()
});

export const createMailGroupSchema = z.object({
  groupName: z
    .string()
    .trim()
    .min(2, "Enter a group name.")
    .max(50, "Group names cannot exceed 50 characters."),
  memberUserIds: z.array(z.number().int().positive()).max(25, "You can add up to 25 members.")
});
