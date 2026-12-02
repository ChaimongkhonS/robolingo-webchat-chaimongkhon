import { NextResponse } from "next/server";

const LINE_DATA_API_BASE = "https://api-data.line.me/v2/bot";

export async function GET(
  _request: Request,
  context: { params: Promise<{ messageId: string }> }
) {
  const { messageId } = await context.params;

  if (!messageId || !/^[a-zA-Z0-9_-]+$/.test(messageId)) {
    return NextResponse.json({ error: "Invalid messageId" }, { status: 400 });
  }

  const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!accessToken) {
    return NextResponse.json(
      { error: "LINE_CHANNEL_ACCESS_TOKEN is not configured" },
      { status: 503 }
    );
  }

  try {
    const res = await fetch(
      `${LINE_DATA_API_BASE}/message/${encodeURIComponent(messageId)}/content`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: `Failed to fetch LINE content (${res.status})` },
        { status: res.status === 404 ? 404 : 502 }
      );
    }

    const contentType = res.headers.get("content-type") ?? "image/jpeg";
    const buffer = await res.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch (error) {
    console.error(`[LINE] Failed to proxy content ${messageId}:`, error);
    return NextResponse.json(
      { error: "Failed to load media from LINE" },
      { status: 500 }
    );
  }
}
