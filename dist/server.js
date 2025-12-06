"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const userRoutes_1 = __importDefault(require("./routes/userRoutes"));
const productRoutes_1 = __importDefault(require("./routes/productRoutes"));
const orderRoutes_1 = __importDefault(require("./routes/orderRoutes"));
const dotenv_1 = __importDefault(require("dotenv"));
const env_1 = require("./config/env");
const database_1 = require("./config/database");
const errorHandler_1 = require("./middlewares/errorHandler");
const morgan_1 = __importDefault(require("morgan"));
const rateLimits_1 = require("./config/rateLimits");
dotenv_1.default.config();
/**
 * Express Application Setup
 * RESTful API for Online Storefront
 */
// Validate environment variables on startup
(0, env_1.validateEnv)();
const app = (0, express_1.default)();
const port = +process.env.PORT;
const isProduction = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";
/**
 * Middleware Configuration
 */
app.use(rateLimits_1.apiRateLimit);
app.use(express_1.default.json());
// HTTP request logging
const logFormat = isProduction ? "combined" : "dev";
if (!isTest) {
    app.use((0, morgan_1.default)(logFormat));
}
/**
 * API Routes
 */
app.use("/api/users", userRoutes_1.default);
app.use("/api/products", productRoutes_1.default);
app.use("/api/orders", orderRoutes_1.default);
/**
 * Root endpoint
 */
app.get("/", function (_req, res) {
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
app.get("/health", async function (_req, res) {
    res.json({
        status: "healthy",
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
    });
});
/**
 * Error handler middleware (must be last)
 */
app.use(errorHandler_1.errorHandler);
/**
 * Graceful shutdown handler
 */
const gracefulShutdown = async (signal) => {
    console.log(`\n${signal} received. Starting graceful shutdown...`);
    try {
        await (0, database_1.closeDB)();
        console.log("✅ Graceful shutdown completed");
        process.exit(0);
    }
    catch (error) {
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
    (0, database_1.connectDB)()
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
}
else {
    // In test environment, start server without database connection
    app.listen(port, function () {
        console.log(`🧪 Test server started on port: ${port}`);
    });
}
exports.default = app;
//# sourceMappingURL=server.js.map