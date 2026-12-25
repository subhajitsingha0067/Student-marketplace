import { ApiError } from "../utils/api-error.js"


export const requireRole = (role) => {
  return (req, res, next) => {
    if (req.user?.role !== role) {
      throw new ApiError(403, `Forbidden: Only ${role}s can perform this action`);
    }
    next();
  }
};
