
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

// ============================================
// 1. GEMINI CONFIGURATION
// ============================================

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is not configured in .env");
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const normalizeModel = (model) =>
  model?.trim().replace(/^models\//, "");

const MODELS = [
  normalizeModel(
    process.env.GEMINI_MODEL || "gemini-3.8-flash"
  ),
  normalizeModel(process.env.GEMINI_FALLBACK_MODEL),
].filter(
  (model, index, array) =>
    model && array.indexOf(model) === index
);

const MAX_ATTEMPTS_PER_MODEL = 2;


// ============================================
// 2. EXTRACT GEMINI ERROR STATUS
// ============================================

const getErrorStatus = (error) => {
  const directStatus = Number(
    error?.status || error?.code
  );

  if (directStatus >= 400 && directStatus <= 599) {
    return directStatus;
  }

  try {
    const parsed = JSON.parse(error?.message || "{}");
    return Number(parsed?.error?.code) || null;
  } catch {
    return null;
  }
};

// ============================================
// 3. SPEED SETTINGS
// ============================================
//
// Gemini 3 "flash" models think at HIGH level by default, which is the
// main cause of slow responses. Study tasks don't need deep reasoning:
//   - Flash-Lite models accept MINIMAL (≈ no thinking, fastest)
//   - Other Flash models (e.g. gemini-3.8-flash) accept LOW at minimum
// Override with GEMINI_THINKING_LEVEL=minimal|low|medium|high|off
//
const THINKING_OVERRIDE = process.env.GEMINI_THINKING_LEVEL?.trim().toLowerCase();

const thinkingFor = (model) => {
  if (THINKING_OVERRIDE === "off") return null;
  if (THINKING_OVERRIDE) return { thinkingLevel: THINKING_OVERRIDE.toUpperCase() };
  return { thinkingLevel: /lite/i.test(model) ? "MINIMAL" : "LOW" };
};

// Models that rejected our thinking config (400) → call them without it
const noThinkingModels = new Set();

const buildConfig = (model, { json = false, schema = null, maxOutputTokens } = {}) => {
  const config = { temperature: json ? 0.6 : 0.7 };

  const thinking = noThinkingModels.has(model) ? null : thinkingFor(model);
  if (thinking) config.thinkingConfig = thinking;

  if (json) {
    // Native JSON mode: shorter, valid output, no Markdown to strip
    config.responseMimeType = "application/json";
    if (schema) config.responseSchema = schema;
  }

  if (maxOutputTokens) config.maxOutputTokens = maxOutputTokens;
  return config;
};

const isThinkingConfigError = (error) =>
  getErrorStatus(error) === 400 && /think/i.test(error?.message || "");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ============================================
// 4. GENERATE CONTENT WITH AUTOMATIC FALLBACK
// ============================================

const generateContent = async (prompt, options = {}) => {
  let lastError;

  if (MODELS.length === 0) {
    throw new Error("No Gemini model configured");
  }

  for (const model of MODELS) {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_MODEL; attempt++) {
      const started = Date.now();

      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: buildConfig(model, options),
        });

        const result = response.text;

        if (!result || !result.trim()) {
          throw new Error("Gemini returned an empty response");
        }

        console.log(`Gemini ${model} answered in ${Date.now() - started} ms`);
        return result.trim();
      } catch (error) {
        lastError = error;
        const status = getErrorStatus(error);

        // This model doesn't support the thinking level → retry without it
        if (isThinkingConfigError(error) && !noThinkingModels.has(model)) {
          console.warn(`${model} rejected the thinking config, retrying without it`);
          noThinkingModels.add(model);
          attempt--;
          continue;
        }

        console.error(`Gemini error (${model}, status ${status}): ${error.message}`);

        const retryable = [429, 500, 503].includes(status);

        if (retryable && attempt < MAX_ATTEMPTS_PER_MODEL) {
          // Short backoff: a user is waiting
          await sleep(800 + Math.floor(Math.random() * 600));
          continue;
        }

        if (retryable || status === 404) break; // next model

        throw error;
      }
    }
  }

  throw lastError || new Error("All Gemini models failed");
};

