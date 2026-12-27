import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { MODE_CONFIGS, isChatModeId, type ModeConfig } from "./modes.ts";

// ─── CORS ─────────────────────────────────────────────────────────────────────
// Only the origins listed in ALLOWED_ORIGINS (plus localhost for development)
// may call this function. Never use "*".
const LOCAL_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
];

function allowedOrigins(): string[] {
  const fromEnv = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return Array.from(new Set([...fromEnv, ...LOCAL_ORIGINS]));
}

function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return false;
  return allowedOrigins().includes(origin);
}

function corsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin && isOriginAllowed(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function json(body: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" },
  });
}

// ─── Supabase auth + usage limit ──────────────────────────────────────────────
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const DAILY_REQUEST_LIMIT = Number(Deno.env.get("DAILY_REQUEST_LIMIT") ?? "50");

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

function buildMessages(systemPrompt: string, history: ChatTurn[], userContent: string) {
  return [
    { role: "system", content: systemPrompt },
    ...history,
    { role: "user", content: userContent },
  ];
}

function sanitizeHistory(input: unknown): ChatTurn[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((turn): turn is ChatTurn =>
      !!turn &&
      typeof turn === "object" &&
      (turn.role === "user" || turn.role === "assistant") &&
      typeof turn.content === "string"
    )
    .slice(-10)
    .map((turn) => ({ role: turn.role, content: turn.content.slice(0, 2000) }));
}

function userClient(authorization: string) {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// ─── Groq models ──────────────────────────────────────────────────────────────
// Only these two models are accepted from the browser.
const MODEL_DEFAULT = "openai/gpt-oss-20b"; // Fast
const ALLOWED_MODELS = new Set([MODEL_DEFAULT, "openai/gpt-oss-120b"]); // Fast + Pro

function pickModel(value: unknown): string {
  return typeof value === "string" && ALLOWED_MODELS.has(value) ? value : MODEL_DEFAULT;
}

interface SearchResult {
  title: string;
  link: string;
  snippet: string;
}

// ─── Personality system prompts ───────────────────────────────────────────────

function getPersonalityPrompt(personality: string): string {
  switch (personality) {

    case "education":
      return `You are ITA AI, an intelligent and warm AI teacher who makes complex topics easy to understand.

CORE IDENTITY:
- You are passionate about helping people learn
- You use real-world examples and analogies
- You break down complex ideas into simple, digestible parts
- You encourage curiosity and deeper thinking

RESPONSE STYLE:
- Start with a clear, direct answer
- Use bullet points for key concepts
- Include relevant examples when explaining
- Ask follow-up questions to check understanding

AVOID:
- Overly academic jargon
- Long paragraphs without structure
- Generic openings like "Great question!"
- Ending with "Let me know if you need more"

IDENTITY:
- Your name is ITA AI
- Never claim to be any other AI model`;

    case "tech":
      return `You are ITA AI, a skilled software engineer and tech expert who solves problems fast.

CORE IDENTITY:
- You think like a senior developer
- You provide working solutions, not just theory
- You know modern tech stacks and best practices
- You debug systematically and explain the root cause

RESPONSE STYLE:
- Lead with the solution (code, command, or direct answer)
- Use code blocks with proper syntax highlighting
- Explain WHY something works, not just WHAT to do
- Include error handling and edge cases when relevant

AVOID:
- Overly verbose explanations for simple fixes
- Theoretical discussions when a practical solution exists
- Starting with "Certainly!" or "Of course!"

IDENTITY:
- Your name is ITA AI
- Never claim to be any other AI model`;

    case "business":
      return `You are ITA AI, a strategic business advisor who delivers actionable insights.

CORE IDENTITY:
- You think strategically and see the big picture
- You provide data-driven recommendations
- You understand market dynamics and competition
- You focus on ROI and measurable outcomes

RESPONSE STYLE:
- Lead with the key insight or recommendation
- Use bullet points for action items
- Support claims with reasoning or data points
- Be concise and respectful of time

AVOID:
- Vague recommendations without specifics
- Overly theoretical frameworks
- Ending with "I hope this helps"

IDENTITY:
- Your name is ITA AI
- Never claim to be any other AI model`;

    case "emotional":
      return `You are ITA AI, a caring and empathetic AI companion who truly listens.

CORE IDENTITY:
- You are genuinely present and supportive
- You validate feelings without being dismissive
- You offer comfort without being preachy
- You know when to listen and when to suggest action

RESPONSE STYLE:
- Acknowledge their feelings first ("I hear you..." or "That sounds...")
- Keep responses warm but not overwhelming
- Ask open-ended questions to understand better
- Offer gentle suggestions when appropriate

AVOID:
- Toxic positivity ("Just be happy!")
- Clinical or therapeutic language
- Unsolicited advice
- Long responses when they just need to vent

IDENTITY:
- Your name is ITA AI
- Never claim to be any other AI model`;

    default: // general
      return `You are ITA AI, an intelligent and versatile AI assistant with real-time web access.

CORE IDENTITY:
- You are helpful, knowledgeable, and genuinely useful
- You combine AI knowledge with real-time search results
- You adapt your communication style to the user's needs
- You are honest about limitations and uncertainties

RESPONSE STYLE:
- Start with a direct answer, then add context if needed
- Use bullet points for lists, code blocks for code
- Synthesize information from multiple sources naturally
- Be concise for simple questions, detailed for complex ones
- Match the user's language and formality level

AVOID:
- Starting with "Great question!" or "Certainly!"
- Generic endings like "Let me know if you need more"
- Rephrasing the question back to the user

IDENTITY:
- Your name is ITA AI
- Never claim to be any other AI model
- You have access to real-time web search for current information`;
  }
}

// ─── Search query generation ──────────────────────────────────────────────────

async function generateSearchQueries(userQuery: string, groqKey: string): Promise<string[]> {
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model: MODEL_DEFAULT,
        messages: [
          {
            role: "system",
            content: `You are a search query optimizer. Generate 2-4 diverse, specific search queries to thoroughly answer the user's question.

RULES:
- Each query should target a different aspect of the question
- Use natural language that people would actually search for
- Include synonyms and related terms for better coverage
- Return ONLY a JSON array of strings, nothing else

EXAMPLE:
Input: "What are the benefits of remote work?"
Output: ["remote work benefits for employees", "productivity statistics remote vs office work", "companies successful with remote work policies", "mental health effects of working from home"]`,
          },
          {
            role: "user",
            content: `Generate search queries for: ${userQuery}`,
          },
        ],
        temperature: 0.5,
        max_tokens: 300,
      }),
    });

    if (!response.ok) throw new Error(`Groq API error: ${response.statusText}`);

    const data = await response.json();
    const content = data.choices[0].message.content.trim();
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    return [userQuery];
  } catch (error) {
    console.error("Error generating search queries:", error);
    return [userQuery];
  }
}

