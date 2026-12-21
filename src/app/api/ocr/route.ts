import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";

// Reading a sheet can take several AI attempts.
export const maxDuration = 60;
export const dynamic = "force-dynamic";

// Vercel rejects request bodies over 4.5 MB; keep a clear message just under that.
const MAX_IMAGE_CHARS = 4_400_000;

const HANDWRITING_RULES = `Rules for real registration sheets:
- Sheets may be handwritten, tilted, photographed at an angle, or multi-column tables. Read rotated text too.
- Expand ditto marks (", '', do, -do-, vertical lines/arrows) for City, Mandal, or Language from the row above.
- Keep regional/Indian names in clean Latin/English spelling when written in English or transliterate only if legible.
- Format 10-digit Indian phone numbers as pure 10 digits without spaces, dashes, +91, or leading 0. If illegible, omit or leave empty rather than inventing digits.
- Do not skip rows where city or email is blank; include every row that has a name or phone number.`;

const OCR_PROMPT = `You are an OCR scanner for Sahaja Yoga seeker registration sheets and handwritten registers.
Extract all contact/seeker records from the provided image into a JSON array of objects.

For each seeker/person found in the image, extract:
- "name": string (Full Name of seeker, e.g. "Ramesh Reddy")
- "phone": string (10-digit Indian mobile number formatted as pure digits without spaces or country code e.g. "9876543210")
- "city": string (City / Town / Mandal name, e.g. "Hyderabad", "Warangal", "Nizamabad", "Secunderabad", or "" if absent)
- "email": string (optional, empty string if not legible or not present)
- "preferredLanguage": string (optional, e.g. "Telugu", "Hindi", "English", "Odia", "Marathi")
- "notes": string (brief description or "OCR Scanned")

${HANDWRITING_RULES}

If the image contains no names or phone numbers, return an empty array: []
Return ONLY a valid JSON array of objects. Do NOT include markdown formatting, backticks, or explanatory text.`;

const OCR_PROMPT_PDF = `You are an OCR scanner for Sahaja Yoga seeker registration sheets and handwritten registers.
Extract all contact/seeker records from every page of this PDF document into a JSON array of objects.

For each seeker/person found in the document, extract:
- "name": string (Full Name of seeker, e.g. "Ramesh Reddy")
- "phone": string (10-digit Indian mobile number formatted as pure digits without spaces or country code e.g. "9876543210")
- "city": string (City / Town / Mandal name, e.g. "Hyderabad", "Warangal", "Nizamabad", "Secunderabad", or "" if absent)
- "email": string (optional, empty string if not legible or not present)
- "preferredLanguage": string (optional, e.g. "Telugu", "Hindi", "English", "Odia", "Marathi")
- "notes": string (brief description or "OCR Scanned")

${HANDWRITING_RULES}

This is a multi-page PDF document. Check ALL pages carefully.
If the document contains no names or phone numbers, return an empty array: []
Return ONLY a valid JSON array of objects. Do NOT include markdown formatting, backticks, or explanatory text.`;

