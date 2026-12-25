import bcrypt from "bcrypt";
import {users,colleges} from "../models/schema.js"
import {db} from "../db/index.js"
import { eq } from "drizzle-orm";
import { ApiResponse } from "../utils/api-response.js";
import {ApiError} from "../utils/api-error.js"
import { generateAccessToken } from "../utils/token.js";

const SALT_ROUNDS = 10;   


const registerUser = async (req, res) => {
  const {username,email,password,collegeId} = req.body

  const [college] = await db.select().from(colleges).where(eq(colleges.id, collegeId));
  if (!college) {
    throw new ApiError(404, "College not found");
  }
  

  const [existingUser] = await db.select().from(users).where(eq(users.email, email));

  if (existingUser) { 
    throw new ApiError(400, "User already exists with this email");}
    
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  const passwordHash = await bcrypt.hash(password, salt);

  // the hash already has the salt in it so no need to pass it in db
  const [user] = await db.insert(users).values({
    username,
    email,
    password,
    passwordHash,
    collegeId,
  }).returning()


  return res.status(201).json(new ApiResponse(201, {username:user.username,email:user.email,role:user.role}, "User registered successfully"))
}


const loginUser = async (req,res)=>{
  const {email,password} = req.body

  const [user] = await db.select().from(users).where(eq(users.email,email))

  if(!user){
    throw new ApiError(400,"User not found")
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  
  if(!isPasswordValid){
    throw new ApiError(400,"Invalid password")
  }
  const token = generateAccessToken(user)

  return res.status(200).json(new ApiResponse(200, {user:{username:user.username,email:user.email,role:user.role},token}, "User logged in successfully"))
}


const logoutUser = async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, null, "User logged out successfully"));
};

const getUser = async (req,res)=>{
  return res.status(200).json(new ApiResponse(200,{
    username: req.user.username,
    email: req.user.email,
    role: req.user.role,
    collegeId: req.user.collegeId,
  }, "User fetched successfully"))
}


const getColleges = async (req, res) => {
  const collegeRows = await db
    .select({ id: colleges.id, name: colleges.name })
    .from(colleges)
    .orderBy(colleges.name);

  return res.status(200).json(
    new ApiResponse(200, { colleges: collegeRows }, "Colleges fetched successfully")
  );
};


export {registerUser,loginUser,getUser,logoutUser,getColleges};
