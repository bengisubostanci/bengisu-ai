// livekit-token — Supabase Edge Function
// Bu dosya sadece referans içindir; repo'dan otomatik deploy edilmez.
// Supabase Dashboard → Edge Functions → "livekit-token" adında yeni fonksiyon
// oluşturup bu kodu yapıştır. `bright-function` (Stripe) ile aynı desen:
// hassas anahtarlar (LIVEKIT_API_KEY/SECRET) sadece burada, Edge Function
// secrets olarak saklanır — istemci koduna hiç girmez.
//
// Kurulum:
// 1. Supabase Dashboard → Edge Functions → Secrets:
//    LIVEKIT_API_KEY = <LiveKit Cloud API Key>
//    LIVEKIT_API_SECRET = <LiveKit Cloud API Secret>
// 2. Bu kodu "livekit-token" adında yeni bir Edge Function olarak oluştur.

import { AccessToken } from "npm:livekit-server-sdk@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { roomName, participantName, participantIdentity } = await req.json();
    if (!roomName || !participantName) {
      return new Response(JSON.stringify({ error: "roomName ve participantName gerekli" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = Deno.env.get("LIVEKIT_API_KEY");
    const apiSecret = Deno.env.get("LIVEKIT_API_SECRET");

    const at = new AccessToken(apiKey, apiSecret, {
      identity: participantIdentity || `${participantName}-${Date.now()}`,
      name: participantName,
    });
    at.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true });

    const token = await at.toJwt();

    return new Response(JSON.stringify({ token }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
