import express from "express";
import { loginUser, registerUser, getUser,logoutUser,getColleges } from "../controllers/auth.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js"; 
import { registerSchema, loginSchema } from "../validators/auth.validator.js"; 

const router = express.Router();

router.post("/register", validate(registerSchema), registerUser);
router.post("/login", validate(loginSchema), loginUser);
router.get("/get-user", verifyJWT, getUser);
router.post("/logout", verifyJWT, logoutUser);
router.get("/get-colleges", getColleges);
export default router;
