import bcrypt from "bcrypt";
import { Router } from "express";
import { pool } from "../db/index.js";

const authRouter = Router();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}

authRouter.post("/signup", async (req, res) => {
  const body: unknown = req.body;

  if (!isRecord(body)) {
    return res.status(400).json({
      success: false,
      message: "Request body must be a JSON object",
    });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const errors: Record<string, string> = {};

  if (!name || Array.from(name).length > 255) {
    errors.name = "Name is required and must be at most 255 characters";
  }

  if (
    email.length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    errors.email = "A valid email address is required";
  }

  if (typeof body.password !== "string" || Array.from(password).length < 8) {
    errors.password = "Password must be at least 8 characters";
  } else if (Buffer.byteLength(password, "utf8") > 72) {
    errors.password = "Password must be at most 72 UTF-8 bytes";
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid signup data",
      errors,
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, role, created_at`,
      [name, email, passwordHash],
    );
    const user = result.rows[0];

    if (!user) {
      throw new Error("Signup insert returned no user");
    }

    return res.status(201).json({
      success: true,
      user,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    throw error;
  }
});

export default authRouter;
