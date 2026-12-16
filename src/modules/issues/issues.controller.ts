
import type { Request, Response } from "express";
import { sendError, sendSuccess } from "../../utils/apiResponse.js";
import { parsePositiveInteger } from "../../utils/validation.js";
import {
  createIssue as createIssueRecord,
  deleteIssue as deleteIssueRecord,
  getIssue as getIssueRecord,
  listIssues as listIssueRecords,
  updateIssue as updateIssueRecord,
} from "./issues.service.js";
import {
  parseCreateIssueBody,
  parseIssueFilters,
  parseUpdateIssueBody,
} from "./issues.validation.js";

// Safely parse issue ID from Express route params
function getIssueId(id: unknown): number | undefined {
  if (typeof id !== "string") {
    return undefined;
  }

  return parsePositiveInteger(id);
}

export async function listIssues(req: Request, res: Response): Promise<void> {
  const parsedFilters = parseIssueFilters(req.query);

  if (!parsedFilters.valid) {
    sendError(res, 400, parsedFilters.message, parsedFilters.errors);
    return;
  }

  const data = await listIssueRecords(parsedFilters.value);
  sendSuccess(res, 200, "Issues retrieved successfully", { data });
}

export async function getIssue(req: Request, res: Response): Promise<void> {
  const issueId = getIssueId(req.params.id);

  if (issueId === undefined) {
    sendError(res, 400, "Issue ID must be a valid positive integer");
    return;
  }

  const issue = await getIssueRecord(issueId);

  if (!issue) {
    sendError(res, 404, "Issue not found");
    return;
  }

  sendSuccess(res, 200, "Issue retrieved successfully", { data: issue });
}

export async function createIssue(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.user) {
    sendError(res, 401, "Authentication is required");
    return;
  }

  const parsedBody = parseCreateIssueBody(req.body);

  if (!parsedBody.valid) {
    sendError(res, 400, parsedBody.message, parsedBody.errors);
    return;
  }

  const issue = await createIssueRecord(parsedBody.value, req.user.id);

  sendSuccess(res, 201, "Issue created successfully", { data: issue });
}

export async function updateIssue(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.user) {
    sendError(res, 401, "Authentication is required");
    return;
  }

  const issueId = getIssueId(req.params.id);

  if (issueId === undefined) {
    sendError(res, 400, "Issue ID must be a valid positive integer");
    return;
  }

  const parsedBody = parseUpdateIssueBody(req.body);

  if (!parsedBody.valid) {
    sendError(res, 400, parsedBody.message, parsedBody.errors);
    return;
  }

  const result = await updateIssueRecord(issueId, parsedBody.value, {
    userId: req.user.id,
    role: req.user.role,
  });

  if (result.kind === "not_found") {
    sendError(res, 404, "Issue not found");
    return;
  }

  if (result.kind === "forbidden") {
    sendError(res, 403, "You are not allowed to update this issue");
    return;
  }

  sendSuccess(res, 200, "Issue updated successfully", {
    data: result.issue,
  });
}

export async function deleteIssue(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.user) {
    sendError(res, 401, "Authentication is required");
    return;
  }

  if (req.user.role !== "maintainer") {
    sendError(res, 403, "Only maintainers can delete issues");
    return;
  }

  const issueId = getIssueId(req.params.id);

  if (issueId === undefined) {
    sendError(res, 400, "Issue ID must be a valid positive integer");
    return;
  }

  const deleted = await deleteIssueRecord(issueId);

  if (!deleted) {
    sendError(res, 404, "Issue not found");
    return;
  }

  sendSuccess(res, 200, "Issue deleted successfully", {});
}