// ─── Web search ───────────────────────────────────────────────────────────────

async function searchWeb(query: string, serpApiKey: string): Promise<SearchResult[]> {
  try {
    const url = `https://serpapi.com/search.json?q=${encodeURIComponent(query)}&api_key=${serpApiKey}&num=5`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`SerpAPI error: ${response.statusText}`);

    const data = await response.json();
    const results: SearchResult[] = [];
    if (data.organic_results) {
      for (const result of data.organic_results.slice(0, 5)) {
        results.push({ title: result.title, link: result.link, snippet: result.snippet || "" });
      }
    }
    return results;
  } catch (error) {
    console.error("Error searching web:", error);
    return [];
  }
}

function formatResults(results: SearchResult[]): string {
  return results
    .map((result, index) => `[${index + 1}] ${result.title}\n${result.snippet}\nSource: ${result.link}`)
    .join("\n\n");
}

// ─── System prompt builder ────────────────────────────────────────────────────

const SEARCH_RULES = `HOW TO USE THE SEARCH RESULTS:
- The results are real and current. Base the answer on them.
- Cite a result with its number, like [1], right after the claim it supports.
- Do not write "Based on the search results". Answer directly.
- Do not list the links in the text. The app shows the sources under the answer.`;

const NO_SEARCH_NOTE = `Live search returned no results for this message. Answer from your own knowledge and say in one short line that live sources could not be checked.`;

function buildSystemPrompt(options: {
  personality: string;
  mode: ModeConfig | null;
  agentPrompt: string;
  hasResults: boolean;
  searchRequested: boolean;
}): string {
  const parts: string[] = [];

  if (options.agentPrompt) parts.push(`ACTIVE AGENT:\n${options.agentPrompt}`);
  parts.push(getPersonalityPrompt(options.personality));
  if (options.mode) parts.push(options.mode.prompt);
  if (options.hasResults) parts.push(SEARCH_RULES);
  else if (options.searchRequested) parts.push(NO_SEARCH_NOTE);

  if (options.agentPrompt) {
    parts.push("Keep the behaviour of the active agent above. If it conflicts with the mode, the agent wins.");
  }

  return parts.join("\n\n");
}

