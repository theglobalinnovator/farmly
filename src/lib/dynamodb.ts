// src/lib/dynamodb.ts  (server only)
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { awsClientConfig } from "./aws-config";

const client = new DynamoDBClient(awsClientConfig);

export const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    removeUndefinedValues: true,
  },
});

export const PRODUCTS_TABLE = process.env.DYNAMODB_TABLE_NAME || "farmly_products";
export const ORDERS_TABLE = process.env.DYNAMODB_ORDERS_TABLE || "farmly_orders";
export const REVIEWS_TABLE = process.env.DYNAMODB_REVIEWS_TABLE || "farmly_reviews";