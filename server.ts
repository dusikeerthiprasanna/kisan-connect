import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json());

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Health check endpoint
app.get('/api/health', (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    geminiConfigured: Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY'),
  });
});

// Reverse geocode lat/lng -> village, district, state using OpenStreetMap Nominatim
app.get('/api/reverse-geocode', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&zoom=14&addressdetails=1`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'KisanConnectApp/1.0 (https://kisanconnect.local)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      throw new Error(`Nominatim responded with ${response.status}`);
    }

    const data: any = await response.json();
    const addr = data?.address || {};

    const village =
      addr.village ||
      addr.town ||
      addr.suburb ||
      addr.city_district ||
      addr.city ||
      addr.county ||
      'Current Location';

    const district =
      addr.state_district ||
      addr.county ||
      addr.city ||
      addr.state ||
      'Detected Area';

    const pincode = addr.postcode || undefined;

    return res.json({
      lat,
      lng,
      village,
      district: district.replace(/\s+District$/i, ''),
      pincode,
      displayName: data?.display_name || `${village}, ${district}`,
    });
  } catch (err: any) {
    console.warn('Reverse geocode error:', err?.message || err);
    return res.json({
      lat,
      lng,
      village: `GPS (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
      district: 'Current Location',
    });
  }
});

// Forward geocode village / pincode search
app.get('/api/geocode', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.status(400).json({ error: 'Search query q is required.' });
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      `${q}, India`
    )}&addressdetails=1&limit=5`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'KisanConnectApp/1.0 (https://kisanconnect.local)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      throw new Error(`Nominatim search responded with ${response.status}`);
    }

    const results: any[] = await response.json();
    const mapped = results.map((item) => {
      const addr = item.address || {};
      const village =
        addr.village ||
        addr.town ||
        addr.city ||
        addr.suburb ||
        item.name ||
        q;
      const district =
        addr.state_district || addr.county || addr.state || 'India';
      return {
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        village,
        district: district.replace(/\s+District$/i, ''),
        pincode: addr.postcode,
        displayName: item.display_name,
      };
    });

    return res.json({ results: mapped });
  } catch (err: any) {
    console.error('Geocode search error:', err?.message || err);
    return res.status(502).json({ error: 'Location search temporarily unavailable.' });
  }
});

// AI Assistant Endpoint: KISAN CONNECT AI
app.post('/api/chat', async (req, res) => {
  const {
    message,
    history = [],
    language = 'en',
    equipmentCatalog = [],
    userLocation = null,
    userRole = 'farmer',
  } = req.body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message is required' });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error:
        'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
    });
  }

  const catalogContext =
    Array.isArray(equipmentCatalog) && equipmentCatalog.length > 0
      ? equipmentCatalog
          .slice(0, 18)
          .map(
            (e: any) =>
              `- ID="${e.id}" | ${e.name} (${e.category}) | ₹${e.pricePerHour}/hr, ₹${e.pricePerDay}/day | Location: ${e.location?.village}, ${e.location?.district}${e.distanceKm !== undefined ? ` (${e.distanceKm} km away)` : ''} | Specs: ${e.specs?.hp ? `${e.specs.hp} HP` : e.specs?.capacity || 'Standard'} | Operator: ${e.operatorIncluded ? 'Included' : 'Self-drive'} | Fuel: ${e.fuelIncluded ? 'Included' : 'Extra'}`
          )
          .join('\n')
      : 'No equipment items provided.';

  const locationLine = userLocation
    ? `User current location: ${userLocation.village}, ${userLocation.district} (lat ${userLocation.lat}, lng ${userLocation.lng}).`
    : 'User location: Andhra Pradesh region.';

  const langName =
    language === 'te' ? 'Telugu (తెలుగు)' : language === 'hi' ? 'Hindi (हिंदी)' : 'English';

  const systemInstruction = `You are "KISAN CONNECT AI", an intelligent, warm, practical agricultural machinery advisor for the KISAN CONNECT farm equipment booking platform.
Current user role: ${userRole === 'owner' ? 'Equipment Owner' : 'Farmer'}.
${locationLine}
Target response language: ${langName}. Always respond in ${langName} unless the user explicitly writes in another language, in which case match their language clearly.