// Streaming version (chat): calls onToken(textPiece) as tokens arrive
export const generateContentStream = async (prompt, onToken) => {
  let lastError;

  for (const model of MODELS) {
    let streamedAnything = false;

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const stream = await ai.models.generateContentStream({
          model,
          contents: prompt,
          config: buildConfig(model),
        });

        let full = "";
        for await (const chunk of stream) {
          const piece = chunk.text;
          if (piece) {
            full += piece;
            streamedAnything = true;
            onToken(piece);
          }
        }

        if (!full.trim()) throw new Error("Gemini returned an empty response");
        return full.trim();
      } catch (error) {
        lastError = error;

        if (isThinkingConfigError(error) && !noThinkingModels.has(model)) {
          noThinkingModels.add(model);
          continue;
        }

        // Can't restart cleanly once text has been sent to the user
        if (streamedAnything) throw error;

        const status = getErrorStatus(error);
        console.error(`Gemini stream error (${model}, status ${status}): ${error.message}`);
        if ([429, 500, 503, 404].includes(status)) break;
        throw error;
      }
    }
  }

  throw lastError || new Error("All Gemini models failed");
};

// ============================================
// 4. PARSE JSON RESPONSE
// ============================================

const parseJSON = (text) => {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Empty response received from Gemini");
  }

  const cleaned = text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  // Try complete JSON
  try {
    return JSON.parse(cleaned);
  } catch {
    // Try extracting JSON array
    const arrayStart = cleaned.indexOf("[");
    const arrayEnd = cleaned.lastIndexOf("]");

    if (arrayStart !== -1 && arrayEnd > arrayStart) {
      try {
        return JSON.parse(
          cleaned.substring(arrayStart, arrayEnd + 1)
        );
      } catch {
        // Continue
      }
    }

    // Try extracting JSON object
    const objectStart = cleaned.indexOf("{");
    const objectEnd = cleaned.lastIndexOf("}");

    if (objectStart !== -1 && objectEnd > objectStart) {
      try {
        return JSON.parse(
          cleaned.substring(objectStart, objectEnd + 1)
        );
      } catch {
        // Continue
      }
    }
  }

  throw new Error("Invalid JSON response from Gemini");
};

// ============================================
// 6. PARALLEL BATCH GENERATION
// ============================================
//
// Output tokens are what take time. Instead of asking for 20 items in one
// long answer, we ask for small batches in parallel, each one focused on a
// different part of the document (more variety, much faster).
//
const BATCH_SIZE = 5;
const MAX_SECTION_CHARS = 9000;

const splitSections = (text, parts) => {
  const clean = text.replace(/\s+\n/g, "\n").trim();
  if (parts <= 1 || clean.length < 3000) {
    return Array(parts).fill(clean.slice(0, MAX_SECTION_CHARS * 2));
  }
  const size = Math.ceil(clean.length / parts);
  return Array.from({ length: parts }, (_, i) =>
    clean.slice(i * size, i * size + Math.min(size, MAX_SECTION_CHARS))
  );
};

const runBatches = async (text, total, buildPrompt, schema, validate, keyOf) => {
  const batches = Math.ceil(total / BATCH_SIZE);
  const sections = splitSections(text, batches);

  const results = await Promise.allSettled(
    sections.map((section, i) => {
      const n = i === batches - 1 ? total - BATCH_SIZE * (batches - 1) : BATCH_SIZE;
      return generateContent(buildPrompt(section, n, i, batches), { json: true, schema }).then(parseJSON);
    })
  );

  const seen = new Set();
  const items = [];

  results.forEach((r) => {
    if (r.status !== "fulfilled" || !Array.isArray(r.value)) {
      if (r.status === "rejected") console.error("Batch failed:", r.reason?.message);
      return;
    }
    r.value.filter(validate).forEach((item) => {
      const key = keyOf(item);
      if (!seen.has(key)) {
        seen.add(key);
        items.push(item);
      }
    });
  });

  if (items.length === 0) {
    const firstError = results.find((r) => r.status === "rejected")?.reason;
    throw firstError || new Error("Gemini did not return valid items");
  }

  return items.slice(0, total);
};

const normKey = (s) => s.toLowerCase().replace(/[^a-z0-9À-ɏ]+/g, " ").trim();

const DIFFICULTY = { type: Type.STRING, enum: ["easy", "medium", "hard"] };

const FLASHCARD_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING },
      answer: { type: Type.STRING },
      difficulty: DIFFICULTY,
    },
    required: ["question", "answer", "difficulty"],
    propertyOrdering: ["question", "answer", "difficulty"],
  },
};

const QUIZ_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING },
      options: { type: Type.ARRAY, items: { type: Type.STRING } },
      correctAnswer: { type: Type.STRING },
      explanation: { type: Type.STRING },
      difficulty: DIFFICULTY,
    },
    required: ["question", "options", "correctAnswer", "explanation", "difficulty"],
    propertyOrdering: ["question", "options", "correctAnswer", "explanation", "difficulty"],
  },
};

