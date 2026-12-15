import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import {
  createIssue,
  deleteIssue,
  getIssue,
  listIssues,
  updateIssue,
} from "./issues.controller.js";

const issuesRouter = Router();

issuesRouter.get("/", listIssues);
issuesRouter.get("/:id", getIssue);
issuesRouter.post("/", authenticate, createIssue);
issuesRouter.patch("/:id", authenticate, updateIssue);
issuesRouter.delete("/:id", authenticate, deleteIssue);

export default issuesRouter;
