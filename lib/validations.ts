import { z } from "zod";
import { ISSUE_STATUSES } from "@/lib/db/schema";

export const SignupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(50),
  email: z.email("Enter a valid email").transform((e) => e.toLowerCase()),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .regex(/[a-zA-Z]/, "Must contain a letter")
    .regex(/[0-9]/, "Must contain a number"),
});

export const LoginSchema = z.object({
  email: z.email("Enter a valid email").transform((e) => e.toLowerCase()),
  password: z.string().min(1, "Password is required"),
});

/**
 * searchParams come from the URL, so they're untrusted strings.
 * .catch(undefined) drops bad values instead of crashing the page.
 */
export const IssueFiltersSchema = z.object({
  status: z.enum(ISSUE_STATUSES).optional().catch(undefined),
  priority: z.coerce.number().int().min(0).max(4).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  sort: z.enum(["newest", "oldest", "priority"]).optional().catch(undefined),
});

/** Shape every form Server Action returns to useActionState. */
export type FormState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
  /** Echo inputs back so the form keeps values after a failed submit (React 19 resets forms). */
  fields?: Record<string, string>;
};