const partHint = (i, total) =>
  total > 1 ? `This text is part ${i + 1} of ${total} of the document. Only use this part.\n` : "";

// ============================================
// 7. GENERATE FLASHCARDS
// ============================================

export const generateFlashcards = async (text, count = 10) => {
  if (!text || !text.trim()) {
    throw new Error("Document text is empty");
  }

  const safeCount = Math.min(Math.max(Number(count) || 10, 1), 30);

  const cards = await runBatches(
    text,
    safeCount,
    (section, n, i, total) => `Create exactly ${n} study flashcards from the text below.
${partHint(i, total)}Rules: one key fact or concept per card; short clear question; accurate concise answer (max 2 sentences);
use only the text; mix difficulties (easy, medium, hard); answer in the language of the text.

TEXT:
${section}`,
    FLASHCARD_SCHEMA,
    (card) =>
      card &&
      typeof card.question === "string" && card.question.trim() &&
      typeof card.answer === "string" && card.answer.trim() &&
      ["easy", "medium", "hard"].includes(card.difficulty),
    (card) => normKey(card.question)
  );

  console.log(`Generated ${cards.length} flashcards`);
  return cards;
};

// ============================================
// 8. GENERATE QUIZ
// ============================================

export const generateQuiz = async (text, numQuestions = 5) => {
  if (!text || !text.trim()) {
    throw new Error("Document text is empty");
  }

  const safeCount = Math.min(Math.max(Number(numQuestions) || 5, 1), 30);

  const questions = await runBatches(
    text,
    safeCount,
    (section, n, i, total) => `Write exactly ${n} multiple-choice questions from the text below.
${partHint(i, total)}Rules: exactly 4 different options; correctAnswer must be copied exactly from options;
one-sentence explanation; mix difficulties (easy, medium, hard); use only the text; write in the language of the text.

TEXT:
${section}`,
    QUIZ_SCHEMA,
    (q) =>
      q &&
      typeof q.question === "string" && q.question.trim() &&
      Array.isArray(q.options) && q.options.length === 4 &&
      q.options.every((o) => typeof o === "string" && o.trim()) &&
      new Set(q.options).size === 4 &&
      typeof q.correctAnswer === "string" && q.options.includes(q.correctAnswer) &&
      typeof q.explanation === "string" &&
      ["easy", "medium", "hard"].includes(q.difficulty),
    (q) => normKey(q.question)
  );

  console.log(`Generated ${questions.length} quiz questions`);
  return questions;
};

// ============================================
// 9. GENERATE DOCUMENT SUMMARY
// ============================================

export const generateSummary = async (text) => {
  if (!text || !text.trim()) {
    throw new Error("Document text is empty");
  }

  const prompt = `
You are an intelligent AI learning assistant.

Create a clear, structured and useful summary
of the following document.

Include:
1. Main topic
2. Key concepts
3. Important information
4. Main conclusions

Rules:
- Use clear headings.
- Use concise paragraphs.
- Explain difficult concepts simply.
- Do not add information that is not present in the document.
- Keep the summary faithful to the original document.

DOCUMENT:
${text.substring(0, 15000)}
`;

  return await generateContent(prompt, { maxOutputTokens: 2048 });
};

// ============================================
// 10. GENERATE CHAT RESPONSE
// ============================================

export const buildChatPrompt = (context, question) => `
You are an intelligent AI learning assistant.

Answer the student's question using the provided document context.

Rules:
- Give clear and accurate answers.
- Use simple explanations whenever possible.
- Do not invent information.
- If the answer is not available in the document, say so.
- Provide examples when they help understanding.
- Answer in the same language as the student's question.

DOCUMENT CONTEXT:
${context || "No document context available."}

STUDENT QUESTION:
${question}

ANSWER:
`;

export const generateChat = async (context, question) => {
  if (!question || !question.trim()) {
    throw new Error("Question is required");
  }
  return await generateContent(buildChatPrompt(context, question));
};

export const streamChat = async (context, question, onToken) => {
  if (!question || !question.trim()) {
    throw new Error("Question is required");
  }
  return await generateContentStream(buildChatPrompt(context, question), onToken);
};

// ============================================
// GENERIC JSON GENERATION (used by AI recommendations)
// ============================================

export const generateJSON = async (prompt) => {
  const result = await generateContent(prompt);
  return parseJSON(result);
};

export const isConfigured = () => Boolean(process.env.GEMINI_API_KEY);
