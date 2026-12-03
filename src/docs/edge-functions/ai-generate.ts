// ai-generate — Supabase Edge Function
// Bu dosya sadece referans içindir; repo'dan otomatik deploy edilmez.
// Supabase Dashboard → Edge Functions → "ai-generate" adında yeni fonksiyon
// oluşturup bu kodu yapıştır.
//
// Mantık: önce OpenRouter'ın ücretsiz modellerini sırayla dener. Hepsi
// başarısız olursa (kota dolmuş, model kaldırılmış, zaman aşımı vb.)
// sunucudaki yerel Ollama'ya (Qwen2.5 1.5B) düşer.
//
// Kurulum — Supabase Dashboard → Edge Functions → Secrets:
//   OLLAMA_PROXY_PASSWORD = <Ollama proxy şifresi (Railway'deki ollama-proxy servisindeki OLLAMA_PROXY_PASSWORD ile aynı)>
//   OLLAMA_PROXY_URL = <Ollama proxy'nin tam adresi, örn. https://<domain>/api/generate>
//     (tanımlı değilse eski Hetzner adresine düşer — Railway'e geçince ayarla)
//   OPENROUTER_API_KEY = <OpenRouter API anahtarın>
//
// Not: OpenRouter'ın ücretsiz model isimleri zaman zaman değişebilir/
// kaldırılabilir. Güncel listeyi https://openrouter.ai/models?max_price=0
// adresinden kontrol et, gerekirse OPENROUTER_FREE_MODELS dizisini güncelle.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const OLLAMA_PROXY_URL = Deno.env.get("OLLAMA_PROXY_URL") ?? "https://bengisuai.com/ollama-api/api/generate";
const OPENROUTER_FREE_MODELS = [
  "minimax/minimax-m2.7:free",
  "nvidia/nemotron-3-super-120b-a12b:free",
  "google/gemma-4-31b-it:free",
];

async function tryOllama(prompt) {
  const auth = btoa(`bengisuai-app:${Deno.env.get("OLLAMA_PROXY_PASSWORD")}`);
  const res = await fetch(OLLAMA_PROXY_URL, {
    method: "POST",
    headers: { "Authorization": `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "qwen2.5:1.5b", prompt, stream: false }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Ollama status ${res.status}`);
  const data = await res.json();
  if (!data.response) throw new Error("Ollama boş yanıt döndü");
  return data.response;
}

async function tryOpenRouter(prompt) {
  const apiKey = Deno.env.get("OPENROUTER_API_KEY");
  let lastError;
  for (const model of OPENROUTER_FREE_MODELS) {
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (!res.ok) { lastError = new Error(`${model}: HTTP ${res.status}`); continue; }
      const data = await res.json();
      const text = data.choices?.[0]?.message?.content;
      if (text) return { text, model };
      lastError = new Error(`${model}: boş yanıt`);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("OpenRouter'da uygun model bulunamadı");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { prompt } = await req.json();
    if (!prompt) {
      return new Response(JSON.stringify({ error: "prompt gerekli" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    try {
      const { text, model } = await tryOpenRouter(prompt);
      return new Response(JSON.stringify({ response: text, source: "openrouter", model }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (openRouterErr) {
      const response = await tryOllama(prompt);
      return new Response(JSON.stringify({ response, source: "ollama" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
