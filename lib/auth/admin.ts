/**
 * Typed access to the BetterAuth admin endpoints exposed by @neon/auth.
 *
 * `auth.admin` is a runtime proxy, so TypeScript sees it as unknown — this
 * module declares the small surface we use. Every call forwards the current
 * request's session cookies upstream, so the caller must have the BetterAuth
 * "admin" role (neon_auth."user".role = 'admin') for these to succeed.
 */
import { auth } from "@/lib/auth/server";

interface AuthResult<T> {
  data: T | null;
  error: { message?: string; status?: number; code?: string } | null;
}

export interface AuthAdminApi {
  createUser(args: {
    email: string;
    password?: string;
    name: string;
    role?: string;
  }): Promise<AuthResult<{ user: { id: string } }>>;
  setRole(args: { userId: string; role: string }): Promise<AuthResult<unknown>>;
  updateUser(args: {
    userId: string;
    data: Record<string, unknown>;
  }): Promise<AuthResult<unknown>>;
  setUserPassword(args: {
    userId: string;
    newPassword: string;
  }): Promise<AuthResult<unknown>>;
  removeUser(args: { userId: string }): Promise<AuthResult<unknown>>;
}

export function adminApi(): AuthAdminApi {
  return auth.admin as unknown as AuthAdminApi;
}
