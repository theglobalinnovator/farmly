import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ScanCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { docClient } from "@/lib/dynamodb";

const REVIEWS_TABLE = process.env.DYNAMODB_REVIEWS_TABLE || "farmly_reviews";

export async function GET() {
  try {
    const result = await docClient.send(
      new ScanCommand({ TableName: REVIEWS_TABLE })
    );
    return NextResponse.json({ reviews: result.Items ?? [] });
  } catch (error) {
    console.error("GET /api/reviews error:", error);
    return NextResponse.json(
      { error: "Failed to load reviews from DynamoDB" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body?.name || !body?.comment || body?.stars === undefined) {
      return NextResponse.json(
        { error: "Name, stars, and comment are required" },
        { status: 400 }
      );
    }

    const reviewItem = {
      id: body.id ? String(body.id) : `REV-${crypto.randomUUID()}`,
      name: String(body.name).trim(),
      stars: Number(body.stars),
      comment: String(body.comment).trim(),
      date: body.date || new Date().toLocaleDateString(),
    };

    await docClient.send(
      new PutCommand({
        TableName: REVIEWS_TABLE,
        Item: reviewItem,
      })
    );

    return NextResponse.json({ review: reviewItem }, { status: 201 });
  } catch (error) {
    console.error("POST /api/reviews error:", error);
    return NextResponse.json(
      { error: "Failed to save review to DynamoDB" },
      { status: 500 }
    );
  }
}