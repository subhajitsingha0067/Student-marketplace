import { z } from "zod";

export const sellProductSchema = z.object({
  name: z
    .string({ required_error: "Product name is required" })
    .trim()
    .min(2, "Product name must be at least 2 characters")
    .max(255, "Product name cannot exceed 255 characters"),
  description: z
    .string({ required_error: "Description is required" })
    .trim()
    .min(5, "Description must be at least 5 characters"),
  price: z.coerce
    .number({ required_error: "Price is required" })
    .int("Price must be a whole number (minor units/cents)")
    .positive("Price must be greater than 0"),
});

// In product.validator.js:
export const updateProductSchema = sellProductSchema.partial();
