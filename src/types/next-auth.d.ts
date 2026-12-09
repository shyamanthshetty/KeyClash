import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    role?: "superadmin" | "admin";
  }

  interface Session {
    user: {
      id: string;
      email: string;
      role: "superadmin" | "admin";
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: "superadmin" | "admin";
  }
}
