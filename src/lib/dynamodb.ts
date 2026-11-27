import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

const region =
  process.env.FARMLY_AWS_REGION || process.env.AWS_REGION || "eu-north-1";
const accessKeyId =
  process.env.FARMLY_AWS_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey =
  process.env.FARMLY_AWS_SECRET_ACCESS_KEY ||
  process.env.AWS_SECRET_ACCESS_KEY;

const client = new DynamoDBClient({
  region,
  credentials:
    accessKeyId && secretAccessKey
      ? {
          accessKeyId,
          secretAccessKey,
        }
      : undefined,
});

export const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    removeUndefinedValues: true,
  },
});

export const PRODUCTS_TABLE =
  process.env.DYNAMODB_TABLE_NAME || "farmly_products";
export const ORDERS_TABLE =
  process.env.DYNAMODB_ORDERS_TABLE || "farmly_orders";
export const REVIEWS_TABLE =
  process.env.DYNAMODB_REVIEWS_TABLE || "farmly_reviews";