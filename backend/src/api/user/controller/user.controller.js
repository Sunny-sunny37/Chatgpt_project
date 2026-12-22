import {
  registerUserService,
  signInUserService,
  getRegisteredMembersService,
} from "../service/user.service.js";

export async function registerUserController(req, res, next) {
  try {
    const { firstName, lastName, email } = req.body;
    const user = await registerUserService({ firstName, lastName, email });

    res.status(201).json({
      success: true,
      message: "Registered successfully.",
      data: user,
    });
  } catch (error) {
    return next(error);
  }
}

export async function signInUserController(req, res, next) {
  try {
    const { firstName, lastName, email } = req.body;
    const user = await signInUserService({ firstName, lastName, email });

    res.status(200).json({
      success: true,
      message: "Signed in successfully.",
      data: user,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getRegisteredMembersController(req, res, next) {
  try {
    const members = await getRegisteredMembersService();

    res.status(200).json({
      success: true,
      message: "Registered members fetched successfully.",
      data: members,
    });
  } catch (error) {
    return next(error);
  }
}
