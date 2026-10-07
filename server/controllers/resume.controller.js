import { askAI, extractJson } from "../services/openRouter.service.js";
import { extractResumeText, removeFile } from "./interview.controller.js";

const MAX_RESUME_CHARS = 14000;

const CATEGORIES = [
    { key: "ats", label: "ATS Compatibility", weight: 0.16 },
    { key: "structure", label: "Resume Structure & Formatting", weight: 0.10 },
    { key: "skills", label: "Skills & Keywords", weight: 0.14 },
    { key: "experience", label: "Work Experience", weight: 0.16 },
    { key: "projects", label: "Projects", weight: 0.10 },
    { key: "education", label: "Education", weight: 0.06 },
    { key: "achievements", label: "Achievements", weight: 0.10 },
    { key: "content", label: "Content Quality", weight: 0.10 },
    { key: "readability", label: "Readability", weight: 0.08 },
];

const clampScore = (n) => {
    const v = Math.round(Number(n));
    return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0;
};
const str = (v) => String(v ?? "").trim();
const strList = (v, max = 8) =>
    Array.isArray(v) ? v.map(str).filter(Boolean).slice(0, max) : [];

const normalize = (raw) => {
    const aiCats = Array.isArray(raw?.categories) ? raw.categories : [];

    const categories = CATEGORIES.map(({ key, label }) => {
        const found = aiCats.find((c) => str(c?.key).toLowerCase() === key) || {};
        return {
            key,
            label,
            score: clampScore(found.score),
            reason: str(found.reason) || "No explanation was returned for this category.",
            strengths: strList(found.strengths, 4),
            improvements: strList(found.improvements, 5),
        };
    });

    const overallScore = clampScore(
        categories.reduce((sum, c, i) => sum + c.score * CATEGORIES[i].weight, 0)
    );

    const recommendations = (Array.isArray(raw?.recommendations) ? raw.recommendations : [])
        .map((r) => ({
            priority: ["High", "Medium", "Low"].includes(str(r?.priority)) ? str(r.priority) : "Medium",
            title: str(r?.title),
            detail: str(r?.detail),
        }))
        .filter((r) => r.title)
        .slice(0, 8);
    const order = { High: 0, Medium: 1, Low: 2 };
    recommendations.sort((a, b) => order[a.priority] - order[b.priority]);

    const weakBullets = (Array.isArray(raw?.weakBullets) ? raw.weakBullets : [])
        .map((b) => ({ original: str(b?.original), issue: str(b?.issue), suggestion: str(b?.suggestion) }))
        .filter((b) => b.original)
        .slice(0, 5);

    return {
        overallScore,
        headline: str(raw?.headline),
        summary: str(raw?.summary),
        detectedRole: str(raw?.detectedRole),
        categories,
        strengths: strList(raw?.strengths, 6),
        weaknesses: strList(raw?.weaknesses, 6),
        missingKeywords: strList(raw?.missingKeywords, 12),
        formattingIssues: strList(raw?.formattingIssues, 6),
        unnecessaryContent: strList(raw?.unnecessaryContent, 5),
        weakBullets,
        recommendations,
    };
};

export const scoreResume = async (req, res) => {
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

        const targetRole = str(req.body?.targetRole).slice(0, 80);

        const system = `You are an expert resume reviewer and ATS specialist. Evaluate the resume text and return strictly JSON in this format:
{
  "headline": "string",
  "summary": "string",
  "detectedRole": "string",
  "categories": [
    { "key": "ats|structure|skills|experience|projects|education|achievements|content|readability", "score": 0-100, "reason": "string", "strengths": ["string"], "improvements": ["string"] }
  ],
  "strengths": ["string"],
  "weaknesses": ["string"],
  "missingKeywords": ["string"],
  "formattingIssues": ["string"],
  "unnecessaryContent": ["string"],
  "weakBullets": [ { "original": "string", "issue": "string", "suggestion": "string" } ],
  "recommendations": [ { "priority": "High|Medium|Low", "title": "string", "detail": "string" } ]
}
Rules:
- Include exactly one entry for each of the 9 category keys.
- Scores are integers 0-100. Be honest and calibrated: 90+ is exceptional, 70-89 is good, 50-69 is average, below 50 is weak. If a section (e.g. projects, education) is missing, score it low and say so in "reason".
- "reason" is 1-2 sentences explaining exactly why that score was given, citing what is present or missing in the resume.
- Category "strengths" (max 3) and "improvements" (max 4) are short, specific and actionable.
- Base everything only on the resume text. Never invent employers, dates, metrics or skills.
- ATS and formatting judgments must be inferred from the extracted text (section headings, contact info, dates, special characters, length, consistency). Do not claim to have seen visual layout.
- "weakBullets": up to 4 real bullet points quoted from the resume that are vague, duty-based or lack impact. "suggestion" is a stronger rewrite that uses placeholders like [X%] instead of made-up numbers.
- "missingKeywords": skills or terms commonly expected for the target role that are absent from the resume.
- "unnecessaryContent": things that add little value (e.g. photo/personal details, generic objective, outdated skills, filler).
- "recommendations": 5 to 7 items, each with a priority, ordered most impactful first. "title" is a short imperative; "detail" is 1-2 sentences.
- "headline" is one short sentence verdict. "summary" is 2-3 sentences.`;

        const user = `${targetRole ? `Target role: ${targetRole}\n` : "Target role: not provided, infer the most suitable role from the resume.\n"}Resume text:\n${resumeText.slice(0, MAX_RESUME_CHARS)}`;

        let parsed;
        try {
            parsed = extractJson(await askAI(
                [{ role: "system", content: system }, { role: "user", content: user }],
                { json: true }
            ));
        } catch (error) {
            console.error("Resume scoring AI error:", error.message);
            return res.status(502).json({ message: error.message || "Failed to analyze resume with AI" });
        }

        return res.status(200).json({
            ...normalize(parsed),
            targetRole,
            wordCount: resumeText.split(/\s+/).filter(Boolean).length,
        });
    } catch (error) {
        console.error("Resume scoring error:", error);
        return res.status(500).json({ message: "Failed to analyze resume" });
    } finally {
        await removeFile(filePath);
    }
};
