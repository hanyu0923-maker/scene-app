import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.error("GEMINI_API_KEY is missing. AI features will be disabled.");
}

export const ai = new GoogleGenAI({ apiKey: apiKey || '' });

export const MODELS = {
  TEXT: "gemini-3-flash-preview",
  VISION: "gemini-3-flash-preview",
};
