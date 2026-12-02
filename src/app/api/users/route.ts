import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseServerConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({
      users: [],
      configured: false,
    });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("line_users")
      .select("*")
      .order("last_message_at", { ascending: false, nullsFirst: false });

    if (error) {
      console.error("[API /users] Database error:", error);
      return NextResponse.json(
        { error: "Failed to load users" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      users: data ?? [],
      configured: true,
    });
  } catch (error) {
    console.error("[API /users] Unexpected error:", error);
    return NextResponse.json(
      { error: "Failed to load users" },
      { status: 500 }
    );
  }
}
