import express from "express";
import isAuth from "../middlewares/isAuth.js";
import upload from "../middlewares/multer.js";
import { scoreResume } from "../controllers/resume.controller.js";

const resumeRouter = express.Router();

resumeRouter.post("/analyze", isAuth, upload.single("resume"), scoreResume);

export default resumeRouter;
