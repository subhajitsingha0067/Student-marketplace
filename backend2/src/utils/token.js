import { createHash, randomBytes, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";


// export const generateOneTimeToken = () => {
//   const token = randomBytes(32).toString("hex");
//   const hashedToken=createHash("sha256").update(token).digest("hex");

//   const expiryTime = new Date(Date.now() + 15 * 60 * 1000);
//   return { token, hashedToken,expiryTime };
// };

export const generateAccessToken = (user) => jwt.sign(
  { roles: user.role ,username:user.username,email:user.email,userId:user.id},
  process.env.JWT_ACCESS_SECRET,
)

