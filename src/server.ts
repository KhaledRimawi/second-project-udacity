import express, { Request, Response } from "express";
import userRoutes from "./routes/userRoutes";
import productRoutes from "./routes/productRoutes";
import orderRoutes from "./routes/orderRoutes";
import dotenv from "dotenv";
import { validateEnv } from "./config/env";
import { connectDB, closeDB } from "./config/database";
import { errorHandler } from "./middlewares/errorHandler";
import morgan from "morgan";
import { apiRateLimit } from "./config/rateLimits";

dotenv.config();

/**
 * Express Application Setup
 * RESTful API for Online Storefront
 */

// Validate environment variables on startup
validateEnv();

const app: express.Application = express();
const port: number = +process.env.PORT!;
const isProduction = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

/**
 * Middleware Configuration
 */
app.use(apiRateLimit);
app.use(express.json());

// HTTP request logging
const logFormat = isProduction ? "combined" : "dev";
if (!isTest) {
  app.use(morgan(logFormat));
}

/**
 * API Routes
 */
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);

/**
 * Root endpoint
 */
app.get("/", function (_req: Request, res: Response) {
  res.json({
    message: "Welcome to Online Storefront API",
    version: "1.0.0",
    endpoints: {
      users: "/api/users",
      products: "/api/products",
      orders: "/api/orders",
    },
  });
});

/**
 * Health check endpoint
 */
app.get("/health", async function (_req: Request, res: Response) {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

/**
 * Error handler middleware (must be last)
 */
app.use(errorHandler);

/**
 * Graceful shutdown handler
 */
const gracefulShutdown = async (signal: string) => {
  console.log(`\n${signal} received. Starting graceful shutdown...`);
  
  try {
    await closeDB();
    console.log("✅ Graceful shutdown completed");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error during shutdown:", error);
    process.exit(1);
  }
};

// Handle shutdown signals
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

/**
 * Start Server
 */
if (!isTest) {
  connectDB()
    .then(() => {
      app.listen(port, function () {
        console.log("=".repeat(50));
        console.log(`🚀 Server started successfully`);
        console.log(`📍 Port: ${port}`);
        console.log(`🌍 Environment: ${process.env.NODE_ENV || "development"}`);
        console.log(`🔗 URL: http://localhost:${port}`);
        console.log("=".repeat(50));
      });
    })
    .catch((error) => {
      console.error("❌ Failed to start server:", error);
      process.exit(1);
    });
} else {
  // In test environment, start server without database connection
  app.listen(port, function () {
    console.log(`🧪 Test server started on port: ${port}`);
  });
}

export default app;
