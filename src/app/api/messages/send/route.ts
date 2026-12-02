import { NextResponse } from "next/server";
import { pushLineTextMessage } from "@/lib/line";
import { getSupabaseAdmin, isSupabaseServerConfigured } from "@/lib/supabase";

interface SendMessagePayload {
  userId?: string;
  text?: string;
}

export async function POST(request: Request) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as SendMessagePayload;
    const userId = body.userId?.trim();
    const text = body.text?.trim();

    if (!userId || !text) {
      return NextResponse.json(
        { error: "userId and text are required." },
        { status: 400 }
      );
    }

    if (text.length > 5000) {
      return NextResponse.json(
        { error: "Message exceeds LINE's 5,000 character limit." },
        { status: 400 }
      );
    }

    const pushResult = await pushLineTextMessage(userId, text);
    if (!pushResult.ok) {
      return NextResponse.json(
        { error: pushResult.error ?? "Failed to send message via LINE API." },
        { status: 502 }
      );
    }

    const supabase = getSupabaseAdmin();
    const nowIso = new Date().toISOString();

    const { data: savedMessage, error: insertError } = await supabase
      .from("messages")
      .insert({
        line_user_id: userId,
        sender_type: "admin",
        message_type: "text",
        content: text,
        created_at: nowIso,
      })
      .select("*")
      .single();

    if (insertError) {
      console.error("[API /messages/send] Insert error:", insertError);
      return NextResponse.json(
        { error: "Message sent to LINE, but failed to save to database." },
        { status: 500 }
      );
    }

    await supabase
      .from("line_users")
      .update({
        last_message: `คุณ: ${text}`,
        last_message_at: nowIso,
        unread_count: 0,
        updated_at: nowIso,
      })
      .eq("id", userId);

    return NextResponse.json({ message: savedMessage });
  } catch (error) {
    console.error("[API /messages/send] Unexpected error:", error);
    return NextResponse.json(
      { error: "Failed to send message." },
      { status: 500 }
    );
  }
}
