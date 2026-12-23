const site = "https://hill-and-still-listen.hummingazure.chatgpt.site";
const fields = ["goalFit", "requestId", "satisfaction"];
const validScore = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 5;

Deno.serve(async (req) => {
  if (req.headers.get("origin") !== site) return new Response(null, { status: 403 });
  const cors = {
    "Access-Control-Allow-Origin": site,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Vary": "Origin",
    "Cache-Control": "no-store",
  };
  const reply = (status: number) => Response.json({ saved: status === 200 }, { status, headers: cors });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return reply(405);
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers.get("content-type") ?? "")) return reply(415);
  const reader = req.body?.getReader();
  if (!reader) return reply(400);
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 512) {
        await reader.cancel();
        return reply(413);
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    const body = JSON.parse(new TextDecoder().decode(bytes));
    if (!body || Object.keys(body).sort().join() !== fields.join() ||
        !validScore(body.goalFit) || !validScore(body.satisfaction) ||
        typeof body.requestId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.requestId)) {
      return reply(400);
    }
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return reply(503);
    const saved = await fetch(url + "/rest/v1/rpc/hs_product_feedback_submit", {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ p_request: body.requestId, p_goal_fit: body.goalFit, p_satisfaction: body.satisfaction }),
      signal: AbortSignal.timeout(6000),
    });
    if (!saved.ok) return reply(503);
    const result = await saved.json();
    return reply(result === "saved" ? 200 : result === "limit" ? 429 : 409);
  } catch (error) {
    return reply(error instanceof SyntaxError ? 400 : 503);
  }
});
