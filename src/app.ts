import cors from "cors";
import express, { type Request, type Response } from "express";
import authRouter from "./routes/auth.js";
import issuesRouter from "./routes/issues.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();



app.use(cors());
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/issues", issuesRouter);

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Welcome",
  });
});

app.use(errorHandler);

export default app;

