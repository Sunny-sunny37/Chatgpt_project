import express from "express";
const chatRoute = express.Router();
import {
  createConversionController,
  getConversionController,
  getChatSessionsController,
} from "./controler/chat.controler.js";

// /api/chat/sessions
chatRoute.get("/sessions", getChatSessionsController);

// /api/chat/conversion
chatRoute.post("/conversion", createConversionController);
chatRoute.get("/conversion", getConversionController);

export default chatRoute;
