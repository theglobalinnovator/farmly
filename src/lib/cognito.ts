// src/lib/cognito.ts  (server only)
import { CognitoIdentityProviderClient } from "@aws-sdk/client-cognito-identity-provider";
import { CognitoJwtVerifier } from "aws-jwt-verify";

// Credentials come from AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY in .env.local
export const cognito = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION });

export const CLIENT_ID = process.env.COGNITO_CLIENT_ID as string;

let verifier: ReturnType<typeof createVerifier> | null = null;

function createVerifier() {
  return CognitoJwtVerifier.create({
    userPoolId: process.env.COGNITO_USER_POOL_ID as string,
    tokenUse: "access",
    clientId: process.env.COGNITO_CLIENT_ID as string,
  });
}

/** Checks a token's signature, expiry and pool without calling AWS on every request. */
export function getVerifier() {
  if (!verifier) verifier = createVerifier();
  return verifier;
}