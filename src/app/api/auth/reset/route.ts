// src/app/api/auth/reset/route.ts: set a new password using the emailed code
import { ConfirmForgotPasswordCommand } from "@aws-sdk/client-cognito-identity-provider";
import { cognito, CLIENT_ID } from "@/lib/cognito";
import { cleanEmail, cognitoFail, fail, ok, readJson } from "@/lib/auth-api";

export async function POST(req: Request) {
  const body = await readJson<{ email: string; code: string; password: string }>(req);
  const email = cleanEmail(body.email);
  const code = body.code?.trim() ?? "";
  const password = body.password ?? "";
  if (!email || !code || !password) return fail("Fill in the code and your new password.");

  try {
    await cognito.send(
      new ConfirmForgotPasswordCommand({ ClientId: CLIENT_ID, Username: email, ConfirmationCode: code, Password: password })
    );
    return ok();
  } catch (e) {
    return cognitoFail(e);
  }
}