// Ultra-resilient parser for JSON, Markdown tables, Bullet lists, Key-Values, and raw OCR text
function parseSeekersFromAiResponse(text: string): { seekers: any[]; success: boolean } {
  if (!text || !text.trim()) {
    return { seekers: [], success: true };
  }

  let cleaned = text.trim();

  // 1. Direct or Markdown-stripped JSON parse
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }

  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) return { seekers: parsed, success: true };
    if (parsed && typeof parsed === "object") {
      for (const key of Object.keys(parsed)) {
        if (Array.isArray(parsed[key])) return { seekers: parsed[key], success: true };
      }
      if (parsed.name || parsed.phone) return { seekers: [parsed], success: true };
    }
  } catch {
    // Continue to regex & heuristic parsing
  }

  // If AI explicitly says no records found or non-seeker image
  if (
    cleaned.startsWith("[]") ||
    cleaned.includes("no seeker") ||
    cleaned.includes("not a Sahaja Yoga") ||
    cleaned.includes("no contact") ||
    cleaned.includes("no record") ||
    cleaned.includes("cannot fulfill")
  ) {
    return { seekers: [], success: true };
  }

  // 2. Regex search for JSON array [ { ... } ]
  const arrayMatch = cleaned.match(/\[\s*\{[\s\S]*\}\s*\]/);
  if (arrayMatch) {
    try {
      const parsed = JSON.parse(arrayMatch[0]);
      if (Array.isArray(parsed)) return { seekers: parsed, success: true };
    } catch {
      // Continue
    }
  }

  // 2b. Recover complete objects if a long JSON array was truncated mid-output
  if (cleaned.trimStart().startsWith("[")) {
    const recovered: any[] = [];
    const objRegex = /\{[^{}]*\}/g;
    let m: RegExpExecArray | null;
    while ((m = objRegex.exec(cleaned)) !== null) {
      try {
        const item = JSON.parse(m[0]);
        if (item && (item.name || item.phone)) recovered.push(item);
      } catch {
        // Ignore partial trailing object
      }
    }
    if (recovered.length > 0) return { seekers: recovered, success: true };
  }

  // 3. Regex search for single JSON object { ... }
  const objMatch = cleaned.match(/\{[\s\S]*\}/);
  if (objMatch) {
    try {
      const parsed = JSON.parse(objMatch[0]);
      if (parsed && (parsed.name || parsed.phone)) return { seekers: [parsed], success: true };
    } catch {
      // Continue
    }
  }

  // 4. Markdown Table parser (| Name | Phone | City | ...)
  const tableRows = cleaned.split("\n").filter((l) => l.includes("|") && !l.includes("---"));
  if (tableRows.length >= 2) {
    const headerRow = tableRows[0].toLowerCase();
    if (headerRow.includes("name") || headerRow.includes("phone")) {
      const seekers: any[] = [];
      const headers = tableRows[0].split("|").map((h) => h.trim().toLowerCase());
      const nameIdx = headers.findIndex((h) => h.includes("name"));
      const phoneIdx = headers.findIndex((h) => h.includes("phone") || h.includes("mobile") || h.includes("contact"));
      const cityIdx = headers.findIndex((h) => h.includes("city") || h.includes("town") || h.includes("place") || h.includes("address"));
      const langIdx = headers.findIndex((h) => h.includes("lang"));

      for (let i = 1; i < tableRows.length; i++) {
        const cols = tableRows[i].split("|").map((c) => c.trim());
        if (cols.length >= 2) {
          const name = nameIdx !== -1 ? cols[nameIdx] : cols[1];
          const phone = phoneIdx !== -1 ? cols[phoneIdx] : cols[2];
          const city = cityIdx !== -1 ? cols[cityIdx] : "";
          const preferredLanguage = langIdx !== -1 ? cols[langIdx] : "Telugu";

          if (name && (phone || name.length > 2)) {
            seekers.push({
              name: name.replace(/^[*_#\s]+|[*_#\s]+$/g, ""),
              phone: phone ? phone.replace(/\D/g, "") : "",
              city: city ? city.replace(/^[*_#\s]+|[*_#\s]+$/g, "") : "",
              preferredLanguage: preferredLanguage || "Telugu",
              notes: "OCR Scanned",
            });
          }
        }
      }
      if (seekers.length > 0) return { seekers, success: true };
    }
  }

  // 5. Line-by-Line Key-Value & Phone Extractor
  const lines = cleaned.split("\n");
  const extractedSeekers: any[] = [];
  let currentSeeker: any = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const phoneMatch = trimmed.match(/(?:\+?91[\s\-]?)?([6789]\d{9})/);
    const nameMatch = trimmed.match(/(?:name|seeker|person)\s*[:=-]\s*([A-Za-z\s.'’]+?)(?:,|\n|phone|mobile|city|language|$)/i);
    const cityMatch = trimmed.match(/(?:city|town|place|address|mandal|dist)\s*[:=-]\s*([A-Za-z\s]+?)(?:,|\n|phone|mobile|language|$)/i);
    const langMatch = trimmed.match(/(?:lang|language)\s*[:=-]\s*([A-Za-z\s]+?)(?:,|\n|$)/i);

    const isNewItem = /^(\d+[\.\)]|\*|\-|\•)\s+/.test(trimmed);

    if (isNewItem && currentSeeker && (currentSeeker.name || currentSeeker.phone)) {
      extractedSeekers.push(currentSeeker);
      currentSeeker = null;
    }

    if (!currentSeeker) {
      currentSeeker = { name: "", phone: "", city: "", preferredLanguage: "", notes: "OCR Scanned" };
    }

    if (nameMatch) {
      currentSeeker.name = nameMatch[1].trim();
    } else if (isNewItem && !currentSeeker.name) {
      const withoutBullet = trimmed.replace(/^(\d+[\.\)]|\*|\-|\•)\s+/, "");
      const firstPart = withoutBullet.split(/[,-:|]/)[0]?.trim();
      if (firstPart && !/\d/.test(firstPart) && firstPart.length > 2) {
        currentSeeker.name = firstPart;
      }
    }

    if (phoneMatch) {
      currentSeeker.phone = phoneMatch[1];
    }
    if (cityMatch) {
      currentSeeker.city = cityMatch[1].trim();
    }
    if (langMatch) {
      currentSeeker.preferredLanguage = langMatch[1].trim();
    }

    if (currentSeeker.phone && (currentSeeker.name || isNewItem)) {
      if (!currentSeeker.name) {
        const words = trimmed.replace(phoneMatch ? phoneMatch[0] : "", "").replace(/[^\w\s]/g, " ").trim();
        const candidateName = words.split(/\s+/).slice(0, 3).join(" ");
        if (candidateName && candidateName.length > 2) {
          currentSeeker.name = candidateName;
        }
      }
      extractedSeekers.push(currentSeeker);
      currentSeeker = null;
    }
  }

  if (currentSeeker && (currentSeeker.name || currentSeeker.phone)) {
    extractedSeekers.push(currentSeeker);
  }

  return { seekers: extractedSeekers, success: true };
}

async function callGeminiModel(
  apiKey: string,
  model: string,
  prompt: string,
  base64Data: string,
  mimeType: string
) {
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1,
          maxOutputTokens: 8192,
        },
      }),
    }
  );
}

