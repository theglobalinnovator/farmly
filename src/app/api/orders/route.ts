import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ScanCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { docClient } from "@/lib/dynamodb";

const ORDERS_TABLE = process.env.DYNAMODB_ORDERS_TABLE || "farmly_orders";

export async function GET() {
  try {
    const result = await docClient.send(
      new ScanCommand({ TableName: ORDERS_TABLE })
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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body?.buyer || !body?.items || body?.amount === undefined) {
      return NextResponse.json(
        { error: "Buyer, items, and amount are required" },
        { status: 400 }
      );
    }

    const orderItem = {
      id: body.id ? String(body.id) : `ORD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      buyer: String(body.buyer).trim(),
      items: String(body.items).trim(),
      amount: Number(body.amount),
      status: body.status || "Processing",
      date: body.date || new Date().toISOString(),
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