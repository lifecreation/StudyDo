// Supabase Edge Function: parse-syllabus
// Keeps GEMINI_API_KEY strictly on the server.
// Supports both text-based and scanned syllabus PDFs via Gemini multimodal PDF input.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ParsedTopic {
  title: string;
  subtopics: string[];
}

interface ParsedUnit {
  title: string;
  topics: ParsedTopic[];
}

interface ParsedSyllabus {
  subject: string;
  units: ParsedUnit[];
}

const SYSTEM_PROMPT = `You are a strict syllabus extractor.
Extract the subject title, units, topics, and subtopics from the provided syllabus PDF.
STRICT RULE: Sirf wahi topics jo PDF mein likhe hain, apni taraf se kuch add nahi. Do NOT invent or hallucinate any unit, topic, or subtopic not explicitly present in the PDF.
Return ONLY valid JSON matching this exact shape:
{
  "subject": "Subject Title",
  "units": [
    {
      "title": "Unit 1: ...",
      "topics": [
        {
          "title": "Topic Name",
          "subtopics": ["Subtopic 1", "Subtopic 2"]
        }
      ]
    }
  ]
}`;

function validateSyllabusShape(data: unknown): ParsedSyllabus {
  if (!data || typeof data !== 'object') {
    throw new Error('AI output is not an object');
  }
  const obj = data as Record<string, unknown>;
  if (typeof obj.subject !== 'string' || !obj.subject.trim()) {
    throw new Error('Missing or invalid subject title');
  }
  if (!Array.isArray(obj.units) || obj.units.length === 0) {
    throw new Error('Units array is empty or missing');
  }

  const units: ParsedUnit[] = obj.units.map((u, ui) => {
    if (!u || typeof u !== 'object') throw new Error(`Invalid unit at index ${ui}`);
    const uObj = u as Record<string, unknown>;
    const unitTitle = typeof uObj.title === 'string' && uObj.title.trim() ? uObj.title.trim() : `Unit ${ui + 1}`;
    const rawTopics = Array.isArray(uObj.topics) ? uObj.topics : [];
    const topics: ParsedTopic[] = rawTopics
      .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
      .map((t) => ({
        title: typeof t.title === 'string' && t.title.trim() ? t.title.trim() : 'Untitled Topic',
        subtopics: Array.isArray(t.subtopics)
          ? t.subtopics.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).map((s) => s.trim())
          : [],
      }));

    return { title: unitTitle, topics };
  });

  return {
    subject: obj.subject.trim(),
    units,
  };
}

async function callGemini(
  apiKey: string,
  model: string,
  pdfBase64: string,
): Promise<ParsedSyllabus> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: SYSTEM_PROMPT },
            {
              inline_data: {
                mime_type: 'application/pdf',
                data: pdfBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini ${model} failed (${response.status}): ${errText}`);
  }

  const payload = await response.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error(`Gemini ${model} returned empty content`);
  }

  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  return validateSyllabusShape(parsed);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'GEMINI_API_KEY is not configured on server' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const primaryModel = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash-lite';
    const fallbackModel = Deno.env.get('GEMINI_FALLBACK_MODEL') || 'gemini-2.5-flash';

    const { pdfBase64 } = await req.json();
    if (!pdfBase64 || typeof pdfBase64 !== 'string') {
      return new Response(JSON.stringify({ error: 'pdfBase64 is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let result: ParsedSyllabus;
    try {
      result = await callGemini(apiKey, primaryModel, pdfBase64);
    } catch (primaryErr) {
      console.warn('Primary model failed, trying fallback:', primaryErr);
      result = await callGemini(apiKey, fallbackModel, pdfBase64);
    }

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Failed to parse syllabus' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  }
});
