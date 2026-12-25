
import express from "express";
import {
  openConversation,
  listConversations,
  getMessages,
} from "../controllers/chat.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/conversations", verifyJWT, openConversation);
router.get("/conversations", verifyJWT, listConversations);
router.get("/conversations/:conversationId/messages",verifyJWT,getMessages);  //using this 
// for getting old message ,any latest msg sent real time is gotten by socket
//  io.to(`conversation:${conversationId}`).emit(
//           "newMessage",
//           message
//         );





// router.post("/conversations/:conversationId/messages",verifyJWT,sendMessage);


export default router;
