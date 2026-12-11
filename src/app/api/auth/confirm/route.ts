// src/app/api/auth/confirm/route.ts: verify the email with the 6-digit code
import { ConfirmSignUpCommand } from "@aws-sdk/client-cognito-identity-provider";
import { cognito, CLIENT_ID } from "@/lib/cognito";
import { cleanEmail, cognitoFail, fail, ok, readJson } from "@/lib/auth-api";

export async function POST(req: Request) {
  const body = await readJson<{ email: string; code: string }>(req);
  const email = cleanEmail(body.email);
  const code = body.code?.trim() ?? "";
  if (!email || !code) return fail("Enter the code we emailed you.");

  try {
    await cognito.send(new ConfirmSignUpCommand({ ClientId: CLIENT_ID, Username: email, ConfirmationCode: code }));
    return ok();
  } catch (e) {
    return cognitoFail(e);
  }
}