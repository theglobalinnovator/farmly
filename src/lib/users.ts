// src/lib/users.ts  (server only)
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";

const doc = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION }), {
  marshallOptions: { removeUndefinedValues: true },
});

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
  role: Role;
  farmName?: string;
}

export const toPublicUser = (p: UserProfile): PublicUser => ({
  id: p.userId,
  email: p.email,
  name: p.name,
  role: p.role,
  farmName: p.farmName,
});

export async function getProfile(userId: string): Promise<UserProfile | null> {
  const res = await doc.send(new GetCommand({ TableName: TABLE, Key: { userId } }));
  return (res.Item as UserProfile) ?? null;
}

export async function putProfile(profile: UserProfile) {
  await doc.send(new PutCommand({ TableName: TABLE, Item: profile }));
}