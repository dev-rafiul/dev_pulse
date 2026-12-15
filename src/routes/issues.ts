import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { pool } from "../db/index.js";

const issuesRouter = Router();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

issuesRouter.post("/", authenticate, async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required",
    });
  }

  const body: unknown = req.body;

  if (!isRecord(body)) {
    return res.status(400).json({
      success: false,
      message: "Request body must be a JSON object",
    });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title || Array.from(title).length > 150) {
    return res.status(400).json({
      success: false,
      message: "Title is required and must be at most 150 characters",
    });
  }

  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  if (Array.from(description).length < 20) {
    return res.status(400).json({
      success: false,
      message: "Description must be at least 20 characters",
    });
  }

  const type = body.type;
  if (type !== "bug" && type !== "feature_request") {
    return res.status(400).json({
      success: false,
      message: "Type must be 'bug' or 'feature_request'",
    });
  }

  const result = await pool.query(
    `INSERT INTO issues (title, description, type, reporter_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, title, description, type, status, reporter_id,
               created_at, updated_at`,
    [title, description, type, req.user.id],
  );
  const issue = result.rows[0];

  if (!issue) {
    throw new Error("Issue insert returned no row");
  }

  return res.status(201).json({
    success: true,
    message: "Issue created successfully",
    data: issue,
  });
});

export default issuesRouter;
