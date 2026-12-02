import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseServerConfigured } from "@/lib/supabase";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");
  const markRead = searchParams.get("markRead") !== "false";

  if (!userId) {
    return NextResponse.json(
      { error: "Missing userId query parameter" },
      { status: 400 }
    );
  }

  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({ messages: [], configured: false });
  }

  try {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("line_user_id", userId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("[API /messages] Database error:", error);
      return NextResponse.json(
        { error: "Failed to load messages" },
        { status: 500 }
      );
    }

    if (markRead) {
      await supabase
        .from("line_users")
        .update({ unread_count: 0 })
        .eq("id", userId)
        .gt("unread_count", 0);
    }

    return NextResponse.json({
      messages: data ?? [],
      configured: true,
    });
  } catch (error) {
    console.error("[API /messages] Unexpected error:", error);
    return NextResponse.json(
      { error: "Failed to load messages" },
      { status: 500 }
    );
  }
}
