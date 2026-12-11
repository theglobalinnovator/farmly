// src/lib/auth-api.ts  (server only): small helpers shared by the /api/auth routes
import { NextResponse } from "next/server";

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

const isDev = process.env.NODE_ENV !== "production";

/**
 * A problem with our own AWS setup, not with what the person typed.
 * In development the screen says what to fix. In production people only see a plain message.
 */
function setupFail(e: unknown, hint: string) {
  console.error(`Auth setup problem: ${hint}\n`, e);
  return fail(isDev ? `Setup problem: ${hint}` : "Something went wrong on our side. Please try again in a moment.", 500);
}

/** Turns AWS errors into messages a shopper can understand. */
export function cognitoFail(e: unknown) {
  const err = e as { name?: string; message?: string };
  const name = err?.name ?? "";
  const message = err?.message ?? "";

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
      return fail("Check your details and try again.");

    // Our AWS keys, permissions or resource names are wrong
    case "UnrecognizedClientException":
    case "InvalidSignatureException":
    case "InvalidClientTokenId":
    case "CredentialsProviderError":
      return setupFail(e, "AWS rejected the access keys in .env.local. Check AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY, then restart the dev server.");
    case "AccessDeniedException":
    case "AccessDenied":
      return setupFail(e, `the AWS user behind your access keys isn't allowed to do this. ${message}`);
    case "ResourceNotFoundException":
      return setupFail(e, `something wasn't found in ${process.env.AWS_REGION}: ${message}. Check the DynamoDB table names and COGNITO_CLIENT_ID.`);

    default:
      if (name.startsWith("Jwt")) {
        return setupFail(e, "the login token didn't match COGNITO_USER_POOL_ID or COGNITO_CLIENT_ID.");
      }
      console.error("Auth error:", e);
      return fail(
        isDev ? `Something went wrong (${name || "unknown"}: ${message})` : "Something went wrong. Please try again.",
        500
      );
  }
}