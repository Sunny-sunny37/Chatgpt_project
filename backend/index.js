// //const express = require('express');
// import express from "express";
// import pool from "./DB/db.config.js";
// //console.log(express)
// import mainRouter from "./src/api/main.routes.js";
// import { errorHandler } from "./src/middleware/error-hundler.js";
// import cors from 'cors';

// const app = express();
// app.use(express.json());// parss 
// app.use(
//   cors({
//     origin: "http://localhost:5173",
//   }),
// );

// app.use('/api', mainRouter);
// app.use(errorHandler);

// async function startserver()
// {
// try {
//     const connection= await pool.getConnection();
//     connection.release(); 
// // console.log("db connected");
// const PORT = process.env.PORT || 3888;

// app.listen(PORT, () => {
//   console.log(`Server is running on port ${PORT}`);
// });




// //        app.listen(3888, err => {
// // if(err){
// //     throw err;
// // }
// //          console.log("server is running");
// //        });
// } catch (error) {
//     console.error("erorr starting server", error.message);
// }  
// }
// startserver();

import express from "express";
import pool from "./DB/db.config.js";
import mainRouter from "./src/api/main.routes.js";
import { errorHandler } from "./src/middleware/error-hundler.js";
import { ensureUsersTable } from "./src/api/user/service/user.service.js";
import { ensureChatTables } from "./src/api/chat/service/chat.service.js";
import cors from "cors";

const app = express();

// Middleware
app.use(express.json({ limit: "15mb" }));

// Allow local frontend and deployed Vercel frontend
const allowedOrigins = [
  "http://localhost:5173",
  "https://chatgpt-project-sooty.vercel.app",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Test homepage
app.get("/", (req, res) => {
  res.status(200).send("ChatGPT Clone Backend is running successfully!");
});

// API routes
app.use("/api", mainRouter);

// Error handling middleware
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 3888;

async function startserver() {
  try {
    console.log("Checking TiDB database connection...");

    const connection = await pool.getConnection();
    connection.release();

    console.log("TiDB connected successfully!");

    await ensureUsersTable();
    console.log("Users table ready.");

    await ensureChatTables();
    console.log("Chat tables ready.");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Error starting server:", error);
    process.exit(1);
  }
}

startserver();
