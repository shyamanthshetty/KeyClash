import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    role?: "superadmin" | "admin" | "contestant";
    username?: string | null;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      role: "superadmin" | "admin" | "contestant";
      username: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: "superadmin" | "admin" | "contestant";
    username?: string | null;
  }
}
