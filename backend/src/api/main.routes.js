import express from "express";
import chatRoute from "./chat/chat.route.js";
import userRoute from "./user/user.route.js";

// /api/chat
const mainRouter = express.Router();
mainRouter.use("/chat", chatRoute);
// /api/users
mainRouter.use("/users", userRoute);
export default mainRouter;