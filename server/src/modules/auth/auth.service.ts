
import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";

import prisma from "../../lib/prisma.js";
import type { RegisterInput, LoginInput } from "./auth.schema.js";

import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "./auth.tokens.js";

const SALT_ROUNDS = 12;
const REFRESH_TOKEN_EXPIRY_DAYS = 7;

function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// Generate tokens and store the refresh token hash.
async function issueTokens(userId: string) {
  const accessToken = generateAccessToken(userId);
  const refreshToken = generateRefreshToken(userId);

  const tokenHash = hashRefreshToken(refreshToken);

  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  );

  await prisma.refreshToken.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  return {
    accessToken,
    refreshToken,
  };
}

export const authService = {
  // Register a new user.
  async register(input: RegisterInput) {
    const existingUser = await prisma.user.findUnique({
      where: {
        email: input.email,
      },
    });

    if (existingUser) {
      throw new Error("Email is already registered");
    }

    const passwordHash = await bcrypt.hash(
      input.password,
      SALT_ROUNDS
    );

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const tokens = await issueTokens(user.id);

    return {
      user,
      tokens,
    };
  },

  // Authenticate an existing user.
  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: {
        email: input.email,
      },
    });

    if (!user) {
      throw new Error("Invalid email or password");
    }

    const isPasswordValid = await bcrypt.compare(
      input.password,
      user.passwordHash
    );

    if (!isPasswordValid) {
      throw new Error("Invalid email or password");
    }

    const tokens = await issueTokens(user.id);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      tokens,
    };
  },

  // Validate and rotate a refresh token.
  async refresh(token: string) {
    let userId: string;

    try {
      userId = verifyRefreshToken(token);
    } catch {
      throw new Error("Invalid or expired refresh token");
    }

    const tokenHash = hashRefreshToken(token);

    const storedToken = await prisma.refreshToken.findUnique({
      where: {
        tokenHash,
      },
    });

    const now = new Date();

    if (
      !storedToken ||
      storedToken.userId !== userId ||
      storedToken.revokedAt !== null ||
      storedToken.expiresAt <= now
    ) {
      throw new Error("Invalid or expired refresh token");
    }

    // Prepare the replacement tokens.
    const accessToken = generateAccessToken(userId);
    const refreshToken = generateRefreshToken(userId);

    const newTokenHash = hashRefreshToken(refreshToken);

    const newExpiresAt = new Date(
      Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000
    );

    // Revoke the old token and create its replacement atomically.
    await prisma.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: {
          id: storedToken.id,
          revokedAt: null,
          expiresAt: {
            gt: now,
          },
        },
        data: {
          revokedAt: now,
        },
      });

      if (revoked.count !== 1) {
        throw new Error("Invalid or expired refresh token");
      }

      await tx.refreshToken.create({
        data: {
          tokenHash: newTokenHash,
          userId,
          expiresAt: newExpiresAt,
        },
      });
    });

    return {
      accessToken,
      refreshToken,
    };
  },

  // Revoke a refresh token during logout.
  async logout(token: string) {
    const tokenHash = hashRefreshToken(token);

    await prisma.refreshToken.updateMany({
      where: {
        tokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    return {
      message: "Logged out successfully",
    };
  },
};
