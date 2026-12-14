const schema = {
  type: "object",
  additionalProperties: false,
  properties: {
    campaign_name: { type: "string" },
    objective: { type: "string" },
    target_audience: { type: "string" },
    strategic_thesis: { type: "string" },
    big_idea: { type: "string" },
    core_message: { type: "string" },
    channel_strategy: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        properties: {
          channel: { type: "string", enum: ["Instagram", "YouTube"] },
          role: { type: "string" },
          recommended_formats: { type: "array", items: { type: "string" } },
          cadence: { type: "string" },
          time_window_hypothesis: { type: "string" },
          rationale: { type: "string" }
        },
        required: ["channel", "role", "recommended_formats", "cadence", "time_window_hypothesis", "rationale"]
      }
    },
    content_ideas: {
      type: "array", minItems: 2, maxItems: 20,
      items: {
        type: "object", additionalProperties: false,
        properties: {
          channel: { type: "string", enum: ["Instagram", "YouTube"] },
          format: { type: "string" },
          working_title: { type: "string" },
          hook: { type: "string" },
          concept: { type: "string" },
          caption: { type: "string" },
          cta: { type: "string" },
          proof_needed: { type: "string" }
        },
        required: ["channel", "format", "working_title", "hook", "concept", "caption", "cta", "proof_needed"]
      }
    },
    cbbe_assessment: {
      type: "array", minItems: 4, maxItems: 4,
      items: {
        type: "object", additionalProperties: false,
        properties: {
          dimension: { type: "string", enum: ["Salience", "Performance and imagery", "Judgments and feelings", "Resonance"] },
          assessment: { type: "string", enum: ["Strong", "Partial", "Weak", "Not applicable", "Not assessed"] },
          explanation: { type: "string" }
        },
        required: ["dimension", "assessment", "explanation"]
      }
    },
    claim_and_risk_audit: {
      type: "array", minItems: 1, maxItems: 12,
      items: {
        type: "object", additionalProperties: false,
        properties: {
          issue_or_claim: { type: "string" },
          evidence_status: { type: "string", enum: ["VERIFIED", "UNVERIFIED", "CONTRADICTED", "PROJECT ASSUMPTION", "NOT APPLICABLE"] },
          risk_level: { type: "string", enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
          action: { type: "string" }
        },
        required: ["issue_or_claim", "evidence_status", "risk_level", "action"]
      }
    },
    assumptions_and_gaps: { type: "array", items: { type: "string" } },
    ai_recommendation: { type: "string", enum: ["APPROVE FOR HUMAN REVIEW", "REVISE", "REJECT"] },
    recommendation_rationale: { type: "string" }
  },
  required: ["campaign_name", "objective", "target_audience", "strategic_thesis", "big_idea", "core_message", "channel_strategy", "content_ideas", "cbbe_assessment", "claim_and_risk_audit", "assumptions_and_gaps", "ai_recommendation", "recommendation_rationale"]
};

