import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
const app = express();
// Security headers
app.use(helmet());
// Allow frontend communication
app.use(cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
}));
// Parse incoming JSON
app.use(express.json());
// Parse URL-encoded data
app.use(express.urlencoded({ extended: true }));
// API health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "TaskFlow API is healthy",
        timestamp: new Date().toISOString(),
    });
});
export default app;
//# sourceMappingURL=app.js.map