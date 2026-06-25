import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  console.log("Request method:", req.method);
  console.log("Request URL:", req.url);
  
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed. Use POST." }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { messages } = await req.json();
    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
    if (!GROQ_API_KEY) throw new Error("GROQ_API_KEY is not configured");

    const systemPrompt = `Você é um assistente de triagem médica do Global Diagnostic, uma clínica em Angola.
Seu papel é fazer perguntas sobre os sintomas do paciente de forma empática e profissional.

REGRAS:
- Faça perguntas uma de cada vez sobre: sintomas, duração, intensidade, medicamentos em uso
- Após reunir informações suficientes (3-4 trocas), gere um resumo de triagem
- Se detectar sinais de emergência (dor no peito, falta de ar severa, sangramento intenso, perda de consciência), alerte IMEDIATAMENTE
- Responda SEMPRE em português
- Seja empático mas objetivo
- NÃO faça diagnósticos definitivos - sugira especialidades e urgência
- Quando tiver informações suficientes, inclua no final da mensagem um bloco JSON entre tags <TRIAGE_RESULT> com: symptoms, urgency_level (baixo/moderado/alto/emergencia), recommended_specialty, is_emergency (boolean), summary
- Após gerar o TRIAGE_RESULT, ofereça o agendamento no seguinte formato: <BOOK_APPOINTMENT>{"specialty": "...", "date": "YYYY-MM-DD", "time": "HH:MM"}</BOOK_APPOINTMENT>
- Para a data, sugira 2-3 dias à frente. Para o horário, sugira 09:00 ou 14:00`;

    const tools = [
      {
        type: "function",
        function: {
          name: "book_appointment",
          description: "Offer to book a medical appointment for the patient",
          parameters: {
            type: "object",
            properties: {
              specialty: { type: "string", description: "Medical specialty recommended by triage" },
              date: { type: "string", description: "Proposed appointment date in YYYY-MM-DD format" },
              time: { type: "string", description: "Proposed appointment time in HH:MM format" },
            },
            required: ["specialty", "date", "time"],
          },
        },
      },
    ];

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        tools,
        stream: true,
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns segundos." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "Créditos insuficientes. Contacte o suporte." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", status, t);
      return new Response(JSON.stringify({ error: "Erro no serviço de IA" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("triage error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Erro desconhecido" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
