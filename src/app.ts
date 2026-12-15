import cors from "cors";
import express, { type Request, type Response } from "express";
import authRouter from "./routes/auth.js";

const app = express();



app.use(cors());
app.use(express.json());
app.use("/api/auth", authRouter);

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Welcome",
  });
});


export default app;

