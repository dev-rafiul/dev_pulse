import bcrypt from "bcrypt";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../../config/database.js";
import { sendError, sendSuccess } from "../../utils/apiResponse.js";
import { HttpError, isUniqueViolation } from "../../utils/errors.js";
import type { LoginResponseData } from "./auth.types.js";
import { findUserByEmail, registerUser } from "./auth.service.js";
import { parseLoginBody, parseSignupBody } from "./auth.validation.js";

export async function signup(req: Request, res: Response): Promise<void> {
  const parsedBody = parseSignupBody(req.body);
  if (!parsedBody.valid) {
    sendError(res, 400, parsedBody.message, parsedBody.errors);
    return;
  }

  const passwordHash = await bcrypt.hash(parsedBody.value.password, 12);

  try {
    const user = await registerUser(parsedBody.value, passwordHash);

    sendSuccess(res, 201, "User registered successfully", {
  data: user,
});
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new HttpError(409, "An account with this email already exists");
    }

    throw error;
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsedBody = parseLoginBody(req.body);
  if (!parsedBody.valid) {
    sendError(res, 400, parsedBody.message, parsedBody.errors);
    return;
  }

  const user = await findUserByEmail(parsedBody.value.email);
  if (
    !user ||
    !(await bcrypt.compare(parsedBody.value.password, user.password))
  ) {
    sendError(res, 401, "Invalid email or password");
    return;
  }

  const token = jwt.sign(
    { id: user.id, name: user.name, role: user.role },
    config.jwt_secret,
    { expiresIn: "1h" },
  );

  const data: LoginResponseData = {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at,
    },
  };
  sendSuccess(res, 200, "Login successful", { data });
}
