import express from "express";
const chatRoute= express.Router();
import {createConversionController, getConversionController} from './controler/chat.controler.js';
// /api/chat/conversion
chatRoute.post("/conversion", createConversionController);

chatRoute.get("/conversion", getConversionController
);
export default chatRoute;