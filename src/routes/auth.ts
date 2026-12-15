import bcrypt from "bcrypt";
import { Router } from "express";
import jwt from "jsonwebtoken";
import config from "../config/database.js";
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
    const data = result.rows[0];

    if (!data) {
      throw new Error("Signup insert returned no user");
    }

    return res.status(201).json({
      success: true,
      "message": "User registered successfully",
      user: data,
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

authRouter.post("/login", async (req, res) => {
  const body: unknown = req.body;

  if (!isRecord(body)) {
    return res.status(400).json({
      success: false,
      message: "Request body must be a JSON object",
    });
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const errors: Record<string, string> = {};

  if (
    email.length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    errors.email = "A valid email address is required";
  }

  if (typeof body.password !== "string" || password.length === 0) {
    errors.password = "Password is required";
  } else if (Buffer.byteLength(password, "utf8") > 72) {
    errors.password = "Password must be at most 72 UTF-8 bytes";
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid login data",
      errors,
    });
  }

  const result = await pool.query(
    `SELECT id, name, email, password, role, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email],
  );
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  const token = jwt.sign(
    { id: user.id, name: user.name, role: user.role },
    config.jwt_secret,
    { expiresIn: "1h" },
  );

  return res.status(200).json({
    success: true,
    message: "Login successful",
    data: {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        created_at: user.created_at,
        updated_at: user.updated_at,
      },
    },
  });
});

export default authRouter;
