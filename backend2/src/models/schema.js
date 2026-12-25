import { pgTable, varchar, uuid, timestamp, boolean, pgEnum,integer,text,unique } from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["user", "admin"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: varchar("username", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  password:varchar("password").notNull(),
  collegeId: uuid("college_id").notNull()
  .references(() => colleges.id, { onDelete: "set null" }),

  passwordHash: varchar("password_hash").notNull(),

  role: roleEnum("role").notNull().default("user"),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().$onUpdate(() => new Date()),
  
});

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  sellerId: uuid("seller_id").references(() => users.id, { onDelete: "cascade" }).notNull(),  //onDelete: "cascade": If a seller user account is deleted from the database, all products belonging to that seller are automatically deleted too 
  
  name: varchar("name", { length: 255 }).notNull(),
  description:text("description",{length:255}).notNull(),
  price: integer("price").notNull(), // stored in minor units (cents, e.g. 1000 = $10.00)
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().$onUpdate(() => new Date()),
});

export const productImages = pgTable("product_images", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
  cloudinaryPublicId: varchar("cloudinary_public_id", { length: 255 }).notNull().unique(),
  imageUrl: text("image_url").notNull(),            
  sortOrder: integer("sort_order").notNull().default(0),  // thumbnail related ie images have an order

  createdAt: timestamp("created_at").notNull().defaultNow(),
});








export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    productId: uuid("product_id")
      .references(() => products.id, { onDelete: "cascade" })
      .notNull(),

    buyerId: uuid("buyer_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
      
    sellerId: uuid("seller_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    unique("conversation_listing_buyer_unique").on(  // for unique conversation between one person and one product 
      table.productId,
      table.buyerId
    ),
  ]
);

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),

  conversationId: uuid("conversation_id")
    .references(() => conversations.id, { onDelete: "cascade" })
    .notNull(),

  senderId: uuid("sender_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),

  body: text("body").notNull(),

  createdAt: timestamp("created_at").notNull().defaultNow(),
});



export const colleges = pgTable("colleges", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull().unique(),

});