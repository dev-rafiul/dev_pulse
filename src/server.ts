import app from "./app.js";
import pool from "pg";
import config from "./config/database.js";

const port = config.port;

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