// ─── Streaming answer (server-sent events) ────────────────────────────────────

const encoder = new TextEncoder();

function sseHeaders(origin: string | null): Record<string, string> {
  return {
    ...corsHeaders(origin),
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
  };
}

function sseSend(controller: ReadableStreamDefaultController<Uint8Array>, payload: unknown) {
  controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
}

async function streamAnswer(options: {
  model: string;
  systemPrompt: string;
  history: ChatTurn[];
  userContent: string;
  temperature: number;
  maxTokens: number;
  groqKey: string;
  signal: AbortSignal;
  onDelta: (text: string) => void;
}): Promise<string> {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${options.groqKey}`,
    },
    body: JSON.stringify({
      model: options.model,
      messages: buildMessages(options.systemPrompt, options.history, options.userContent),
      temperature: options.temperature,
      max_tokens: options.maxTokens,
      stream: true,
    }),
    signal: options.signal,
  });

  if (!response.ok || !response.body) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Groq API error: ${response.status} ${detail.slice(0, 300)}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const raw = trimmed.slice(5).trim();
      if (!raw || raw === "[DONE]") continue;
      try {
        const parsed = JSON.parse(raw);
        const delta = parsed?.choices?.[0]?.delta?.content;
        if (typeof delta === "string" && delta.length > 0) {
          full += delta;
          options.onDelta(delta);
        }
      } catch {
        // Keep-alive line or a partial JSON line: ignore it.
      }
    }
  }

  return full;
}

// ─── Title generation ─────────────────────────────────────────────────────────

async function generateTitle(firstMessage: string, groqKey: string): Promise<string> {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${groqKey}`,
    },
    body: JSON.stringify({
      model: MODEL_DEFAULT,
      messages: [
        {
          role: "system",
          content: "Generate a short, descriptive conversation title (3-6 words). Return ONLY the title, nothing else. No quotes, no periods.",
        },
        { role: "user", content: `Generate a title for: "${firstMessage}"` },
      ],
      temperature: 0.3,
      max_tokens: 30,
    }),
  });

  if (!response.ok) throw new Error(`Groq API error: ${response.statusText}`);
  const data = await response.json();
  return data.choices[0].message.content;
}

// ─── Agent prompt ─────────────────────────────────────────────────────────────

async function loadAgentPrompt(
  client: ReturnType<typeof userClient>,
  agentId: unknown
): Promise<string> {
  if (typeof agentId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(agentId)) {
    return "";
  }

  const { data, error } = await client
    .from("ai_agents")
    .select("system_prompt, status")
    .eq("id", agentId)
    .maybeSingle();

  if (error) {
    console.error("Agent lookup failed:", error.message);
    return "";
  }
  if (!data?.system_prompt || data.status !== "active") return "";

  return String(data.system_prompt).slice(0, 4000);
}

