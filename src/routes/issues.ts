import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { pool } from "../db/index.js";

const issuesRouter = Router();
const SORT_VALUES = ["newest", "oldest"] as const;
const ISSUE_TYPES = ["bug", "feature_request"] as const;
const ISSUE_STATUSES = ["open", "in_progress", "resolved"] as const;

type IssueType = (typeof ISSUE_TYPES)[number];
type IssueStatus = (typeof ISSUE_STATUSES)[number];
type SortOrder = (typeof SORT_VALUES)[number];

interface IssueRow {
  id: number;
  title: string;
  description: string;
  type: IssueType;
  status: IssueStatus;
  reporter_id: number;
  created_at: Date;
  updated_at: Date;
}

interface Reporter {
  id: number;
  name: string;
  role: "contributor" | "maintainer";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOneOf<T extends readonly string[]>(
  value: unknown,
  options: T,
): value is T[number] {
  return typeof value === "string" && options.some((option) => option === value);
}

function parseIssueId(value: string): number | undefined {
  if (!/^[1-9]\d*$/.test(value)) {
    return undefined;
  }

  const issueId = Number(value);
  return Number.isSafeInteger(issueId) && issueId <= 2_147_483_647
    ? issueId
    : undefined;
}

issuesRouter.get("/", async (req, res) => {
  const sortParam = req.query.sort;
  if (sortParam !== undefined && !isOneOf(sortParam, SORT_VALUES)) {
    return res.status(400).json({
      success: false,
      message: "Sort must be 'newest' or 'oldest'",
    });
  }

  const typeParam = req.query.type;
  if (typeParam !== undefined && !isOneOf(typeParam, ISSUE_TYPES)) {
    return res.status(400).json({
      success: false,
      message: "Type must be 'bug' or 'feature_request'",
    });
  }

  const statusParam = req.query.status;
  if (statusParam !== undefined && !isOneOf(statusParam, ISSUE_STATUSES)) {
    return res.status(400).json({
      success: false,
      message: "Status must be 'open', 'in_progress', or 'resolved'",
    });
  }

  const sort: SortOrder = isOneOf(sortParam, SORT_VALUES)
    ? sortParam
    : "newest";
  const issueType: IssueType | undefined = isOneOf(typeParam, ISSUE_TYPES)
    ? typeParam
    : undefined;
  const status: IssueStatus | undefined = isOneOf(statusParam, ISSUE_STATUSES)
    ? statusParam
    : undefined;

  const conditions: string[] = [];
  const values: Array<IssueType | IssueStatus> = [];

  if (issueType) {
    values.push(issueType);
    conditions.push(`type = $${values.length}`);
  }

  if (status) {
    values.push(status);
    conditions.push(`status = $${values.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const direction = sort === "newest" ? "DESC" : "ASC";
  const issuesResult = await pool.query<IssueRow>(
    `SELECT id, title, description, type, status, reporter_id,
            created_at, updated_at
     FROM issues
     ${whereClause}
     ORDER BY created_at ${direction}, id ${direction}`,
    values,
  );
  const issues = issuesResult.rows;
  const reporterIds = [...new Set(issues.map((issue) => issue.reporter_id))];
  const reportersById = new Map<number, Reporter>();

  if (reporterIds.length > 0) {
    const reportersResult = await pool.query<Reporter>(
      `SELECT id, name, role
       FROM users
       WHERE id = ANY($1::int[])`,
      [reporterIds],
    );

    for (const reporter of reportersResult.rows) {
      reportersById.set(reporter.id, reporter);
    }
  }

  const data = issues.map((issue) => {
    const reporter = reportersById.get(issue.reporter_id);
    if (!reporter) {
      throw new Error(`Reporter ${issue.reporter_id} was not found`);
    }

    return {
      id: issue.id,
      title: issue.title,
      description: issue.description,
      type: issue.type,
      status: issue.status,
      reporter,
      created_at: issue.created_at,
      updated_at: issue.updated_at,
    };
  });

  return res.status(200).json({
    success: true,
    message: "Issues retrieved successfully",
    data,
  });
});

issuesRouter.get("/:id", async (req, res) => {
  const issueId = parseIssueId(req.params.id);
  if (issueId === undefined) {
    return res.status(400).json({
      success: false,
      message: "Issue ID must be a valid positive integer",
    });
  }

  const issueResult = await pool.query<IssueRow>(
    `SELECT id, title, description, type, status, reporter_id,
            created_at, updated_at
     FROM issues
     WHERE id = $1`,
    [issueId],
  );
  const issue = issueResult.rows[0];

  if (!issue) {
    return res.status(404).json({
      success: false,
      message: "Issue not found",
    });
  }

  const reporterResult = await pool.query<Reporter>(
    `SELECT id, name, role
     FROM users
     WHERE id = $1`,
    [issue.reporter_id],
  );
  const reporter = reporterResult.rows[0];

  if (!reporter) {
    throw new Error(`Reporter ${issue.reporter_id} was not found`);
  }

  return res.status(200).json({
    success: true,
    message: "Issue retrieved successfully",
    data: {
      id: issue.id,
      title: issue.title,
      description: issue.description,
      type: issue.type,
      status: issue.status,
      reporter,
      created_at: issue.created_at,
      updated_at: issue.updated_at,
    },
  });
});

issuesRouter.patch("/:id", authenticate, async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required",
    });
  }

  const issueId = parseIssueId(req.params.id);
  if (issueId === undefined) {
    return res.status(400).json({
      success: false,
      message: "Issue ID must be a valid positive integer",
    });
  }

  const body: unknown = req.body;
  if (!isRecord(body)) {
    return res.status(400).json({
      success: false,
      message: "Request body must be a JSON object",
    });
  }

  const keys = Object.keys(body);
  const allowedFields = ["title", "description", "type"];
  if (
    keys.length === 0 ||
    keys.some((key) => !allowedFields.includes(key))
  ) {
    return res.status(400).json({
      success: false,
      message: "Provide at least one supported field to update",
    });
  }

  const assignments: string[] = [];
  const updateValues: string[] = [];

  if (Object.prototype.hasOwnProperty.call(body, "title")) {
    if (typeof body.title !== "string") {
      return res.status(400).json({
        success: false,
        message: "Title must be a string",
      });
    }

    const title = body.title.trim();
    if (!title || Array.from(title).length > 150) {
      return res.status(400).json({
        success: false,
        message: "Title is required and must be at most 150 characters",
      });
    }

    updateValues.push(title);
    assignments.push(`title = $${updateValues.length + 1}`);
  }

  if (Object.prototype.hasOwnProperty.call(body, "description")) {
    if (typeof body.description !== "string") {
      return res.status(400).json({
        success: false,
        message: "Description must be a string",
      });
    }

    const description = body.description.trim();
    if (Array.from(description).length < 20) {
      return res.status(400).json({
        success: false,
        message: "Description must be at least 20 characters",
      });
    }

    updateValues.push(description);
    assignments.push(`description = $${updateValues.length + 1}`);
  }

  if (Object.prototype.hasOwnProperty.call(body, "type")) {
    if (body.type !== "bug" && body.type !== "feature_request") {
      return res.status(400).json({
        success: false,
        message: "Type must be 'bug' or 'feature_request'",
      });
    }

    updateValues.push(body.type);
    assignments.push(`type = $${updateValues.length + 1}`);
  }

  const maintainerParam = updateValues.length + 2;
  const reporterParam = updateValues.length + 3;
  const result = await pool.query<IssueRow>(
    `UPDATE issues
     SET ${assignments.join(", ")}, updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
       AND ($${maintainerParam}::boolean OR
            (reporter_id = $${reporterParam} AND status = 'open'))
     RETURNING id, title, description, type, status, reporter_id,
               created_at, updated_at`,
    [
      issueId,
      ...updateValues,
      req.user.role === "maintainer",
      req.user.id,
    ],
  );
  const issue = result.rows[0];

  if (!issue) {
    const existingIssue = await pool.query<{ id: number }>(
      "SELECT id FROM issues WHERE id = $1",
      [issueId],
    );

    if (!existingIssue.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "Issue not found",
      });
    }

    return res.status(403).json({
      success: false,
      message: "You are not allowed to update this issue",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Issue updated successfully",
    data: issue,
  });
});

issuesRouter.delete("/:id", authenticate, async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required",
    });
  }

  if (req.user.role !== "maintainer") {
    return res.status(403).json({
      success: false,
      message: "Only maintainers can delete issues",
    });
  }

  const issueId = parseIssueId(req.params.id);
  if (issueId === undefined) {
    return res.status(400).json({
      success: false,
      message: "Issue ID must be a valid positive integer",
    });
  }

  const result = await pool.query<{ id: number }>(
    "DELETE FROM issues WHERE id = $1 RETURNING id",
    [issueId],
  );

  if (!result.rows[0]) {
    return res.status(404).json({
      success: false,
      message: "Issue not found",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Issue deleted successfully",
  });
});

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
