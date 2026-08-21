// send-contact-notification — Supabase Edge Function
// Bu dosya sadece referans içindir; repo'dan otomatik deploy edilmez.
// Supabase Dashboard → Edge Functions → "send-contact-notification" adında
// yeni fonksiyon oluşturup bu kodu yapıştır.
//
// Kurulum:
// 1. Supabase Dashboard → Edge Functions → Secrets:
//    RESEND_API_KEY = <Resend API Key> (SMTP kurulumunda kullandığın aynı key)
//    ADMIN_NOTIFICATION_EMAIL = <bildirimlerin gideceği e-posta, örn. bengisu@cloudsolutions.se>
// 2. Bu kodu "send-contact-notification" adında yeni bir Edge Function olarak oluştur.
//
// Not: contact_messages tablosuna kayıt istemci tarafında (App.jsx) doğrudan
// yapılır — bu fonksiyon SADECE bildirim e-postası göndermek içindir. E-posta
// gönderimi başarısız olsa da mesaj veritabanında zaten kayıtlı olur.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { name, email, message } = await req.json();
    if (!name || !email || !message) {
      return new Response(JSON.stringify({ error: "name, email ve message gerekli" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    const ADMIN_EMAIL = Deno.env.get("ADMIN_NOTIFICATION_EMAIL");

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Bengisu-AI İletişim Formu <noreply@bengisuai.com>",
        to: [ADMIN_EMAIL],
        reply_to: email,
        subject: `Yeni İletişim Formu Mesajı — ${name}`,
        html: `<p><strong>Ad Soyad:</strong> ${name}</p><p><strong>E-posta:</strong> ${email}</p><p><strong>Mesaj:</strong></p><p>${message.replace(/\n/g, "<br/>")}</p>`,
      }),
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text();
      return new Response(JSON.stringify({ error: `Resend hatası: ${errText}` }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
