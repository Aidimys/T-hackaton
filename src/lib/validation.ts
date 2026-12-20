import { z } from "zod";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));
const hasAtMostTwoDecimals = (value: number) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-8;

export const animalInput = z.object({
  name: z.string().trim().min(1).max(100),
  species: z.enum(["собака", "кошка", "другое"]),
  sex: z.enum(["м", "ж", "неизвестно"]).default("неизвестно"),
  ageMonths: z
    .union([
      z.literal(""),
      z.null(),
      z.coerce.number().int().min(0).max(1200),
    ])
    .optional(),
  location: optionalText(120),
  description: z.string().trim().min(1).max(4000),
  shelterId: z
    .union([z.literal(""), z.null(), z.coerce.number().int().positive()])
    .optional(),
  fundraiserTitle: optionalText(160),
  goalAmount: z
    .coerce
    .number()
    .min(0)
    .max(9999999999.99)
    .refine(hasAtMostTwoDecimals, "Укажите сумму до копеек.")
    .default(0),
  photoPath: optionalText(500),
});

export const donationInput = z.object({
  fundraiserId: z.coerce.number().int().positive(),
  amount: z
    .coerce
    .number()
    .positive()
    .max(9999999999.99)
    .refine(hasAtMostTwoDecimals, "Сумма должна быть указана до копеек."),
  donorName: optionalText(100),
});

export const adoptionInput = z.object({
  name: z.string().trim().min(1).max(120),
  contactType: z.enum(["phone", "email"]),
  contact: z.string().trim().min(1).max(254),
  message: optionalText(2000),
});

export const spendingInput = z
  .array(
    z.object({
      animalId: z.coerce.number().int().positive(),
      fundraiserId: z
        .union([z.null(), z.coerce.number().int().positive()])
        .optional(),
      category: z.enum(["feed", "treatment"]),
      amount: z
        .coerce
        .number()
        .positive()
        .max(9999999999.99)
        .refine(hasAtMostTwoDecimals, "Укажите сумму до копеек."),
      description: optionalText(1000),
      spentAt: z.string().datetime({ offset: true }).optional(),
    }),
  )
  .min(1)
  .max(500);
