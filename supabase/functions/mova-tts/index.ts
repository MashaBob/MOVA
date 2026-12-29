import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = ["https://heymova.com", "https://mashabob.github.io", "https://mova-language-mashabobylevam-5276s-projects.vercel.app"];

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin') || '';
const cors = {
  "Access-Control-Allow-Origin": allowedOrigins.includes(origin) ? origin : allowedOrigins[0],
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};


  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: {
        ...cors,
        "Content-Type": "application/json"
      }
    });

  try {
    if (req.method !== "POST") {
      return json({ error: "Method not allowed" }, 405);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const token = req.headers.get("Authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return json({ error: "Unauthorized" }, 401);
    }

    const { data: auth, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !auth.user) {
      return json({ error: "Unauthorized" }, 401);
    }

    const body = await req.json();
    const text = String(body.text ?? "").trim();
    const coralTest = auth.user.email === Deno.env.get("MOVA_OWNER_EMAIL") && /^(agua|pan|arroz|pollo|manzana|jugo|queso|carne|pescado|sopa|ensalada|plátano|naranja|tomate|papa|zanahoria|pepino|fresa|leche|té|café|tengo hambre|tengo sed|me gusta el pan|museo|hola|llave|calle)$/iu.test(text) && !/^ru(?:-|$)/i.test(String(body.lang ?? ""));
    const voice = coralTest ? "coral" : body.voice === "onyx" ? "onyx" : "nova";

    if (!text || text.length > 1500) {
      return json({ error: "Invalid text" }, 400);
    }

    const model = "gpt-4o-mini-tts";
    const hasCyrillic = /\p{Script=Cyrillic}/u.test(text);
    const hasLatin = /\p{Script=Latin}/u.test(text);
    const locale = String(body.lang ?? "").toLowerCase();
    const spanishSpain = locale === "es-es";
    const spanishMexico = locale === "es-mx" || (!locale && !hasCyrillic && hasLatin);
    const spanish = !hasCyrillic && hasLatin && (spanishSpain || spanishMexico);
    const mixed = hasCyrillic && hasLatin;
    const instructions =
      mixed ? (spanishSpain
        ? "Read each Russian segment in natural Russian and each Spanish segment in natural Spanish from Spain, preserving the same voice and teaching pace. Use Peninsular pronunciation and distinción where appropriate."
        : "Read each Russian segment in natural Russian and each Spanish segment in natural Mexican Spanish, preserving the same voice and teaching pace.")
        : spanish
          ? (spanishSpain
            ? "Speak as a native Spanish speaker from Spain. Use Peninsular pronunciation, including distinción (z and c before e/i as /θ/), natural Spanish intonation and five clear vowels. Read the input verbatim at a calm teaching pace, without a Latin American or foreign accent."
            : "Speak as a native Mexican Spanish speaker, with natural yeísmo: ll and consonantal y are pronounced as Spanish palatal consonants, never as lateral l. Silent h stays silent. Use five pure Spanish vowels, correct lexical stress and natural Mexican intonation. Read the input verbatim at a calm teaching pace, without Russian or English accent.")
          : "Speak natural Russian clearly, with correct stress and a calm teaching pace.";

    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(
        model + voice + instructions + text
      )
    );

    const id = Array.from(new Uint8Array(hash))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");

    const bucket = "mova-audio";
    const path = id + ".mp3";

    const existing = await supabase.storage
      .from(bucket).download(path);

    if (existing.data) {
      return new Response(existing.data, {
        headers: {
          ...cors,
          "Content-Type": "audio/mpeg"
        }
      });
    }

    // Preserve existing Nova recordings until corrected Spanish audio is prepared.
    if ((spanish || mixed) && !spanishSpain && !coralTest && body.refresh !== true && !(spanish && /^(pollo|museo)$/i.test(text) && auth.user.email === Deno.env.get("MOVA_OWNER_EMAIL"))) {
      const legacyHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(model + voice + "Speak natural Russian clearly, with correct stress and a calm teaching pace." + text));
      const legacyId = Array.from(new Uint8Array(legacyHash)).map(b => b.toString(16).padStart(2, "0")).join("");
      const legacy = await supabase.storage.from(bucket).download(legacyId + ".mp3");
      if (legacy.data) return new Response(legacy.data, {headers:{...cors,"Content-Type":"audio/mpeg"}});
    }

    // During testing only the project owner
    // can generate new paid audio.
    const owner = Deno.env.get("MOVA_OWNER_EMAIL");

    if (!owner || auth.user.email !== owner) {
      return json({ error: "Audio not cached", fallback: true }, 404);
    }

    const key = Deno.env.get("OPENAI_API_KEY");

    if (!key) {
      return json({ error: "Missing API key" }, 500);
    }

    const bucketInfo = await supabase.storage.getBucket(bucket);

    if (!bucketInfo.data) {
      const created = await supabase.storage.createBucket(
        bucket, { public: false }
      );

      if (created.error) {
        return json({ error: "Storage unavailable" }, 500);
      }
    }

    const response = await fetch(
      "https://api.openai.com/v1/audio/speech",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${key}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model,
          voice,
          input: text,
          instructions,
          response_format: "mp3"
        })
      }
    );

    if (!response.ok) {
      const detail = await response.json().catch(()=>({}));
      const code = String(detail?.error?.code || detail?.error?.type || "unknown");
      return json({error:"OpenAI audio error",status:response.status,code,retry_after:response.headers.get("retry-after")},response.status);
    }

    const audio = await response.arrayBuffer();

    await supabase.storage.from(bucket).upload(
      path,
      audio,
      {
        contentType: "audio/mpeg",
        upsert: false
      }
    );

    return new Response(audio, {
      headers: {
        ...cors,
        "Content-Type": "audio/mpeg"
      }
    });

  } catch {
    return json({ error: "Audio service error" }, 500);
  }
});