// 1. Google Gemini API Provider
async function tryGemini(apiKey: string, base64Data: string, mimeType: string, isPdf: boolean = false): Promise<{ seekers: any[]; success: boolean }> {
  // Active fast models first (gemini-3.8-flash succeeded reliably without 503 delays); escalate to Pro if empty.
  const models = [
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-flash-latest",
    "gemini-pro-latest",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
  ];
  const prompt = isPdf ? OCR_PROMPT_PDF : OCR_PROMPT;
  let lastError = "";
  let emptyResult: { seekers: any[]; success: boolean } | null = null;

  for (const model of models) {
    // Skip redundant flash fallbacks once a fast model succeeded cleanly; only check Pro if empty.
    if (emptyResult && !model.includes("pro")) {
      continue;
    }

    try {
      let response = await callGeminiModel(apiKey, model, prompt, base64Data, mimeType);

      if (response.status === 429) {
        console.warn(`Gemini (${model}) hit rate limit (429). Retrying after 2.5s backoff...`);
        await new Promise((resolve) => setTimeout(resolve, 2500));
        response = await callGeminiModel(apiKey, model, prompt, base64Data, mimeType);
      }

      if (!response.ok) {
        const errText = await response.text();
        if (errText.includes("leaked") || errText.includes("PERMISSION_DENIED")) {
          lastError = `Gemini API key is blocked/leaked. Please generate a new key at aistudio.google.com`;
          console.warn(lastError);
          return { seekers: [], success: false };
        }
        lastError = `Gemini (${model}) error ${response.status}: ${errText}`;
        console.warn(lastError);
        continue;
      }

      const result = await response.json();
      // Thinking models can split the answer across parts; join the non-thought text.
      const text = (result?.candidates?.[0]?.content?.parts || [])
        .filter((p: any) => typeof p?.text === "string" && !p.thought)
        .map((p: any) => p.text)
        .join("");
      const parsed = parseSeekersFromAiResponse(text || "");
      if (parsed.success && parsed.seekers.length > 0) {
        return parsed;
      }
      if (parsed.success) {
        emptyResult = parsed;
        if (model.includes("pro")) {
          return parsed;
        }
        console.log(`Gemini (${model}) found 0 seekers; checking deeper handwriting model...`);
      }
    } catch (e: any) {
      lastError = `Gemini (${model}) exception: ${e.message}`;
      console.warn(lastError);
    }
  }

  if (emptyResult) {
    return emptyResult;
  }
  throw new Error(lastError || "All Gemini models failed.");
}

