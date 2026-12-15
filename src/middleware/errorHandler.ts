import type { ErrorRequestHandler } from "express";
import { sendError } from "../utils/apiResponse.js";
import { HttpError } from "../utils/errors.js";

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  next,
) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof HttpError) {
    sendError(res, error.statusCode, error.message);
    return;
  }

  console.error("Unhandled request error:", error);
  sendError(res, 500, "Internal server error");
};
