
import type { NextFunction, Request, Response } from "express";

import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";

import config from "../config/database.js";

type UserRole = "contributor" | "maintainer";

export interface AuthenticatedUser {
  id: number;
  name: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

function isAuthenticatedUser(
  payload: string | JwtPayload,
): payload is JwtPayload & AuthenticatedUser {
  if (typeof payload !== "object" || payload === null) {
    return false;
  }

  return (
    typeof payload.id === "number" &&
    Number.isSafeInteger(payload.id) &&
    payload.id > 0 &&
    typeof payload.name === "string" &&
    (payload.role === "contributor" ||
      payload.role === "maintainer")
  );
}

export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const authorization = req.get("authorization");

  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : authorization?.trim();

  if (!token) {
    res.status(401).json({
      success: false,
      message: "Authentication token is required",
    });
    return;
  }

  try {
    const payload = jwt.verify(token, config.jwt_secret);

    if (!isAuthenticatedUser(payload)) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
      return;
    }

    req.user = {
      id: payload.id,
      name: payload.name,
      role: payload.role,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token",
      });
      return;
    }

    next(error);
  }
}