// 3. Groq Vision API Provider (fast secondary vision fallback)
async function tryGroq(apiKey: string, dataUri: string): Promise<{ seekers: any[]; success: boolean }> {
  const models = ["meta-llama/llama-4-scout-17b-16e-instruct", "meta-llama/llama-4-maverick-17b-128e-instruct"];
  let lastError = "";

  for (const model of models) {
    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: OCR_PROMPT },
                { type: "image_url", image_url: { url: dataUri } },
              ],
            },
          ],
          temperature: 0.1,
          max_tokens: 4096,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        lastError = `Groq (${model}) error ${response.status}: ${errText}`;
        console.warn(lastError);
        continue;
      }

      const result = await response.json();
      const text = result?.choices?.[0]?.message?.content;
      const parsed = parseSeekersFromAiResponse(text || "");
      if (parsed.success) return parsed;
    } catch (e: any) {
      lastError = `Groq (${model}) exception: ${e.message}`;
      console.warn(lastError);
    }
  }

  throw new Error(lastError || "All Groq vision models failed.");
}

// 2. OpenRouter API Provider (Multi-Model Vision Router)
async function tryOpenRouter(apiKey: string, dataUri: string): Promise<{ seekers: any[]; success: boolean }> {
  const models = [
    "openrouter/free",
    "google/gemma-4-31b-it:free",
    "google/gemma-4-26b-a4b-it:free",
    "nvidia/nemotron-3.5-super-vl:free",
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  ];
  let lastError = "";

  for (const model of models) {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey.trim()}`,
          "HTTP-Referer": "https://sahajayogatelangana.org",
          "X-Title": "Sahaja Yoga Telangana Seeker Scanner",
        },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          model: model,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: OCR_PROMPT },
                {
                  type: "image_url",
                  image_url: {
                    url: dataUri,
                  },
                },
              ],
            },
          ],
          temperature: 0.1,
          max_tokens: 2048,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        lastError = `OpenRouter (${model}) error ${response.status}: ${errText}`;
        console.warn(lastError);
        continue;
      }

      const result = await response.json();
      const text = result?.choices?.[0]?.message?.content;
      return parseSeekersFromAiResponse(text || "");
    } catch (e: any) {
      lastError = `OpenRouter (${model}) exception: ${e.message}`;
      console.warn(lastError);
    }
  }

  throw new Error(lastError || "All OpenRouter models failed.");
}

export async function POST(request: NextRequest) {
  try {
    // Only signed-in users may scan: each scan spends AI quota.
    const session = await getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ status: 401, message: "Please sign in to scan seekers." }, { status: 401 });
    }

    const { image, fileType } = await request.json();
    if (!image || typeof image !== "string") {
      return NextResponse.json({ status: 400, message: "No image data provided" }, { status: 400 });
    }
    if (image.length > MAX_IMAGE_CHARS) {
      return NextResponse.json(
        { status: 413, message: "This file is too large to scan. Please use a smaller photo or a PDF under 3 MB." },
        { status: 413 }
      );
    }

    // Extract raw base64 data and mime type (Android ImagePicker wraps base64 with newlines)
    let mimeType = "image/jpeg";
    let base64Data = image.replace(/\s+/g, "");
    let dataUri = image;
    let isPdf = fileType === "pdf";

    if (image.startsWith("data:")) {
      const commaIdx = image.indexOf(",");
      const header = commaIdx !== -1 ? image.slice(0, commaIdx) : "";
      const rawPayload = commaIdx !== -1 ? image.slice(commaIdx + 1) : "";
      const mimeMatch = header.match(/^data:([^;]+)/);
      if (mimeMatch && rawPayload) {
        mimeType = mimeMatch[1].trim() || "image/jpeg";
        base64Data = rawPayload.replace(/\s+/g, "");
        dataUri = `data:${mimeType};base64,${base64Data}`;
        if (mimeType === "application/pdf") isPdf = true;
      }
    } else {
      dataUri = `data:${mimeType};base64,${base64Data}`;
    }

    // Provider Keys from Environment
    const openrouterKey = process.env.OPENROUTER_API_KEY || "";
    const geminiKey = process.env.GEMINI_API_KEY || "";
    const groqKey = process.env.GROQ_API_KEY || "";

    let rawSeekers: any[] = [];
    let providerUsed = "";
    let providerSucceeded = false;
    const errors: string[] = [];

    // 1. Gemini first: with billing on it is the most reliable reader (handwriting, Telugu) and reads PDFs.
    if (geminiKey) {
      try {
        console.log(`Attempting OCR with Google Gemini API... (isPdf=${isPdf}, mimeType=${mimeType})`);
        const res = await tryGemini(geminiKey, base64Data, mimeType, isPdf);
        if (res.success) {
          rawSeekers = res.seekers;
          providerUsed = "Google Gemini";
          providerSucceeded = true;
        }
      } catch (err: any) {
        errors.push(`Gemini: ${err.message}`);
      }
    }

    // 2. Free OpenRouter vision models as a backup when Gemini is missing, failed, or found nobody.
    //    They can't read PDFs.
    if ((!providerSucceeded || rawSeekers.length === 0) && openrouterKey && !isPdf) {
      try {
        console.log("Attempting OCR with OpenRouter Vision router...");
        const res = await tryOpenRouter(openrouterKey, dataUri);
        if (res.success && (res.seekers.length > 0 || !providerSucceeded)) {
          rawSeekers = res.seekers;
          providerUsed = "OpenRouter Vision";
          providerSucceeded = true;
        }
      } catch (err: any) {
        errors.push(`OpenRouter: ${err.message}`);
      }
    }

    // 3. Groq Vision fallback for images if still empty or failed
    if ((!providerSucceeded || rawSeekers.length === 0) && groqKey && !isPdf) {
      try {
        console.log("Attempting OCR with Groq Vision...");
        const res = await tryGroq(groqKey, dataUri);
        if (res.success && (res.seekers.length > 0 || !providerSucceeded)) {
          rawSeekers = res.seekers;
          providerUsed = "Groq Vision";
          providerSucceeded = true;
        }
      } catch (err: any) {
        errors.push(`Groq: ${err.message}`);
      }
    }

    // If all configured providers failed
    if (!providerSucceeded) {
      console.error("All OCR providers failed:", errors);
      const combinedError = errors.join(" | ") || "No OCR provider keys configured.";
      return NextResponse.json(
        {
          status: 500,
          message: `Scan failed. ${combinedError}. Please verify your OPENROUTER_API_KEY or GEMINI_API_KEY in Vercel project environment variables.`,
          errors: errors,
        },
        { status: 500 }
      );
    }

    // Clean, format, and assign unique IDs to each seeker
    const formattedSeekers = rawSeekers
      .filter((s: any) => s && typeof s === "object" && (String(s.name || "").trim() || String(s.phone || "").trim()))
      .map((s: any, index: number) => {
      let cleanPhone = String(s.phone || "").replace(/\D/g, "");
      if (cleanPhone.length === 12 && cleanPhone.startsWith("91")) {
        cleanPhone = cleanPhone.substring(2);
      } else if (cleanPhone.length === 11 && cleanPhone.startsWith("0")) {
        cleanPhone = cleanPhone.substring(1);
      }

      return {
        id: `ocr-${Date.now()}-${index}`,
        name: String(s.name || "").trim(),
        phone: cleanPhone,
        city: String(s.city || "").trim(),
        email: String(s.email || "").trim(),
        preferredLanguage: String(s.preferredLanguage || "").trim() || "English",
        notes: String(s.notes || "").trim() || `Scanned via ${providerUsed}`,
      };
      });

    return NextResponse.json(
      {
        status: 200,
        provider: providerUsed,
        data: formattedSeekers,
        message:
          formattedSeekers.length > 0
            ? `Extracted ${formattedSeekers.length} seekers via ${providerUsed}.`
            : "No seeker records detected in the image. Please scan a page with seeker names and contact numbers.",
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("OCR server route error:", error);
    return NextResponse.json(
      {
        status: 500,
        message: error.message || "An unexpected server error occurred during scan.",
      },
      { status: 500 }
    );
  }
}
