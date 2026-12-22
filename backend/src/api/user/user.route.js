import express from "express";
import {
  registerUserController,
  signInUserController,
  getRegisteredMembersController,
} from "./controller/user.controller.js";

const userRoute = express.Router();

// /api/users/register
userRoute.post("/register", registerUserController);

// /api/users/signin
userRoute.post("/signin", signInUserController);

// /api/users/members
userRoute.get("/members", getRegisteredMembersController);

export default userRoute;