const clean = (v, max = 5000) => typeof v === "string" ? v.trim().slice(0, max) : "";

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST for campaign generation." });

  const expectedCode = process.env.APP_ACCESS_CODE;
  if (expectedCode && req.headers["x-app-access-code"] !== expectedCode) {
    return res.status(401).json({ error: "Access code is missing or incorrect." });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ error: "AI backend is not configured yet. Add GEMINI_API_KEY to the deployment environment variables." });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const brief = clean(body.brief, 7000);
  const strategyNotes = clean(body.strategyNotes, 9000);
  const evidenceNotes = clean(body.evidenceNotes, 7000);
  const start = clean(body.start, 10);
  const end = clean(body.end, 10);
  const frequency = Number(body.frequency);
  const time = clean(body.time, 5);
  const channels = Array.isArray(body.channels) ? body.channels.filter(x => ["Instagram", "YouTube"].includes(x)) : [];
  const formats = body.formatPreferences && typeof body.formatPreferences === "object" ? body.formatPreferences : {};

  if (!brief) return res.status(400).json({ error: "A campaign brief is required." });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || end < start) {
    return res.status(400).json({ error: "Provide a valid campaign start and end date." });
  }
  const days = Math.floor((Date.parse(end + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / 86400000) + 1;
  if (days < 1 || days > 181) return res.status(400).json({ error: "Campaigns must be between 1 and 181 days." });
  if (!Number.isInteger(frequency) || frequency < 1 || frequency > 7) return res.status(400).json({ error: "Posting frequency must be between 1 and 7 per channel per week." });
  if (!channels.length) return res.status(400).json({ error: "Select Instagram, YouTube, or both." });

  const countPerChannel = Math.max(1, Math.ceil(days * frequency / 7));
  const ideaCountPerChannel = Math.min(8, countPerChannel);
  const channelText = channels.map(channel => `${channel}: ${clean(formats[channel], 30) || "Let the AI recommend"}`).join("\n");
  const instructions = `You are the AI campaign planning and brand-governance assistant for an MBA Strategic Brand Management project about Xiaomi. You are not Xiaomi and cannot grant official brand, legal, faculty, or human approval.

Use the team's supplied project strategy as the source of truth. If it is absent or incomplete, explicitly mark strategic conclusions as provisional and list the missing evidence. Never invent the team's positioning, turnaround strategy, target audience, brand personality, research findings, campaign results, product specifications, prices, awards, endorsements, or sources. Treat supplied evidence notes as user-provided material, not independently verified facts. Separate verified evidence, project assumptions, interpretation, and creative proposals.

Develop a coherent campaign proposal. Generate ${ideaCountPerChannel} useful content ideas for EACH requested channel (approximately ${ideaCountPerChannel * channels.length} total). Use the user's format preferences where possible; when preference is "mixed", select suitable formats. Each content idea must be executable and include a hook, concept, draft caption/description, CTA, and exactly what evidence or substantiation is needed. Do not invent product facts. Use cautious wording for claims not supported by supplied evidence.

For the schedule advice, the user selected ${frequency} planned posts per channel per week, with preferred planning time ${time || "18:00"} local time and date range ${start} through ${end}. You may recommend a different cadence or broad time-window hypothesis only with a clear rationale; do not claim an optimal time without audience analytics. The application itself will space proposed dates using the user's selected cadence. Requested channels and format preferences:
${channelText}

Assess all four Keller CBBE dimensions: Salience; Performance and imagery; Judgments and feelings; Resonance. Use Strong/Partial/Weak/Not applicable/Not assessed and explain the reasoning. Do not pretend consumer response or brand equity has been measured. Audit factual claims and risks, including positioning fit, audience relevance, differentiation, platform fit, cultural/reputational issues, privacy, and execution feasibility.

AI recommendation must be exactly one of APPROVE FOR HUMAN REVIEW, REVISE, or REJECT. APPROVE FOR HUMAN REVIEW is not final approval. Human decision always remains pending. Be rigorous, commercially minded, specific, and concise. Return only data matching the requested JSON schema.`;

  const input = `CAMPAIGN BRIEF\n${brief}\n\nPROJECT STRATEGY NOTES\n${strategyNotes || "NOT PROVIDED"}\n\nPRODUCT FACTS / EVIDENCE / RESTRICTIONS\n${evidenceNotes || "NOT PROVIDED"}\n\nPLANNING SETTINGS\nStart: ${start}\nEnd: ${end}\nFrequency: ${frequency} per channel per week\nPreferred time: ${time || "18:00"}\nChannels: ${channels.join(", ")}\nFormat preferences:\n${channelText}`;

  try {
    // Gemini 3.5 Flash-Lite is called through Google's Interactions API.
    // Keep the API key server-side in Vercel environment variables.
    // This model does not support background interactions, so request synchronously.
    const toGeminiSchema = (node) => {
      if (Array.isArray(node)) return node.map(toGeminiSchema);
      if (!node || typeof node !== "object") return node;
      const out = {};
      for (const [key, value] of Object.entries(node)) {
        if (["additionalProperties", "minItems", "maxItems"].includes(key)) continue;
        out[key] = toGeminiSchema(value);
      }
      return out;
    };
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const apiResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "x-goog-api-key": process.env.GEMINI_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        input,
        system_instruction: instructions,
        store: false,
        background: false,
        generation_config: {
          thinking_level: "medium",
          max_output_tokens: 12000
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: toGeminiSchema(schema)
        }
      })
    });
    const result = await apiResponse.json();
    if (!apiResponse.ok) {
      console.error("Gemini Interactions API error", apiResponse.status, result);
      const providerMessage = result?.error?.message || result?.message;
      return res.status(502).json({ error: providerMessage || "Gemini returned an error. Check the API key, model access, rate limits and Vercel logs." });
    }

    // Interactions API returns generated text in model_output steps.
    const outputText = (result.steps || [])
      .filter(step => step.type === "model_output")
      .flatMap(step => step.content || [])
      .filter(part => part.type === "text" || typeof part.text === "string")
      .map(part => part.text || "")
      .join("")
      .trim() || (typeof result.output_text === "string" ? result.output_text.trim() : "");

    if (!outputText) {
      console.error("Gemini Interactions API returned no text", result.status, result.steps);
      return res.status(502).json({ error: `Gemini returned no campaign text (status: ${result.status || "unknown"}). Please retry; if it persists, check Vercel function logs.` });
    }

    let plan;
    try {
      plan = JSON.parse(outputText);
    } catch (parseError) {
      console.error("Gemini returned invalid JSON", parseError, outputText.slice(0, 1200));
      return res.status(502).json({ error: "Gemini responded, but its campaign output could not be parsed. Please retry." });
    }
    plan.planning_metadata = {
      start, end, frequency_per_channel_per_week: frequency,
      preferred_time: time || "18:00", channels,
      planned_posts_per_channel: countPerChannel,
      schedule_method: "Dates are spaced evenly by the planner using the selected frequency; AI time-window advice is a hypothesis, not a measured optimum."
    };
    return res.status(200).json(plan);
  } catch (error) {
    console.error("Campaign generation failure", error);
    return res.status(500).json({ error: "Could not generate the campaign. Please retry, or check the deployment logs." });
  }
};
