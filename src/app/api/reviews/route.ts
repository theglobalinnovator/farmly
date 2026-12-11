// src/app/api/reviews/route.ts
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ScanCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { docClient, REVIEWS_TABLE } from "@/lib/dynamodb";
import { requireUser } from "@/lib/guard";

// Anyone can read reviews
export async function GET() {
  try {
    const result = await docClient.send(new ScanCommand({ TableName: REVIEWS_TABLE }));
    return NextResponse.json({ reviews: result.Items ?? [] });
  } catch (error) {
    console.error("GET /api/reviews error:", error);
    return NextResponse.json({ error: "Failed to load reviews" }, { status: 500 });
  }
}

// Only logged-in people can post. The server sets the name, id and date, so nobody can post as someone else.
export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const comment = String(body?.comment ?? "").trim().slice(0, 1000);
    const stars = Math.round(Number(body?.stars));

    if (!comment) {
      return NextResponse.json({ error: "Write a few words about your order." }, { status: 400 });
    }
    if (!(stars >= 1 && stars <= 5)) {
      return NextResponse.json({ error: "Choose between 1 and 5 stars." }, { status: 400 });
    }

    const reviewItem = {
      id: `REV-${crypto.randomUUID()}`,
      userId: auth.profile.userId,
      name: auth.profile.name,
      stars,
      comment,
      date: new Date().toISOString().split("T")[0],
    };

    await docClient.send(new PutCommand({ TableName: REVIEWS_TABLE, Item: reviewItem }));
    return NextResponse.json({ review: reviewItem }, { status: 201 });
  } catch (error) {
    console.error("POST /api/reviews error:", error);
    return NextResponse.json({ error: "Failed to save review" }, { status: 500 });
  }
}