import {
  isOneOf,
  isRecord,
  type ValidationResult,
} from "../../utils/validation.js";
import {
  ISSUE_SORTS,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  type CreateIssueInput,
  type IssueFilters,
  type UpdateIssueInput,
} from "./issues.types.js";

export function parseIssueFilters(
  query: unknown,
): ValidationResult<IssueFilters> {
  if (!isRecord(query)) {
    return {
      valid: false,
      message: "Invalid query parameters",
    };
  }

  const sort = query.sort;
  if (sort !== undefined && !isOneOf(sort, ISSUE_SORTS)) {
    return {
      valid: false,
      message: "Sort must be 'newest' or 'oldest'",
    };
  }

  const type = query.type;
  if (type !== undefined && !isOneOf(type, ISSUE_TYPES)) {
    return {
      valid: false,
      message: "Type must be 'bug' or 'feature_request'",
    };
  }

  const status = query.status;
  if (status !== undefined && !isOneOf(status, ISSUE_STATUSES)) {
    return {
      valid: false,
      message: "Status must be 'open', 'in_progress', or 'resolved'",
    };
  }

  return {
    valid: true,
    value: {
      sort: isOneOf(sort, ISSUE_SORTS) ? sort : "newest",
      ...(isOneOf(type, ISSUE_TYPES) ? { type } : {}),
      ...(isOneOf(status, ISSUE_STATUSES) ? { status } : {}),
    },
  };
}

export function parseCreateIssueBody(
  body: unknown,
): ValidationResult<CreateIssueInput> {
  if (!isRecord(body)) {
    return {
      valid: false,
      message: "Request body must be a JSON object",
    };
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const type = isOneOf(body.type, ISSUE_TYPES) ? body.type : undefined;
  const errors: Record<string, string> = {};

  if (!title || Array.from(title).length > 150) {
    errors.title = "Title is required and must be at most 150 characters";
  }

  if (Array.from(description).length < 20) {
    errors.description = "Description must be at least 20 characters";
  }

  if (type === undefined) {
    errors.type = "Type must be 'bug' or 'feature_request'";
  }

  if (Object.keys(errors).length > 0 || type === undefined) {
    return {
      valid: false,
      message: "Invalid issue data",
      errors,
    };
  }

  return {
    valid: true,
    value: { title, description, type },
  };
}

export function parseUpdateIssueBody(
  body: unknown,
): ValidationResult<UpdateIssueInput> {
  if (!isRecord(body)) {
    return {
      valid: false,
      message: "Request body must be a JSON object",
    };
  }

  const keys = Object.keys(body);
  const allowedFields = ["title", "description", "type"];
  if (
    keys.length === 0 ||
    keys.some((key) => !allowedFields.includes(key))
  ) {
    return {
      valid: false,
      message: "Provide at least one supported field to update",
    };
  }

  const updates: UpdateIssueInput = {};
  const errors: Record<string, string> = {};

  if (Object.prototype.hasOwnProperty.call(body, "title")) {
    if (typeof body.title !== "string") {
      errors.title = "Title must be a string";
    } else {
      const title = body.title.trim();
      if (!title || Array.from(title).length > 150) {
        errors.title = "Title is required and must be at most 150 characters";
      } else {
        updates.title = title;
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, "description")) {
    if (typeof body.description !== "string") {
      errors.description = "Description must be a string";
    } else {
      const description = body.description.trim();
      if (Array.from(description).length < 20) {
        errors.description = "Description must be at least 20 characters";
      } else {
        updates.description = description;
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, "type")) {
    if (!isOneOf(body.type, ISSUE_TYPES)) {
      errors.type = "Type must be 'bug' or 'feature_request'";
    } else {
      updates.type = body.type;
    }
  }

  if (Object.keys(errors).length > 0) {
    return {
      valid: false,
      message: "Invalid issue data",
      errors,
    };
  }

  return {
    valid: true,
    value: updates,
  };
}
