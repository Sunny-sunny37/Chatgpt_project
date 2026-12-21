//const express = require('express');
import express from "express";
import pool from "./DB/db.config.js";
//console.log(express)
import mainRouter from "./src/api/main.routes.js";
import { errorHandler } from "./src/middleware/error-hundler.js";
import cors from 'cors';

const app = express();
app.use(express.json());// parss 
app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);

app.use('/api', mainRouter);
app.use(errorHandler);

async function startserver()
{
try {
    const connection= await pool.getConnection();
    connection.release(); 
// console.log("db connected");
const PORT = process.env.PORT || 3888;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});




//        app.listen(3888, err => {
// if(err){
//     throw err;
// }
//          console.log("server is running");
//        });
} catch (error) {
    console.error("erorr starting server", error.message);
}  
}
startserver();
