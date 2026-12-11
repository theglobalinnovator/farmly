// src/lib/auth-api.ts  (server only): small helpers shared by the /api/auth routes
import { NextResponse } from "next/server";
import { AWS_REGION, missingServerEnv } from "./aws-config";

export const ok = (data: object = {}, status = 200) => NextResponse.json({ ok: true, ...data }, { status });

export const fail = (error: string, status = 400, code?: string) =>
  NextResponse.json({ ok: false, error, code }, { status });

export async function readJson<T>(req: Request): Promise<Partial<T>> {
  try {
    return (await req.json()) as Partial<T>;
  } catch {
    return {};
  }
}

export const cleanEmail = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : "");

// Setup hints show on screen in development, or on the live site while FARMLY_DEBUG_AUTH=true.
// Turn that variable off again once login works, so visitors never see setup details.
const showSetupHints = process.env.NODE_ENV !== "production" || process.env.FARMLY_DEBUG_AUTH === "true";

/**
 * A problem with our own AWS setup, not with what the person typed.
 * Always written to the server logs (Amplify: Hosting > Monitoring > Logs).
 */
function setupFail(e: unknown, hint: string) {
  console.error(`Auth setup problem: ${hint}\n`, e);
  return fail(showSetupHints ? `Setup problem: ${hint}` : "Something went wrong on our side. Please try again in a moment.", 500);
}

/** Turns AWS errors into messages a shopper can understand. */
export function cognitoFail(e: unknown) {
  const err = e as { name?: string; message?: string };
  const name = err?.name ?? "";
  const message = err?.message ?? "";

  // Missing settings cause confusing AWS errors, so check for them first
  const missing = missingServerEnv();
  if (missing.length) {
    return setupFail(e, `these settings are missing on the server: ${missing.join(", ")}. On Amplify, add them under Environment variables and make sure amplify.yml copies them into .env.production, then redeploy.`);
  }

  switch (name) {
    case "UsernameExistsException":
      return fail("An account with this email already exists. Try logging in instead.", 409);
    case "InvalidPasswordException":
      return fail("That password is too weak. Use 8 or more characters with upper and lower case letters, a number and a symbol.");
    case "CodeMismatchException":
      return fail("That code isn't right. Check it and try again.");
    case "ExpiredCodeException":
      return fail("That code has expired. Ask for a new one.");
    case "NotAuthorizedException":
      if (/secret hash/i.test(message)) {
        return setupFail(e, "the Cognito app client has a client secret. Create an app client without a secret and put its id in COGNITO_CLIENT_ID.");
      }
      return fail("Wrong email or password.", 401);
    case "UserNotFoundException":
      return fail("Wrong email or password.", 401);
    case "UserNotConfirmedException":
      return fail("Please verify your email first.", 403, "NOT_CONFIRMED");
    case "LimitExceededException":
    case "TooManyRequestsException":
    case "TooManyFailedAttemptsException":
      return fail("Too many attempts. Wait a few minutes and try again.", 429);
    case "InvalidParameterException":
      if (/flow not enabled/i.test(message)) {
        return setupFail(e, "turn on ALLOW_USER_PASSWORD_AUTH for the app client in Cognito.");
      }
      // Usually a setup issue rather than the person's typing, so always log the real reason
      console.error("[auth] InvalidParameterException:", message);
      return fail(showSetupHints ? `Check your details and try again (${message})` : "Check your details and try again.");

    // Our AWS keys, permissions or resource names are wrong
    case "UnrecognizedClientException":
    case "InvalidSignatureException":
    case "InvalidClientTokenId":
    case "CredentialsProviderError":
      return setupFail(e, "AWS rejected the access keys. Check FARMLY_AWS_ACCESS_KEY_ID and FARMLY_AWS_SECRET_ACCESS_KEY (or AWS_ keys in .env.local on your laptop).");
    case "AccessDeniedException":
    case "AccessDenied":
      return setupFail(e, `the AWS user behind your access keys isn't allowed to do this. ${message}`);
    case "ResourceNotFoundException":
      return setupFail(e, `something wasn't found in region ${AWS_REGION}: ${message}. Check FARMLY_AWS_REGION, the DynamoDB table names and COGNITO_CLIENT_ID.`);

    default:
      if (name.startsWith("Jwt")) {
        return setupFail(e, "the login token didn't match COGNITO_USER_POOL_ID or COGNITO_CLIENT_ID.");
      }
      console.error("Auth error:", e);
      return fail(
        showSetupHints ? `Something went wrong (${name || "unknown"}: ${message})` : "Something went wrong. Please try again.",
        500
      );
  }
}