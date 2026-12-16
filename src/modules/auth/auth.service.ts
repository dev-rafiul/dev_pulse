import { queryOne } from "../../utils/database.js";
import type {
  LoginInput,
  RegisteredUser,
  SignupInput,
  UserCredentials,
} from "./auth.types.js";

export async function registerUser(
  input: SignupInput,
  passwordHash: string,
): Promise<RegisteredUser> {
  const user = await queryOne<RegisteredUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [input.name, input.email, passwordHash, input.role],
  );

  if (!user) {
    throw new Error("User insert returned no row");
  }

  return user;
}

export async function findUserByEmail(
  email: LoginInput["email"],
): Promise<UserCredentials | undefined> {
  return queryOne<UserCredentials>(
    `SELECT id, name, email, password, role, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email],
  );
}
