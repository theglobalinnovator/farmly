// src/app/api/debug/aws/route.ts
// TEMPORARY: shows which AWS key the live server is really using, without revealing it.
// Only works while FARMLY_DEBUG_AUTH=true. Delete this file once login works.
import { NextResponse } from "next/server";
import { STSClient, GetCallerIdentityCommand } from "@aws-sdk/client-sts";
import { AWS_REGION, awsClientConfig } from "@/lib/aws-config";

export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.FARMLY_DEBUG_AUTH !== "true") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const id = process.env.FARMLY_AWS_ACCESS_KEY_ID ?? "";
  const secret = process.env.FARMLY_AWS_SECRET_ACCESS_KEY ?? "";

  const info = {
    region: AWS_REGION,
    keyIdSeen: id ? `${id.slice(0, 4)}...${id.slice(-4)}` : "(missing)",
    keyIdLength: id.length, // a real key ID is 20 characters
    secretLength: secret.length, // a real secret is 40 characters
    secretHasSpaces: /\s/.test(secret),
    usingFarmlyKeys: !!awsClientConfig.credentials,
  };

  try {
    const who = await new STSClient(awsClientConfig).send(new GetCallerIdentityCommand({}));
    return NextResponse.json({ ...info, awsSays: "keys accepted", account: who.Account, user: who.Arn });
  } catch (e) {
    const err = e as { name?: string; message?: string };
    return NextResponse.json({ ...info, awsSays: "keys rejected", error: `${err.name}: ${err.message}` });
  }
}