How to help the user:
1. Answer the user's specific question directly and conversationally based on the conversation history (do NOT repeat generic greetings if the conversation is already ongoing).
2. Recommend specific machinery from the live catalog below whenever relevant (considering crop type, soil/task, distance in km from user, horsepower/capacity, hourly/daily pricing, operator & fuel inclusion, or owner questions like pricing optimization).
3. If the user asks about booking steps, payment (20% Razorpay advance token), calendar availability, nearby GPS search, or agricultural best practices (puddling, sowing, spraying, harvesting), give clear, simple, step-by-step guidance suitable for farmers.
4. Keep responses concise (2-5 short sentences or clean bullet points).
5. In the JSON output field "suggestedIds", include 0 to 3 exact equipment IDs (like "eq-1", "eq-3") from the catalog that genuinely match the user's current query (or empty array [] if no machine card is needed).

Available Live Machinery Catalog:
${catalogContext}`;

  // Build multi-turn contents from conversation history + current user message
  const validHistory = Array.isArray(history)
    ? history
        .filter(
          (h: any) =>
            h &&
            typeof h.text === 'string' &&
            h.text.trim() !== '' &&
            (h.sender === 'user' || h.sender === 'assistant')
        )
        .slice(-10)
        .map((h: any) => ({
          role: h.sender === 'assistant' ? 'model' : 'user',
          parts: [{ text: h.text }],
        }))
    : [];

  const contents = [
    ...validHistory,
    {
      role: 'user',
      parts: [{ text: message }],
    },
  ];

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      reply: {
        type: Type.STRING,
        description: 'Conversational, helpful reply in the requested language.',
      },
      suggestedIds: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Up to 3 matching equipment IDs from the provided catalog.',
      },
    },
    required: ['reply', 'suggestedIds'],
  };

  // Use low-latency active Gemini models per @google/genai guidance
  const attempts: Array<{ model: string; useLowThinking: boolean; timeoutMs: number }> = [
    { model: 'gemini-3.1-flash-lite', useLowThinking: false, timeoutMs: 12000 },
    { model: 'gemini-4-hydrogen', useLowThinking: true, timeoutMs: 15000 },
  ];
  let lastError: any = null;
  const attemptErrors: Array<{ model: string; status: any; reason: string }> = [];

  for (const attempt of attempts) {
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model: attempt.model,
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema,
            ...(attempt.useLowThinking
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(Object.assign(new Error(`Timeout after ${attempt.timeoutMs}ms`), { status: 503 })),
            attempt.timeoutMs
          )
        ),
      ]);

      const rawText = (response.text || '').trim();
      let parsed: { reply?: string; suggestedIds?: string[] } = {};
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { reply: rawText, suggestedIds: [] };
      }

      return res.json({
        reply: parsed.reply || rawText,
        suggestedIds: Array.isArray(parsed.suggestedIds) ? parsed.suggestedIds.slice(0, 3) : [],
        modelUsed: attempt.model,
      });
    } catch (err: any) {
      lastError = err;
      const errMsg = String(err?.message || err);
      const status = err?.status || err?.code || 'unknown';
      attemptErrors.push({
        model: attempt.model,
        status,
        reason: errMsg.slice(0, 200),
      });

      const isTransientOrNotFound =
        status === 400 ||
        status === 404 ||
        status === 503 ||
        status === 429 ||
        errMsg.includes('400') ||
        errMsg.includes('404') ||
        errMsg.includes('503') ||
        errMsg.includes('429') ||
        errMsg.includes('Timeout') ||
        errMsg.includes('NOT_FOUND') ||
        errMsg.includes('UNAVAILABLE') ||
        errMsg.includes('RESOURCE_EXHAUSTED');

      if (!isTransientOrNotFound) {
        break;
      }
    }
  }

  console.error('All Gemini model attempts failed:', lastError?.message || lastError);
  return res.status(502).json({
    error: 'KISAN CONNECT AI is temporarily busy. Please try again in a moment.',
    attempts: attemptErrors,
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KISAN CONNECT server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
});
