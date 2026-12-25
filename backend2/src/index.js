import cors from "cors";
import express from "express";
import 'dotenv/config'
import "./db/index.js"
import socketConnection from "./utils/socket.js"


import AuthRouter from "./routes/auth.route.js"
import ProductRouter from "./routes/product.routes.js"
import ChatRouter from './routes/chat.routes.js'



import http from "node:http";
import { Server } from "socket.io";
// import cookieParser from "cookie-parser";

const app = express()

const server = http.createServer(app);

// 1. io — the whole Socket.IO server
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    credentials: true,
  },
});

socketConnection(io);  //socketConnection(io) does not create a WebSocket connection. It only tells the backend what to do when a client connects.

const Port = process.env.PORT

app.use(express.json({ limit: "16kb" }))
app.use(express.urlencoded({ extended: true, limit: "16kb" }))
app.use(express.static("public"))
// app.use(cookieParser())

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}))


app.use("/auth", AuthRouter)
app.use('/products',ProductRouter)
app.use('/chat',ChatRouter)

app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
        statusCode,
        message: err.message || "Internal Server Error",
        success: false,
        errors: err.errors || []
    });
});



server.listen(Port, () => {
  console.log(`server running at http://localhost:${Port}`);
});