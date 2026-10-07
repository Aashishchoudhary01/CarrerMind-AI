import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/connectDB.js";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";

import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import interviewRouter from "./routes/interview.route.js";
import paymentRouter from "./routes/payment.route.js";
import resumeRouter from "./routes/resume.route.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

["MONGO_DB_URL", "JWT_SECRET", "GEMINI_API_KEY"].forEach((key) => {
    if (!process.env[key]) console.warn(`Missing required env variable: ${key}`);
});

app.use(cors({
    origin: (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
        return cb(new Error(`CORS blocked for origin ${origin}`));
    },
    credentials: true
}));
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        db: mongoose.connection.readyState === 1,
        ai: Boolean(process.env.GEMINI_API_KEY)
    });
});

app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/interview", interviewRouter);
app.use("/api/payment", paymentRouter);
app.use("/api/resume", resumeRouter);

app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    console.error("Unhandled Error:", err);
    let status = err.status || err.statusCode || 500;
    let message = err.message || "Internal Server Error";

    if (err.code === "LIMIT_FILE_SIZE") {
        status = 400;
        message = "Resume is too large. Maximum size is 5MB.";
    } else if (err.code === "LIMIT_UNEXPECTED_FILE") {
        status = 400;
        message = "Unexpected upload field. Use the 'resume' field.";
    } else if (err.name === "MulterError") {
        status = 400;
    }

    res.status(status).json({ message });
});

connectDB().finally(() => {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});
