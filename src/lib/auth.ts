import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";

export interface AdminSessionUser {
  id: string;
  email: string;
  role: "superadmin" | "admin";
}

export class UnauthorizedAdminError extends Error {
  constructor(message = "Admin authentication required") {
    super(message);
    this.name = "UnauthorizedAdminError";
  }
}

/**
 * Verifies the current request has an authenticated admin or superadmin session.
 * Call inside every admin Server Action and Route Handler.
 */
export async function requireAdmin(): Promise<AdminSessionUser> {
  const session = await auth();
  const user = session?.user;

  if (!user?.id || (user.role !== "admin" && user.role !== "superadmin")) {
    throw new UnauthorizedAdminError();
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
}

/**
 * Verifies admin session for Server Component pages, redirecting to /admin/login if missing.
 */
export async function requireAdminOrRedirect(): Promise<AdminSessionUser> {
  await connection();
  const session = await auth();
  const user = session?.user;

  if (!user?.id || (user.role !== "admin" && user.role !== "superadmin")) {
    redirect("/admin/login");
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
}
