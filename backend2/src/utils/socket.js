
 // this file is to keep all the events of the ws.
 // what to do when specific Socket.IO events happen.

 // socketConnection(io) does not create a WebSocket connection. It only tells the backend what to do when a client connects.

import jwt from "jsonwebtoken";
import { and, eq, or } from "drizzle-orm";
import { db } from "../db/index.js";
import { conversations, messages } from "../models/schema.js";

export default function socketConnection(io) {

  // 1. io — the whole Socket.IO server

  // this runs after frontned gives a connection request, so a backend only server wont execute these
  // 1. Authentication middleware for ws 

  // this auth code runs only once initial during a frontend connection ie when we login 
  // it will only rerun due to useEffect after the jwt token chnages 
  // this whole connection stays alive unlike http/express rest where we have to auth every request

  io.use((socket, next) => {
    try {
      socket.user = jwt.verify(
        socket.handshake.auth.token,
        process.env.JWT_ACCESS_SECRET
      );

      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  // 2. Handle a connected user
  io.on("connection", (socket) => {
    const userId = socket.user.userId;

    // Personal room for notifications
    socket.join(`user:${userId}`);

    console.log("authenticated socket connected ,socketId:", socket.id);


    //the callback is for 
    // when frontned made a request to socket backend it never knew 
    // if it suceeded or fialed to show on ui so we need a callback for after the backend responds 
    // so that we know if what the react requested failed or suceeded


    // 3. Join a conversation
    socket.on("joinConversation", async ({ conversationId }, callback) => {
      try {
        const [conversation] = await db
          .select({ id: conversations.id })
          .from(conversations)
          .where(
            and(
              eq(conversations.id, conversationId),
              or(
                eq(conversations.buyerId, userId),
                eq(conversations.sellerId, userId)
              )
            )
          );

        if (!conversation) {
          return callback?.({ ok: false, error: "Access denied" });
        }

        await socket.join(`conversation:${conversationId}`);
        callback?.({ ok: true });
      } catch (error) {
        console.error(error);
        callback?.({ ok: false, error: "Could not join conversation" });  // A callback is a function used to send a response back to the frontend. That response can indicate success or failure.
      }
    });

    // 4. Send a message
    socket.on("sendMessage", async ({ conversationId, body }, callback) => {
  try {
    body = typeof body === "string" ? body.trim() : "";

    if (!body || body.length > 2000) {
      return callback?.({ ok: false, error: "Invalid message" });
    }

    // Check that the sender belongs to this conversation
    const [conversation] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(
        and(
          eq(conversations.id, conversationId),
          or(
            eq(conversations.buyerId, userId),
            eq(conversations.sellerId, userId)
          )
        )
      );

    if (!conversation) {
      return callback?.({ ok: false, error: "Access denied" });
    }

    // Save the message and update conversation in one transaction
    const message = await db.transaction(async (tx) => {
      const [newMessage] = await tx
        .insert(messages)
        .values({
          conversationId,
          senderId: userId,
          body,
        })
        .returning({
          id: messages.id,
          conversationId: messages.conversationId,
          senderId: messages.senderId,
          body: messages.body,
          createdAt: messages.createdAt,
        });

      await tx
        .update(conversations)
        .set({ updatedAt: new Date() })
        .where(eq(conversations.id, conversationId));

      return newMessage;
    });

    // Send the saved message to everyone in the room
    io.to(`conversation:${conversationId}`).emit("newMessage", message);    //live message emit, if receiver is offline ,he will recieve msg via http getMessage 
                                                                            // as we saved the msg to db also 

    callback?.({ ok: true, message });
  } catch (error) {
    console.error(error);
    callback?.({ ok: false, error: "Could not send message" });
  }
});

    // 5. Leave a conversation
    socket.on("leaveConversation", (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
    });

    // 6. Disconnect
    socket.on("disconnect", () => {
      console.log("Disconnected:", socket.id);
    });
  });
}
