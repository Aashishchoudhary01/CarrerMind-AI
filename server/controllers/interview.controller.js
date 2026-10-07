import fs from "fs/promises";
import fsSync from "fs";
import path from "path";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { askAI, extractJson } from "../services/openRouter.service.js";
import Interview from "../models/interviewModel.js";
import User from "../models/userModel.js";

const FALLBACK_QUESTIONS = {
    Technical: [
        "Can you briefly introduce yourself and describe the technical work you have done recently?",
        "Which programming languages and tools are you most comfortable with, and why do you prefer them?",
        "Describe a challenging technical problem you solved and explain the approach you took to fix it.",
        "How do you debug a production issue when the cause is not obvious from the logs?",
        "Explain how you would design a scalable system for a service that suddenly receives ten times more traffic."
    ],
    HR: [
        "Can you please introduce yourself and tell me what motivated you to apply for this role?",
        "What are your greatest professional strengths, and how have they helped you at work?",
        "Tell me about a time you faced a conflict with a teammate and how you resolved it.",
        "Describe a situation where you missed a deadline or made a mistake and what you learned from it.",
        "Where do you see your career in five years, and how does this role support that goal?"
    ]
};

const DIFFICULTIES = ["Easy", "Easy", "Medium", "Medium", "Hard"];
const TIME_LIMITS = [60, 60, 90, 90, 120];
const MAX_RESUME_CHARS = 12000;

const toStringArray = (value) =>
    Array.isArray(value) ? value.map((v) => String(v).trim()).filter(Boolean) : [];

const cleanQuestion = (line) =>
    line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").replace(/^["']|["']$/g, "").trim();

export const removeFile = async (filePath) => {
    if (filePath && fsSync.existsSync(filePath)) {
        await fs.unlink(filePath).catch(() => {});
    }
};

export const extractResumeText = async (file) => {
    const ext = path.extname(file.originalname).toLowerCase();

    if (ext === ".pdf") {
        const buffer = await fs.readFile(file.path);
        const parser = new PDFParse({ data: new Uint8Array(buffer) });
        try {
            const result = await parser.getText();
            return result.text || "";
        } finally {
            await parser.destroy().catch(() => {});
        }
    }

    if (ext === ".docx") {
        const result = await mammoth.extractRawText({ path: file.path });
        return result.value || "";
    }

    throw Object.assign(new Error("Only PDF or DOCX resumes are supported"), { status: 400 });
};

export const analyzeResume = async (req, res) => {
    const filePath = req.file?.path;
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Resume required" });
        }

        let resumeText;
        try {
            resumeText = (await extractResumeText(req.file)).replace(/\s+\n/g, "\n").trim();
        } catch (error) {
            console.error("Resume parsing error:", error);
            return res.status(422).json({
                message: "Could not read this file. Make sure it is a valid, non-password-protected PDF or DOCX."
            });
        }

        if (resumeText.length < 50) {
            return res.status(422).json({
                message: "No readable text found in the resume. Scanned or image-only resumes are not supported; upload a text-based PDF or DOCX."
            });
        }

        const messages = [
            {
                role: "system",
                content: `You analyze resumes for a mock interview platform. Return strictly JSON in this format:
{ "role": "string", "experience": "string", "summary": "string", "projects": ["string"], "skills": ["string"], "strengths": ["string"], "weaknesses": ["string"], "questions": ["string"] }
Rules:
- role: the most suitable job title for this candidate.
- experience: total experience like "2 years" or "Fresher".
- summary: 2-3 sentences about the candidate.
- strengths and weaknesses: 3-5 short items each, based only on the resume.
- questions: exactly 5 personalized interview questions of 15 to 25 words each, based on the candidate's projects, skills, and gaps.`
            },
            { role: "user", content: resumeText.slice(0, MAX_RESUME_CHARS) }
        ];

        let parsedData;
        try {
            parsedData = extractJson(await askAI(messages, { json: true }));
        } catch (error) {
            console.error("Resume Analysis AI Error:", error.message);
            return res.status(502).json({ message: error.message || "Failed to analyze resume with AI" });
        }

        return res.status(200).json({
            role: String(parsedData.role || "").trim(),
            experience: String(parsedData.experience || "").trim(),
            summary: String(parsedData.summary || "").trim(),
            projects: toStringArray(parsedData.projects),
            skills: toStringArray(parsedData.skills),
            strengths: toStringArray(parsedData.strengths),
            weaknesses: toStringArray(parsedData.weaknesses),
            questions: toStringArray(parsedData.questions).map(cleanQuestion).slice(0, 5),
            resumeText
        });
    } catch (error) {
        console.error("Resume Analysis Error:", error);
        return res.status(500).json({ message: "Failed to analyze resume" });
    } finally {
        await removeFile(filePath);
    }
};

