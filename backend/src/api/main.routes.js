import express from "express";
import chatRoute from "./chat/chat.route.js";
// /api/chat
const mainRouter= express.Router();
mainRouter.use('/chat', chatRoute);
export default mainRouter;