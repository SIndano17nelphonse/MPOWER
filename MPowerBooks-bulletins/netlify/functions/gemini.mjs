// Keeps the Gemini key on the server. The access code stops strangers from using it.
export default async (req) => {
  const reply = (status, message) => Response.json({ error: { message } }, { status });
  if (req.method !== 'POST') return reply(405, 'Méthode non autorisée');
  const { GEMINI_API_KEY, APP_ACCESS_CODE, GEMINI_MODEL = 'gemini-3.8-flash' } = process.env;
  if (!GEMINI_API_KEY || !APP_ACCESS_CODE) return reply(500, 'Variables Netlify manquantes');
  if (req.headers.get('x-app-code') !== APP_ACCESS_CODE) return reply(401, 'Code d’accès incorrect');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
    body: await req.text(),
  });
  return new Response(res.body, { status: res.status, headers: { 'Content-Type': 'application/json' } });
};
