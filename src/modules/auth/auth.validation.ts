import {
  isRecord,
  normalizeEmail,
  type ValidationResult,
} from "../../utils/validation.js";
import type { LoginInput, SignupInput } from "./auth.types.js";

export function parseSignupBody(
  body: unknown,
): ValidationResult<SignupInput> {
  
  const role =
  body.role === undefined ? "contributor" : body.role;
  
  if (role !== "contributor" && role !== "maintainer") {
    errors.role = "Role must be contributor or maintainer";
  }

  
  if (!isRecord(body)) {
    return {
      valid: false,
      message: "Request body must be a JSON object",
    };
  }
  
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  const errors: Record<string, string> = {};

  if (!name || Array.from(name).length > 255) {
    errors.name = "Name is required and must be at most 255 characters";
  }

  if (!email) {
    errors.email = "A valid email address is required";
  }

  if (typeof body.password !== "string" || Array.from(password).length < 8) {
    errors.password = "Password must be at least 8 characters";
  } else if (Buffer.byteLength(password, "utf8") > 72) {
    errors.password = "Password must be at most 72 UTF-8 bytes";
  }

  if (Object.keys(errors).length > 0 || !email) {
    return {
      valid: false,
      message: "Invalid signup data",
      errors,
    };
  }

  return {
    valid: true,
    value: { name, email, password, role },
  };
}

export function parseLoginBody(
  body: unknown,
): ValidationResult<LoginInput> {
  if (!isRecord(body)) {
    return {
      valid: false,
      message: "Request body must be a JSON object",
    };
  }

  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  const errors: Record<string, string> = {};

  if (!email) {
    errors.email = "A valid email address is required";
  }

  if (typeof body.password !== "string" || password.length === 0) {
    errors.password = "Password is required";
  } else if (Buffer.byteLength(password, "utf8") > 72) {
    errors.password = "Password must be at most 72 UTF-8 bytes";
  }

  if (Object.keys(errors).length > 0 || !email) {
    return {
      valid: false,
      message: "Invalid login data",
      errors,
    };
  }

  return {
    valid: true,
    value: { email, password },
  };
}
