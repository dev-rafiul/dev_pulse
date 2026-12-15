import dotenv from "dotenv";
import path from "path";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
});

const connectionString = process.env.CONNECTIONSTRING;

if (!connectionString) {
  throw new Error("CONNECTIONSTRING is missing in .env");
}

const config = {
  connection_string: connectionString,
  port: process.env.PORT,
};

export default config;
