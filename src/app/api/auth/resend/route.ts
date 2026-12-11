// src/app/api/auth/resend/route.ts: send a new verification code
import { ResendConfirmationCodeCommand } from "@aws-sdk/client-cognito-identity-provider";
import { cognito, CLIENT_ID } from "@/lib/cognito";
import { cleanEmail, cognitoFail, fail, ok, readJson } from "@/lib/auth-api";

export async function POST(req: Request) {
  const body = await readJson<{ email: string }>(req);
  const email = cleanEmail(body.email);
  if (!email) return fail("Enter your email address.");

  try {
    await cognito.send(new ResendConfirmationCodeCommand({ ClientId: CLIENT_ID, Username: email }));
    return ok();
  } catch (e) {
    return cognitoFail(e);
  }
}