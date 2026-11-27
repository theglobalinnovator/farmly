import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ScanCommand, PutCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { docClient, PRODUCTS_TABLE } from "@/lib/dynamodb";

export async function GET() {
  try {
    const result = await docClient.send(
      new ScanCommand({
        TableName: PRODUCTS_TABLE,
      })
    );

    return NextResponse.json({
      products: result.Items ?? [],
    });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to fetch products from DynamoDB" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body?.name || body?.price === undefined || Number.isNaN(Number(body.price))) {
      return NextResponse.json(
        { error: "Product name and a valid price are required" },
        { status: 400 }
      );
    }

    const item = {
      id: body.id ? String(body.id) : `v_${crypto.randomUUID()}`,
      name: String(body.name).trim(),
      price: Number(body.price),
      image: String(body.image || "").trim(),
      location: String(body.location || "Ogbomosho Farm Complex").trim(),
      rating: Number(body.rating ?? 5.0),
      isCluster: Boolean(body.isCluster),
      clusterRemainingPercent: body.isCluster
        ? Number(body.clusterRemainingPercent ?? 100)
        : undefined,
      description: String(body.description || "").trim(),
      stockUnit: String(body.stockUnit || "Crate").trim(),
      tag: body.tag || "standard",
      updatedAt: new Date().toISOString(),
    };

    await docClient.send(
      new PutCommand({
        TableName: PRODUCTS_TABLE,
        Item: item,
      })
    );

    return NextResponse.json({ product: item }, { status: 201 });
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to save product to DynamoDB" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body?.id || !body?.name || body?.price === undefined || Number.isNaN(Number(body.price))) {
      return NextResponse.json(
        { error: "Product id, name, and valid price are required" },
        { status: 400 }
      );
    }

    const updatedItem = {
      id: String(body.id),
      name: String(body.name).trim(),
      price: Number(body.price),
      image: String(body.image || "").trim(),
      location: String(body.location || "Ogbomosho Farm Complex").trim(),
      rating: Number(body.rating ?? 5.0),
      isCluster: Boolean(body.isCluster),
      clusterRemainingPercent: body.isCluster
        ? Number(body.clusterRemainingPercent ?? 100)
        : undefined,
      description: String(body.description || "").trim(),
      stockUnit: String(body.stockUnit || "Crate").trim(),
      tag: body.tag || "standard",
      updatedAt: new Date().toISOString(),
    };

    await docClient.send(
      new PutCommand({
        TableName: PRODUCTS_TABLE,
        Item: updatedItem,
      })
    );

    return NextResponse.json({ product: updatedItem }, { status: 200 });
  } catch (error) {
    console.error("PUT /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to update product in DynamoDB" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    let id = searchParams.get("id");

    if (!id) {
      const body = await req.json().catch(() => null);
      id = body?.id ? String(body.id) : null;
    }

    if (!id) {
      return NextResponse.json({ error: "Product id is required" }, { status: 400 });
    }

    await docClient.send(
      new DeleteCommand({
        TableName: PRODUCTS_TABLE,
        Key: { id },
      })
    );

    return NextResponse.json({ deletedId: id }, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to delete product from DynamoDB" },
      { status: 500 }
    );
  }
}