export const generateQuestions = async (req, res) => {
    try {
        let { role, experience, mode, resumeText, projects, skills, summary, strengths, weaknesses, resumeQuestions } = req.body;

        if (!role || !experience || !mode) {
            return res.status(400).json({ message: "Role, experience, and mode are required" });
        }

        role = String(role).trim();
        experience = String(experience).trim();
        mode = String(mode).trim();

        if (!["HR", "Technical"].includes(mode)) {
            return res.status(400).json({ message: "Mode must be HR or Technical" });
        }

        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: "User not found" });
        if (user.credits < 50) return res.status(400).json({ message: "Not enough credits. Minimum 50 required." });

        const join = (value) => (Array.isArray(value) && value.length > 0 ? value.join(", ") : "None");
        const safeResume = resumeText ? String(resumeText).trim().slice(0, MAX_RESUME_CHARS) : "None";

        const systemPrompt = `You are a professional human interviewer conducting a ${mode} interview.
Generate exactly 5 interview questions.
Rules:
- 15 to 25 words per question.
- Single complete sentence.
- Do not number them.
- No explanations.
- One question per line only.
- If resume details are provided, personalize the questions to the candidate's projects, skills, strengths, and weaknesses.
- Difficulty progression: Q1 (Easy), Q2 (Easy), Q3 (Medium), Q4 (Medium), Q5 (Hard).`;

        const userPrompt = `Role: ${role}
Experience: ${experience}
Mode: ${mode}
Resume Summary: ${summary || "None"}
Projects: ${join(projects)}
Skills: ${join(skills)}
Strengths: ${join(strengths)}
Weaknesses: ${join(weaknesses)}
Suggested Questions From Resume: ${join(resumeQuestions)}
Resume: ${safeResume}`;

        let rawQuestions = [];
        let usedFallback = false;
        let warning = "";

        try {
            const aiResponse = await askAI([
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt }
            ]);
            rawQuestions = aiResponse
                .split("\n")
                .map(cleanQuestion)
                .filter((q) => q.length > 10)
                .slice(0, 5);
        } catch (error) {
            console.error("Question generation AI error:", error.message);
            warning = error.message;
        }

        if (rawQuestions.length === 0) {
            usedFallback = true;
            rawQuestions = FALLBACK_QUESTIONS[mode];
            warning = warning || "AI returned no questions.";
        }

        const formattedQuestions = rawQuestions.map((q, index) => ({
            question: q,
            difficulty: DIFFICULTIES[index] || "Hard",
            timeLimit: TIME_LIMITS[index] || 120
        }));

        const interview = await Interview.create({
            userId: req.userId,
            role,
            experience,
            mode,
            resumeText: safeResume,
            questions: formattedQuestions
        });

        if (!usedFallback) {
            user.credits -= 50;
            await user.save();
        }

        return res.status(200).json({
            interviewId: interview._id,
            creditLeft: user.credits,
            userName: user.name,
            questions: interview.questions,
            usedFallback,
            warning: usedFallback ? `${warning} Standard questions were used and no credits were charged.` : ""
        });
    } catch (error) {
        console.error("Generate Questions Error:", error);
        return res.status(500).json({ message: "Failed to create interview" });
    }
};

