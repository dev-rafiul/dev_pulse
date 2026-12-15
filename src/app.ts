import cors from "cors";
import express, { type Request, type Response } from "express";
import { Pool } from "pg";
import { initDB } from "./db/index.js";
import config from "./config/database.js";

const app = express();

const pool = new Pool({
  connectionString: config.connection_string,
});

initDB();

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Welcome",
  });
});

app.use(cors());
app.use(express.json());

export default app;
