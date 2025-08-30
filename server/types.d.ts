import "express-session";

declare module "express-session" {
  interface SessionData {
    user?: {
      id: string;
      username?: string;
      email?: string;
    };
    customerId?: string;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        username?: string;
        email?: string;
      };
    }
  }
}