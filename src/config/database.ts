import dotenv from "dotenv";
import path from "path";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
});

const connectionString = process.env.CONNECTIONSTRING;
const jwtSecret = process.env.JWT_SECRET;

if (!connectionString) {
  throw new Error("CONNECTIONSTRING is missing in .env");
}

if (!jwtSecret || Buffer.byteLength(jwtSecret, "utf8") < 32) {
  throw new Error("JWT_SECRET must be set to a value of at least 32 bytes");
}

const config = {
  connection_string: connectionString,
  jwt_secret: jwtSecret,
  port: process.env.PORT,
};

export default config;
