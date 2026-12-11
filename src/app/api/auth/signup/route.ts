// src/app/api/auth/signup/route.ts
import { SignUpCommand } from "@aws-sdk/client-cognito-identity-provider";
import { cognito, CLIENT_ID } from "@/lib/cognito";
import { putProfile, type Role } from "@/lib/users";
import { cleanEmail, cognitoFail, fail, ok, readJson } from "@/lib/auth-api";

export async function POST(req: Request) {
  const body = await readJson<{ name: string; email: string; password: string; role: string; farmName: string }>(req);
  const email = cleanEmail(body.email);
  const name = body.name?.trim() ?? "";
  const password = body.password ?? "";
  const role: Role = body.role === "vendor" ? "vendor" : "consumer";
  const farmName = body.farmName?.trim() ?? "";

  if (!email.includes("@")) return fail("Enter a valid email address.");
  if (!name) return fail("Enter your name.");
  if (!password) return fail("Enter a password.");
  if (role === "vendor" && !farmName) return fail("Enter your farm or business name.");

  try {
    const res = await cognito.send(
      new SignUpCommand({
        ClientId: CLIENT_ID,
        Username: email,
        Password: password,
        UserAttributes: [
          { Name: "email", Value: email },
          { Name: "name", Value: name },
        ],
      })
    );

    await putProfile({
      userId: res.UserSub as string,
      email,
      name,
      role,
      farmName: role === "vendor" ? farmName : undefined,
      createdAt: new Date().toISOString(),
    });

    return ok({ email, needsVerification: true });
  } catch (e) {
    return cognitoFail(e);
  }
}