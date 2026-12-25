import { ApiError } from "../utils/api-error.js";

/**
 * Express middleware that validates req.body against a Zod schema.
 * Automatically casts/coerces types and trims strings if specified in the schema.
 */
export const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (error) {
    throw new ApiError(400, error.message);
  }
};