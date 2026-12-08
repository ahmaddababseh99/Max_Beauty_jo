import { z } from "zod";

/** The quiz answers as sent by the browser (keys from the Strapi quiz; values are option values, short words). */
const value = z.string().trim().max(40).optional();
export const answersSchema = z.object({
  answers: z.object({ skin: value, concern: value, sensitivity: value, pregnancy: value, steps: value, budget: value }),
});
