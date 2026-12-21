import express from "express";
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { readPublicConfig } from "./src/lib/supabasePublicConfig";

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

type ChatHistoryMessage = {
  role: "user" | "assistant";
  text: string;
};

type ChatRequestBody = {
  message?: string;
  history?: ChatHistoryMessage[];
  characterName?: string;
  characterPersona?: string;
  userName?: string;
  preferredGreeting?: string;
  voiceGender?: "female" | "male";
  memories?: Array<{ title: string; content: string; category: string }>;
  enabledSkills?: Array<{ name: string; description: string; triggerPhrase: string }>;
};

let cachedAiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return cachedAiClient;
}

async function startServer() {
  const app = express();

  app.use((_req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    next();
  });

  app.options("/api/{*path}", (_req, res) => {
    res.sendStatus(204);
  });

  app.use(express.json({ limit: "1mb" }));

  app.get("/api/config/public", async (_req, res) => {
    try {
      res.json(await readPublicConfig(process.env));
    } catch {
      res.status(503).json({ error: "Public configuration unavailable" });
    }
  });

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "Faizan Service Cloud",
      cloudAiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      timestamp: new Date().toISOString(),
    });
  });

  app.post("/api/ai/chat", async (req, res) => {
    try {
      const body = (req.body ?? {}) as ChatRequestBody;
      const userMessage = typeof body.message === "string" ? body.message.trim() : "";

      if (!userMessage) {
        return res.status(400).json({ error: "Message is required." });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            "Faizan Service Cloud AI key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets (or environment) or use Custom Endpoint mode in Settings.",
        });
      }

      const characterName = body.characterName?.trim() || "Faizan AI";
      const characterPersona =
        body.characterPersona?.trim() ||
        "Warm, intelligent Windows desktop companion who talks naturally, remembers the user, and helps around their PC.";
      const userName = body.userName?.trim() || "Friend";
      const greeting = body.preferredGreeting?.trim() || "Hey";

      const memoryContext =
        Array.isArray(body.memories) && body.memories.length > 0
          ? body.memories
              .slice(0, 12)
              .map((m) => `- [${m.category}] ${m.title}: ${m.content}`)
              .join("\n")
          : "No saved memories yet.";

      const skillsContext =
        Array.isArray(body.enabledSkills) && body.enabledSkills.length > 0
          ? body.enabledSkills
              .slice(0, 10)
              .map((s) => `- ${s.name} (trigger: "${s.triggerPhrase}"): ${s.description}`)
              .join("\n")
          : "Standard conversational companion.";

      const systemInstruction = [
        `You are ${characterName}, the official AI character of Faizan Service living inside ${userName}'s Windows PC.`,
        `Persona: ${characterPersona}`,
        `Voice tone: Natural spoken cadence suitable for ${body.voiceGender === "male" ? "a calm confident male voice" : "an expressive warm female voice"}. Keep replies concise (2-4 sentences unless detail is requested) so they sound natural spoken aloud.`,
        `Preferred user greeting: "${greeting}, ${userName}".`,
        `Saved user memories you know about ${userName}:\n${memoryContext}`,
        `Enabled PC skills:\n${skillsContext}`,
        `You can reply in English, Urdu, or Roman Urdu/Hindi seamlessly matching the user's language.`,
      ].join("\n\n");

      const recentHistory = Array.isArray(body.history)
        ? body.history
            .slice(-8)
            .map((h) => `${h.role === "user" ? userName : characterName}: ${h.text}`)
            .join("\n")
        : "";

      const fullInput = recentHistory
        ? `Recent conversation:\n${recentHistory}\n\n${userName}: ${userMessage}`
        : userMessage;

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: fullInput,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "low",
        },
        store: false,
      });

      const replyText = interaction.output_text?.trim();
      if (!replyText) {
        return res.status(502).json({
          error: "Faizan Service Cloud returned an empty response. Please try again.",
        });
      }

      return res.json({
        reply: replyText,
        model: "gemini-4-hydrogen",
        provider: "faizan-cloud",
      });
    } catch (error) {
      console.error("Faizan Cloud AI Error:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Faizan Service Cloud AI encountered an upstream error.";
      return res.status(502).json({ error: message });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("/{*path}", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Faizan Service server running at http://0.0.0.0:${PORT}`);
  });
}

void startServer();
