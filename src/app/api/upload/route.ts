// src/app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { requireUser } from "@/lib/guard";

const region = process.env.FARMLY_AWS_REGION || process.env.AWS_REGION || "eu-north-1";
const bucketName = process.env.S3_BUCKET_NAME || "farmly-produce-images-isaac";
const accessKeyId = process.env.FARMLY_AWS_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.FARMLY_AWS_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;

const s3Client = new S3Client({
  region,
  credentials: accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey } : undefined,
});

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
// The file extension comes from the real file type, not from the name the browser sent
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Only sellers can upload product photos
export async function POST(req: NextRequest) {
  const auth = await requireUser("vendor");
  if ("error" in auth) return auth.error;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a photo to upload." }, { status: 400 });
    }
    const ext = EXT[file.type];
    if (!ext) {
      return NextResponse.json({ error: "Use a JPG, PNG or WebP photo." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "That photo is too big. Use one under 5 MB." }, { status: 400 });
    }

    const key = `products/${auth.profile.userId}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

    await s3Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: Buffer.from(await file.arrayBuffer()),
        ContentType: file.type,
      })
    );

    const imageUrl = `https://${bucketName}.s3.${region}.amazonaws.com/${key}`;
    return NextResponse.json({ imageUrl }, { status: 201 });
  } catch (error) {
    console.error("POST /api/upload error:", error);
    return NextResponse.json({ error: "We couldn't upload that photo. Try again." }, { status: 500 });
  }
}