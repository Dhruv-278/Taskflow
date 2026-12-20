
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../../config/env.js";

// Generate a short-lived access token.
export function generateAccessToken(userId: string): string {
  return jwt.sign(
    { type: "access" },
    env.JWT_ACCESS_SECRET,
    {
      subject: userId,
      expiresIn: "15m",
    }
  );
}

// Generate a long-lived refresh token.
export function generateRefreshToken(userId: string): string {
  return jwt.sign(
    { type: "refresh" },
    env.JWT_REFRESH_SECRET,
    {
      subject: userId,
      expiresIn: "7d",
    }
  );
}

// Verify an access token and extract its user ID.
export function verifyAccessToken(token: string): string {
  const decoded = jwt.verify(
    token,
    env.JWT_ACCESS_SECRET
  ) as JwtPayload;

  if (
    typeof decoded.sub !== "string" ||
    decoded.type !== "access"
  ) {
    throw new Error("Invalid access token");
  }

  return decoded.sub;
}

// Verify a refresh token and extract its user ID.
export function verifyRefreshToken(token: string): string {
  const decoded = jwt.verify(
    token,
    env.JWT_REFRESH_SECRET
  ) as JwtPayload;

  if (
    typeof decoded.sub !== "string" ||
    decoded.type !== "refresh"
  ) {
    throw new Error("Invalid refresh token");
  }

  return decoded.sub;
}
