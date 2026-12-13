// RE:FORM AI endpoint (Vercel serverless function).
// Forwards a prompt (and optionally one photo) to Google Gemini and returns its JSON answer.
// The Gemini key stays on the server: set GEMINI_API_KEY in Vercel > Project > Settings > Environment Variables.
const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest'; // fast, free-tier model
const MAX_PROMPT = 12000;                 // characters
const MAX_IMAGE = 4 * 1024 * 1024;        // bytes, after base64 decoding
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const key = process.env.GEMINI_API_KEY;
  if (req.method === 'GET') return res.status(200).json({ ok: true, enabled: !!key, images: true });
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  if (!key) return res.status(503).json({ ok: false, error: 'not_configured' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  const prompt = body && typeof body.prompt === 'string' ? body.prompt : '';
  if (!prompt || prompt.length > MAX_PROMPT) return res.status(400).json({ ok: false, error: 'bad_prompt' });

  const parts = [{ text: prompt }];
  if (body.image) {
    const { data, mime } = body.image;
    if (typeof data !== 'string' || !IMAGE_TYPES.includes(mime)) return res.status(400).json({ ok: false, error: 'image_rejected' });
    if (Math.floor(data.length * 3 / 4) > MAX_IMAGE) return res.status(400).json({ ok: false, error: 'image_rejected' });
    parts.push({ inline_data: { mime_type: mime, data } });
  }

  try {
    const call = cfg => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseMimeType: "application/json", temperature: 0.3, maxOutputTokens: 1024, ...cfg } })
    });
    // Answer straight away (no long thinking step); older models that reject the setting get a plain call.
    let r = await call({ thinkingConfig: { thinkingBudget: 0 } });
    if (r.status === 400) r = await call({});
    if (r.status === 429) return res.status(429).json({ ok: false, error: 'rate_limited' });
    if (!r.ok) return res.status(502).json({ ok: false, error: 'upstream_error' });
    const j = await r.json();
    const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
    let value;
    try { value = JSON.parse(text); }
    catch (e) { const m = text.match(/[\[{][\s\S]*[\]}]/); try { value = m ? JSON.parse(m[0]) : null; } catch (e2) { value = null; } }
    if (value == null) return res.status(502).json({ ok: false, error: 'invalid_json' });
    return res.status(200).json({ ok: true, value });
  } catch (e) {
    return res.status(502).json({ ok: false, error: 'upstream_error' });
  }
}
