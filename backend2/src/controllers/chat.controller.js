import { and, desc, eq, or } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  conversations,
  messages,
  products,
  users,
} from "../models/schema.js";
import { ApiError } from "../utils/api-error.js";
import { ApiResponse } from "../utils/api-response.js";

import { alias } from "drizzle-orm/pg-core";

const buyer = alias(users, "buyer");
const seller = alias(users, "seller");




const getParticipantConversation = async (conversationId, userId) => {

  const [conversation] = await db
    .select()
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
    throw new ApiError(404, "Conversation not found");
  }

  return conversation;
};

// POST /chat/conversations
// Body: { "productId": "<listing UUID>" }
const openConversation = async (req, res) => {
  const { productId } = req.body;

  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, productId));

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  if (product.sellerId === req.user.id) {
    throw new ApiError(400, "You cannot start a conversation with yourself");
  }

  // The unique listing/buyer constraint lets repeat requests reuse the thread.
  await db
    .insert(conversations)
    .values({
      productId,
      buyerId: req.user.id,
      sellerId: product.sellerId,
    })
    .onConflictDoNothing({
      target: [conversations.productId, conversations.buyerId], // If a chat thread already exists between this buyer and this product, it does not create a duplicate.
    });                                                         // and it just skips the insert

  const [conversation] = await db   // gets the just created conversation or exisitng one
    .select()
    .from(conversations)
    .where(
      and(
        eq(conversations.productId, productId),
        eq(conversations.buyerId, req.user.id)
      )
    );

  return res
    .status(200)
    .json(new ApiResponse(200, conversation, "Conversation ready"));
};


// GET /chat/conversations , all convos of a user
const listConversations = async (req, res) => {
  const rows = await db
    .select({
      id: conversations.id,
      productId: conversations.productId,
      buyerId: conversations.buyerId,
      sellerId: conversations.sellerId,
      updatedAt: conversations.updatedAt,
      productName: products.name,
      buyerName: buyer.username,
      sellerName: seller.username,
    })
    .from(conversations)
    .innerJoin(products, eq(conversations.productId, products.id))
    .innerJoin(buyer, eq(conversations.buyerId, buyer.id))
    .innerJoin(seller, eq(conversations.sellerId, seller.id))
    .where(
      or(
        eq(conversations.buyerId, req.user.id),
        eq(conversations.sellerId, req.user.id)
      )
    )
    .orderBy(desc(conversations.updatedAt));

  const result = rows.map((conversation) => ({
    id: conversation.id,
    productId: conversation.productId,
    buyerId: conversation.buyerId,
    sellerId: conversation.sellerId,
    otherUser:
      conversation.buyerId === req.user.id
        ? conversation.sellerName
        : conversation.buyerName,
    updatedAt: conversation.updatedAt,
    productName: conversation.productName,
    
  }));


//   But your frontend probably doesn't need both buyerName and sellerName. It only needs the name of the person you're chatting with.
// Your result map() transforms it into:
// {
//   id: "chat1",
//   buyerId: "user1",
//   sellerId: "user2",
//   productName: "Calculator",
//   otherUser: "Sam"
// }



  return res
    .status(200)
    .json(new ApiResponse(200, result, "Conversations fetched"));
};




//  if we send a msg to A but hes not online , the latest msg are send through socket but he will recieve them via http 

// GET /chat/conversations/:conversationId/messages
const getMessages = async (req, res) => {

  const conversation = await getParticipantConversation(
    req.params.conversationId,
    req.user.id
  );

  const recentMessages = await db
    .select({
      id: messages.id,
      senderId: messages.senderId,  // this for frotnend ui ,sender msg are on right side
      body: messages.body,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .where(eq(messages.conversationId, conversation.id))
    .orderBy(desc(messages.createdAt))
    .limit(100);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        conversation,
        messages: recentMessages.reverse(),
      },
      "Messages fetched"
    )
  );
};


//replcaed by socket event 

// // POST /chat/conversations/:conversationId/messages
// // Body: { "body": "Hi, is this still available?" }
// const sendMessage = async (req, res) => {

//   const conversation = await getParticipantConversation(
//     req.params.conversationId,
//     req.user.id
//   );
  
//   const body = typeof req.body.body === "string" ? req.body.body.trim() : "";

//   if (!body) {
//     throw new ApiError(400, "Message cannot be empty");
//   }

//   if (body.length > 2000) {
//     throw new ApiError(400, "Message cannot exceed 2000 characters");
//   }

//   const message = await db.transaction(async (tx) => {
//     const [created] = await tx
//       .insert(messages)
//       .values({
//         conversationId: conversation.id,
//         senderId: req.user.id,
//         body,
//       })
//       .returning({
//         id: messages.id,
//         senderId: messages.senderId,
//         body: messages.body,
//         createdAt: messages.createdAt,
//       });

//     await tx
//       .update(conversations)  //. This is what moves this conversation to the very top of both users' inbox lists
//       .set({ updatedAt: new Date() })
//       .where(eq(conversations.id, conversation.id));

//     return created;
//   });

//   return res
//     .status(201)
//     .json(new ApiResponse(201, message, "Message sent"));
// };

export {
  openConversation,
  listConversations,
  getMessages
};