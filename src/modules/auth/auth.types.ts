export interface SignupInput {
  name: string;
  email: string;
  password: string;
  role: "contributor" | "maintainer";
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisteredUser {
  id: number;
  name: string;
  email: string;
  role: "contributor" | "maintainer";
  created_at: Date;
  updated_at: Date;
}

export interface LoginUser extends RegisteredUser {
  updated_at: Date;
}

export interface LoginResponseData {
  token: string;
  user: LoginUser;
}

export interface UserCredentials extends RegisteredUser {
  password: string;
  updated_at: Date;
}
