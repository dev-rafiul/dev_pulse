import type { Response } from "express";

export type ApiSuccessResponse<Payload extends object> = {
  success: true;
  message: string;
} & Payload;

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Readonly<Record<string, string>>;
}

export function sendSuccess<TPayload extends object>(
  res: Response,
  statusCode: number,
  message: string,
  payload: TPayload,
): void {
  const response: ApiSuccessResponse<TPayload> = {
    success: true,
    message,
    ...payload,
  };
  res.status(statusCode).json(response);
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  errors?: Readonly<Record<string, string>>,
): void {
  const response: ApiErrorResponse = errors
    ? { success: false, message, errors }
    : {
      success: false,
      message,
    };
  res.status(statusCode).json(response);
}
