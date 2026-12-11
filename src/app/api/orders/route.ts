// src/app/api/orders/route.ts
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ScanCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { docClient } from "@/lib/dynamodb";
import { requireUser } from "@/lib/guard";
import { getSessionWithRefresh } from "@/lib/session";
import { getProfile } from "@/lib/users";

const ORDERS_TABLE = process.env.DYNAMODB_ORDERS_TABLE || "farmly_orders";

// Shoppers see their own orders. Sellers see all orders for now (see "Still open" on the guide page).
// Guests get an empty list, so the page does not show an error before anyone logs in.
export async function GET() {
  try {
    const session = await getSessionWithRefresh();
    const profile = session ? await getProfile(session.userId) : null;
    if (!profile) return NextResponse.json({ orders: [] });

    const result = await docClient.send(
      new ScanCommand({
        TableName: ORDERS_TABLE,
        ...(profile.role === "vendor"
          ? {}
          : {
              FilterExpression: "userId = :u",
              ExpressionAttributeValues: { ":u": profile.userId },
            }),
      })
    );
    return NextResponse.json({ orders: result.Items ?? [] });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to load orders from DynamoDB" },
      { status: 500 }
    );
  }
}

// Any logged-in person can place an order
export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();

    if (!body?.items || body?.amount === undefined || Number.isNaN(Number(body.amount))) {
      return NextResponse.json(
        { error: "Items and amount are required" },
        { status: 400 }
      );
    }

    const orderItem = {
      // The server sets who bought it, the id, the status and the time. The browser can't.
      id: `ORD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      userId: auth.profile.userId,
      buyer: auth.profile.name,
      items: String(body.items).trim(),
      amount: Number(body.amount),
      status: "Processing",
      date: new Date().toISOString(),
    };

    await docClient.send(
      new PutCommand({
        TableName: ORDERS_TABLE,
        Item: orderItem,
      })
    );

    return NextResponse.json({ order: orderItem }, { status: 201 });
  } catch (error) {
    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to save order to DynamoDB" },
      { status: 500 }
    );
  }
}