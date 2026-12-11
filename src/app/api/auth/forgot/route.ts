// src/app/api/auth/forgot/route.ts: email a password-reset code
import { ForgotPasswordCommand } from "@aws-sdk/client-cognito-identity-provider";
import { cognito, CLIENT_ID } from "@/lib/cognito";
import { cleanEmail, cognitoFail, fail, ok, readJson } from "@/lib/auth-api";

export async function POST(req: Request) {
  const body = await readJson<{ email: string }>(req);
  const email = cleanEmail(body.email);
  if (!email.includes("@")) return fail("Enter a valid email address.");

  try {
    await cognito.send(new ForgotPasswordCommand({ ClientId: CLIENT_ID, Username: email }));
    return ok();
  } catch (e) {
    // Same answer whether or not the account exists, so nobody can probe for registered emails
    if ((e as { name?: string })?.name === "UserNotFoundException") return ok();
    return cognitoFail(e);
  }
}