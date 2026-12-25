import { ApiError } from "../utils/api-error.js"
import { users} from "../models/schema.js"
import jwt from "jsonwebtoken"
import { db } from "../db/index.js"
import { eq } from "drizzle-orm"


export const verifyJWT = async (req,res,next)=>{
    try{
        const token = req.headers.authorization?.split(" ")[1]
        if (!token){
            throw new ApiError(401,"Unauthorized, pls provide jwt")
        }
        const decodedToken = jwt.verify(token,process.env.JWT_ACCESS_SECRET)
        const [user] = await db.select().from(users).where(eq(users.id,decodedToken.userId))
        if (!user){              // happens when jwt remains valid but user deleted from DB
            throw new ApiError(401,"user not found")
        }
        req.user = user
        next()
    }catch(err){
        throw new ApiError(401,"Unauthorized")
    }
}


