
import type { Request, Response } from "express";
import type {
  RegisterInput,
  LoginInput,
} from "./auth.schema.js";

// Contract for our authentication service.
export interface AuthService {
  register(input: RegisterInput): Promise<unknown>;
  login(input: LoginInput): Promise<unknown>;
  refresh(token: string): Promise<unknown>;
  logout(token: string): Promise<unknown>;
}

export function createAuthController(authService: AuthService) {
  return {
    // POST /register
    register: async (req: Request, res: Response) => {
      const result = await authService.register(
        req.body as RegisterInput
      );

      return res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: result,
      });
    },

    // POST /login
    login: async (req: Request, res: Response) => {
      const result = await authService.login(
        req.body as LoginInput
      );

      return res.status(200).json({
        success: true,
        message: "Login successful",
        data: result,
      });
    },

    // POST /refresh
    refresh: async (req: Request, res: Response) => {
      const { refreshToken } = req.body as {
        refreshToken: string;
      };

      const result = await authService.refresh(refreshToken);

      return res.status(200).json({
        success: true,
        message: "Tokens refreshed successfully",
        data: result,
      });
    },

// POST /logout
logout: async (req: Request, res: Response) => {
  const { refreshToken } = req.body as {
    refreshToken: string;
  };

  await authService.logout(refreshToken);

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
},
  };
}
