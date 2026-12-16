import { z } from "zod";

const reservedUsernames = new Set([
  "admin",
  "administrator",
  "root",
  "support",
  "vitrina",
  "placetopay",
]);

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(30)
  .regex(/^[a-z0-9]+(?:[._-][a-z0-9]+)*$/)
  .refine(
    (username) => !reservedUsernames.has(username),
    "Username is reserved",
  );

export const addressSchema = z.object({
  lineOne: z.string().trim().min(5).max(200),
  city: z.string().trim().min(2).max(100),
  stateRegion: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().max(20).optional(),
  country: z.string().trim().length(2).default("CO"),
  deliveryNotes: z.string().trim().max(300).optional(),
});

export const contactSchema = z.object({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(100),
  documentId: z
    .string()
    .trim()
    .regex(/^\d{6,12}$/),
  phone: z
    .string()
    .trim()
    .transform((value) => value.replace(/[ ()-]/g, ""))
    .pipe(z.string().regex(/^\+?[0-9]{8,15}$/)),
});
export const profileSchema = contactSchema.extend({ address: addressSchema });

export const registrationSchema = profileSchema
  .extend({
    username: usernameSchema,
    password: z.string().min(10).max(128),
    passwordConfirmation: z.string().min(1).max(128),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    path: ["passwordConfirmation"],
    message: "Passwords must match",
  });

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(128),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
