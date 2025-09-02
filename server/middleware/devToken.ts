import { Request, Response, NextFunction } from "express";

export function requireDevToken(req: Request, res: Response, next: NextFunction) {
  const token = req.headers["x-dev-token"];
  if (token && process.env.DEV_TOKEN && token === process.env.DEV_TOKEN) {
    return next();
  }
  return res.status(403).send("Forbidden");
}