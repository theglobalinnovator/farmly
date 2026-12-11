// src/lib/users.ts  (server only)
import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { docClient } from "./dynamodb";

const TABLE = process.env.DYNAMODB_USERS_TABLE || "farmly_users";

export type Role = "consumer" | "vendor";

export interface UserProfile {
  userId: string; // the Cognito "sub"
  email: string;
  name: string;
  role: Role;
  farmName?: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: "consumer";
}

// Email accounts are always buyers now. Selling happens only through the seller passcode,
// so an old "vendor" profile in the table no longer gives anyone seller access.
export const toPublicUser = (p: UserProfile): PublicUser => ({
  id: p.userId,
  email: p.email,
  name: p.name,
  role: "consumer",
});

export async function getProfile(userId: string): Promise<UserProfile | null> {
  const res = await docClient.send(new GetCommand({ TableName: TABLE, Key: { userId } }));
  return (res.Item as UserProfile) ?? null;
}

export async function putProfile(profile: UserProfile) {
  await docClient.send(new PutCommand({ TableName: TABLE, Item: profile }));
}