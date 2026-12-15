import cors from "cors";
import express, { type Request, type Response } from "express";
import { Pool } from "pg";

const app = express();

const pool = new Pool({
  connectionString:
    "postgresql://neondb_owner:npg_bdRvmSA24QHx@ep-raspy-wildflower-avcprytw-pooler.c-11.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
});

const initDB = async () => {
  try {
    await pool.query(`
            CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role VARCHAR(20) DEFAULT 'contributor'
        CHECK (role IN ('contributor', 'maintainer')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
            `);
    console.log("Database Connected Successfully");
  } catch (error) {
    console.log(error);
  }
};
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
