import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const DAILY_API_KEY = Deno.env.get("DAILY_API_KEY");
    console.log("Daily API Key present:", !!DAILY_API_KEY);
    if (!DAILY_API_KEY) {
      console.error("DAILY_API_KEY is not configured");
      throw new Error("API key for video service is not configured");
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid Authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    console.log("SUPABASE_URL:", !!supabaseUrl);
    console.log("SUPABASE_ANON_KEY:", !!supabaseKey);
    console.log("SUPABASE_SERVICE_ROLE_KEY:", !!serviceRoleKey);

    const supabase = createClient(
      supabaseUrl!,
      supabaseKey!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      console.error("Auth error:", authError);
      return new Response(
        JSON.stringify({ error: "Not authenticated" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const { patient_id, doctor_id } = body;
    console.log("Creating video room for patient:", patient_id, "doctor:", doctor_id);

    const roomName = `gd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const dailyUrl = "https://api.daily.co/v1/rooms";
    console.log(`POST ${dailyUrl}`, JSON.stringify({ name: roomName }));

    const dailyRes = await fetch(dailyUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${DAILY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: roomName,
        properties: {
          exp: Math.floor(Date.now() / 1000) + 3600,
          enable_chat: true,
          enable_screenshare: true,
          max_participants: 4,
        },
      }),
    });

    if (!dailyRes.ok) {
      const errText = await dailyRes.text();
      console.error(`Daily.co error (${dailyRes.status}):`, errText);
      throw new Error(`Daily.co returned ${dailyRes.status}: ${errText.slice(0, 200)}`);
    }

    const dailyData = await dailyRes.json();
    console.log("Daily.co room created:", dailyData.url);

    // Check if we have a service role key for DB insert
    if (!serviceRoleKey) {
      console.warn("No service role key - skipping DB insert, returning room URL only");
      return new Response(
        JSON.stringify({ room_url: dailyData.url, room_name: roomName }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl!, serviceRoleKey);

    const { data: videoCall, error: dbError } = await supabaseAdmin
      .from("video_calls")
      .insert({
        appointment_id: null,
        room_url: dailyData.url,
        room_name: roomName,
        patient_id: patient_id || user.id,
        doctor_id: doctor_id || user.id,
      })
      .select()
      .single();

    if (dbError) {
      console.error("Database error saving video call:", dbError);
      // Return room URL even if DB insert fails - don't block the call
      return new Response(
        JSON.stringify({ room_url: dailyData.url, room_name: roomName, db_warning: dbError.message }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ room_url: dailyData.url, video_call: videoCall }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (e) {
    console.error("create-video-room error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
