import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const MAX_ATTEMPTS = 3;
const RETRYABLE = new Set([429, 500, 502, 503, 504]);

let client = null;

const getClient = () => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is missing. Add it to server/.env and restart the server.");
    }
    if (!client) {
        client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
    return client;
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const describeError = (error) => {
    const status = error?.status || error?.code;
    if (status === 400 || status === 401 || status === 403) {
        return "The Gemini API key was rejected. Check GEMINI_API_KEY in server/.env.";
    }
    if (status === 404) {
        return `Gemini model "${MODEL}" was not found. Check GEMINI_MODEL.`;
    }
    if (status === 429) {
        return "The AI provider rate limit was reached. Please try again in a moment.";
    }
    return error?.message || "Failed to communicate with AI";
};

export const askAI = async (messages, { json = false } = {}) => {
    const ai = getClient();
    const systemMessage = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
    const userMessage = messages.filter((m) => m.role === "user").map((m) => m.content).join("\n\n");

    let lastError;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
            const response = await ai.models.generateContent({
                model: MODEL,
                contents: userMessage,
                config: {
                    systemInstruction: systemMessage,
                    temperature: 0.7,
                    ...(json ? { responseMimeType: "application/json" } : {}),
                },
            });

            const text = response.text;
            if (!text || !text.trim()) {
                throw new Error("AI returned an empty response");
            }
            return text;
        } catch (error) {
            lastError = error;
            const status = error?.status || error?.code;
            console.error(`Gemini API error (attempt ${attempt}/${MAX_ATTEMPTS}):`, status || "", error?.message);
            if (attempt < MAX_ATTEMPTS && RETRYABLE.has(Number(status))) {
                await wait(attempt * 1000);
                continue;
            }
            break;
        }
    }

    throw new Error(describeError(lastError));
};

export const extractJson = (text) => {
    const cleaned = String(text).replace(/```json/gi, "").replace(/```/g, "").trim();
    try {
        return JSON.parse(cleaned);
    } catch {
        const start = cleaned.search(/[{[]/);
        const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
        if (start === -1 || end <= start) {
            throw new Error("AI response was not valid JSON");
        }
        return JSON.parse(cleaned.slice(start, end + 1));
    }
};