export const submitAnswer = async (req, res) => {
    try {
        const { interviewId, questionIndex, timeTaken } = req.body;
        const answer = typeof req.body.answer === "string" ? req.body.answer.trim() : "";
        const interview = await Interview.findById(interviewId);

        if (!interview) return res.status(404).json({ message: "Interview not found" });

        if (interview.userId.toString() !== req.userId) {
            return res.status(403).json({ message: "You do not have access to this interview" });
        }

        const question = interview.questions[questionIndex];

        if (!question) {
            return res.status(400).json({ message: "Invalid question index" });
        }

        if (!answer) {
            question.score = 0;
            question.feedback = "You did not submit an answer.";
            question.answer = "";
            await interview.save();
            return res.status(200).json({ feedback: question.feedback });
        }

        if (timeTaken > question.timeLimit) {
            question.score = 0;
            question.feedback = "Time limit exceeded. Answer not evaluated.";
            question.answer = answer;
            await interview.save();
            return res.status(200).json({ feedback: question.feedback });
        }

        const systemPrompt = `You are a professional human interviewer evaluating an answer.
Score the answer from 0 to 10.
Evaluate Confidence, Communication, and Correctness (0-10 each).
Provide a 10-15 word honest feedback.
Return ONLY valid JSON in this format: { "confidence": number, "communication": number, "correctness": number, "finalScore": number, "feedback": "string" }`;

        const userPrompt = `Question: ${question.question}\nAnswer: ${answer}`;

        const messages = [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
        ];

        const aiResponse = await askAI(messages, { json: true });
        const parsed = extractJson(aiResponse);

        question.answer = answer;
        const clamp = (n) => Math.min(10, Math.max(0, Number(n) || 0));
        question.confidence = clamp(parsed.confidence);
        question.communication = clamp(parsed.communication);
        question.correctness = clamp(parsed.correctness);
        question.score = clamp(parsed.finalScore);
        question.feedback = String(parsed.feedback || "Answer recorded.");

        await interview.save();

        return res.status(200).json({ feedback: parsed.feedback });
    } catch (error) {
        console.error("Submit Answer Error:", error);
        return res.status(502).json({ message: error.message || "Failed to submit answer" });
    }
};

export const finishInterview = async (req, res) => {
    try {
        const { interviewId } = req.body;
        const interview = await Interview.findById(interviewId);

        if (!interview) return res.status(404).json({ message: "Failed to find interview" });

        if (interview.userId.toString() !== req.userId) {
            return res.status(403).json({ message: "You do not have access to this interview" });
        }

        const totalQuestions = interview.questions.length;
        let totalScore = 0, totalConfidence = 0, totalCommunication = 0, totalCorrectness = 0;

        interview.questions.forEach((q) => {
            totalScore += (q.score || 0);
            totalConfidence += (q.confidence || 0);
            totalCommunication += (q.communication || 0);
            totalCorrectness += (q.correctness || 0);
        });

        const finalScore = Number((totalScore / totalQuestions).toFixed(1)) || 0;
        const avgConfidence = Number((totalConfidence / totalQuestions).toFixed(1)) || 0;
        const avgCommunication = Number((totalCommunication / totalQuestions).toFixed(1)) || 0;
        const avgCorrectness = Number((totalCorrectness / totalQuestions).toFixed(1)) || 0;

        interview.finalScore = finalScore;
        interview.status = "Completed";
        await interview.save();

        const questionsData = interview.questions.map(q => ({
            question: q.question,
            score: q.score,
            feedback: q.feedback,
            confidence: q.confidence,
            communication: q.communication,
            correctness: q.correctness
        }));

        return res.status(200).json({
            finalScore,
            confidence: avgConfidence,
            communication: avgCommunication,
            correctness: avgCorrectness,
            questions: questionsData
        });
    } catch (error) {
        console.error("Finish Interview Error:", error);
        return res.status(500).json({ message: "Failed to finish interview" });
    }
};

export const getMyInterviews = async (req, res) => {
    try {
        const interviews = await Interview.find({ userId: req.userId })
            .sort({ createdAt: -1 })
            .select("role experience mode finalScore status createdAt");

        return res.status(200).json(interviews);
    } catch (error) {
        console.error("Get History Error:", error);
        return res.status(500).json({ message: `Failed to find interviews: ${error.message}` });
    }
};

export const getInterviewReport = async (req, res) => {
    try {
        const interview = await Interview.findById(req.params.id);

        if (!interview) {
            return res.status(404).json({ message: "Interview not found" });
        }

        if (interview.userId.toString() !== req.userId) {
            return res.status(403).json({ message: "You do not have access to this interview" });
        }

        let totalConfidence = 0, totalCommunication = 0, totalCorrectness = 0;
        const totalQuestions = interview.questions.length;

        interview.questions.forEach((q) => {
            totalConfidence += (q.confidence || 0);
            totalCommunication += (q.communication || 0);
            totalCorrectness += (q.correctness || 0);
        });

        const avgConfidence = Number((totalConfidence / totalQuestions).toFixed(1)) || 0;
        const avgCommunication = Number((totalCommunication / totalQuestions).toFixed(1)) || 0;
        const avgCorrectness = Number((totalCorrectness / totalQuestions).toFixed(1)) || 0;

        return res.status(200).json({
            finalScore: interview.finalScore,
            confidence: avgConfidence,
            communication: avgCommunication,
            correctness: avgCorrectness,
            questions: interview.questions
        });
    } catch (error) {
        console.error("Get Report Error:", error);
        return res.status(500).json({ message: `Failed to fetch report: ${error.message}` });
    }
};