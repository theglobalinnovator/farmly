// src/lib/aws-config.ts  (server only)
// One place for AWS region and keys, used by DynamoDB, Cognito and S3.
//
// Why FARMLY_ names? Amplify Hosting doesn't let you create environment variables that start
// with "AWS_", and its servers already set their own AWS_REGION / AWS_ACCESS_KEY_ID (for a
// different region and role). Reading those by accident is what broke login on the live site.

export const AWS_REGION = process.env.FARMLY_AWS_REGION || process.env.AWS_REGION || "eu-north-1";

const accessKeyId = process.env.FARMLY_AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.FARMLY_AWS_SECRET_ACCESS_KEY;

/**
 * Pass this to every AWS client: new DynamoDBClient(awsClientConfig).
 * With FARMLY_ keys set, those are used. Without them, the AWS SDK finds credentials itself
 * (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY in .env.local on your laptop).
 */
export const awsClientConfig = {
  region: AWS_REGION,
  credentials: accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey } : undefined,
};

/** Settings the server can't work without. Listed by name so the logs say exactly what's missing. */
export function missingServerEnv(): string[] {
  const required = ["COGNITO_USER_POOL_ID", "COGNITO_CLIENT_ID"];
  if (process.env.NODE_ENV === "production") {
    required.push("FARMLY_AWS_REGION", "FARMLY_AWS_ACCESS_KEY_ID", "FARMLY_AWS_SECRET_ACCESS_KEY");
  }
  return required.filter((key) => !process.env[key]);
}