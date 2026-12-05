import { Request, Response, NextFunction } from "express";

export class AppError extends Error {
  statusCode: number;
  status: string;
  isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

type ErrorLike = {
  name?: string;
  message?: string;
  code?: string;
  isOperational?: boolean;
  statusCode?: number;
  status?: string;
};

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
) => {
  const error: ErrorLike =
    typeof err === "object" && err !== null ? (err as ErrorLike) : {};

  console.error(`[ERROR] ${req.method} ${req.url}:`, error.message);

  if (error.name === "JsonWebTokenError") {
    return res.status(401).json({ status: "fail", message: "Invalid token" });
  }
  if (error.name === "TokenExpiredError") {
    return res.status(401).json({ status: "fail", message: "Expired token" });
  }

  if (error.code === "22P02") {
    return res
      .status(400)
      .json({ status: "fail", message: "Invalid identifier format" });
  }

  if (error.isOperational) {
    return res.status(error.statusCode ?? 500).json({
      status: error.status,
      message: error.message,
    });
  }

  res.status(500).json({
    status: "error",
    message: "Internal server error.",
  });
};