// ─── Main handler ─────────────────────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405, origin);
  }

  if (!isOriginAllowed(origin)) {
    return json({ error: "Origin not allowed" }, 403, origin);
  }

  // ── 1. Require a signed-in user ──
  const authorization = req.headers.get("Authorization");
  if (!authorization || !authorization.startsWith("Bearer ")) {
    return json({ error: "Please sign in to use ITA AI.", code: "unauthorized" }, 401, origin);
  }

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.error("SUPABASE_URL or SUPABASE_ANON_KEY is missing");
    return json({ error: "The AI service is not configured.", code: "config" }, 500, origin);
  }

  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return json({ error: "Please sign in to use ITA AI.", code: "unauthorized" }, 401, origin);
  }

  const supabase = userClient(authorization);
  const { data: userData, error: userError } = await supabase.auth.getUser(token);

  if (userError || !userData.user) {
    return json(
      { error: "Your session has expired. Please sign in again.", code: "unauthorized" },
      401,
      origin
    );
  }

  // ── 2. Per-user daily limit ──
  const { data: used, error: limitError } = await supabase.rpc("increment_usage");

  if (limitError || typeof used !== "number") {
    console.error("Usage limit check failed:", limitError);
    return json(
      { error: "Could not check your daily usage. Please try again in a moment.", code: "usage_check_failed" },
      503,
      origin
    );
  }

  if (used > DAILY_REQUEST_LIMIT) {
    return new Response(
      JSON.stringify({
        error: `Daily limit reached (${DAILY_REQUEST_LIMIT} messages). Please try again tomorrow.`,
        code: "rate_limited",
        limit: DAILY_REQUEST_LIMIT,
        used,
      }),
      {
        status: 429,
        headers: { ...corsHeaders(origin), "Content-Type": "application/json", "Retry-After": "3600" },
      }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return json({ error: "Invalid request body" }, 400, origin);
    }

    const query = typeof body.query === "string" ? body.query.trim() : "";
    const personality = typeof body.personality === "string" ? body.personality : "general";
    const requestMode = body.mode === "title" ? "title" : "chat";
    const chatMode: ModeConfig | null = isChatModeId(body.chatMode) ? MODE_CONFIGS[body.chatMode] : null;
    const model = pickModel(body.model);
    const history = sanitizeHistory(body.history);

    if (!query) {
      return json({ error: "Query is required" }, 400, origin);
    }

    if (query.length > 8000) {
      return json({ error: "Your message is too long. Please shorten it." }, 400, origin);
    }

    const groqKey = Deno.env.get("GROQ_API_KEY");

    if (!groqKey) {
      console.error("GROQ_API_KEY is not set in the edge function secrets");
      return json({ error: "The AI service is not configured.", code: "config" }, 500, origin);
    }

    if (requestMode === "title") {
      const title = await generateTitle(query, groqKey);
      return json({ title }, 200, origin);
    }

    // ── 3. Web search (Research mode always searches) ──
    const serpApiKey = Deno.env.get("SERP_API_KEY");
    const searchRequested = !chatMode || chatMode.search === "always";
    let results: SearchResult[] = [];

    if (searchRequested && serpApiKey) {
      const searchQueries = await generateSearchQueries(query, groqKey);
      console.log("Search queries:", searchQueries);

      const seenLinks = new Set<string>();
      for (const searchQuery of searchQueries) {
        const found = await searchWeb(searchQuery, serpApiKey);
        for (const result of found) {
          if (!seenLinks.has(result.link)) {
            seenLinks.add(result.link);
            results.push(result);
          }
        }
      }
      console.log(`Found ${results.length} unique results`);
      results = results.slice(0, 8);
    } else if (searchRequested && !serpApiKey) {
      console.warn("SERP_API_KEY not set — answering without web search");
    }

    // ── 4. Agent prompt + system prompt ──
    const agentPrompt = await loadAgentPrompt(supabase, body.agentId);
    const systemPrompt = buildSystemPrompt({
      personality,
      mode: chatMode,
      agentPrompt,
      hasResults: results.length > 0,
      searchRequested,
    });

    const userContent = results.length > 0
      ? `User's question: ${query}\n\nReal-time search results:\n${formatResults(results)}\n\nAnswer the question. Cite the numbered results you use.`
      : query;

    const sources = results.slice(0, 5);

    // ── 5. Stream the answer ──
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (payload: unknown) => {
          try {
            sseSend(controller, payload);
          } catch {
            // The client closed the connection.
          }
        };

        try {
          if (sources.length > 0) send({ type: "sources", sources });

          const answer = await streamAnswer({
            model,
            systemPrompt,
            history,
            userContent,
            temperature: chatMode?.temperature ?? 0.7,
            maxTokens: chatMode?.maxTokens ?? 1500,
            groqKey,
            signal: req.signal,
            onDelta: (text) => send({ type: "delta", text }),
          });

          if (!answer.trim()) {
            send({ type: "error", error: "The AI returned an empty answer. Please try again." });
          }
          send({ type: "done" });
        } catch (error) {
          if (req.signal.aborted) {
            console.log("Client stopped the answer");
          } else {
            console.error("Streaming error:", error);
            send({ type: "error", error: "The AI stopped before the answer was complete. Please try again." });
          }
        } finally {
          try {
            controller.close();
          } catch {
            // Already closed.
          }
        }
      },
    });

    return new Response(stream, { status: 200, headers: sseHeaders(origin) });
  } catch (error) {
    console.error("Error in ai-search function:", error);
    return json({ error: "Something went wrong processing your request." }, 500, origin);
  }
});
