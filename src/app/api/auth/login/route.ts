// src/app/api/auth/login/route.ts
import { InitiateAuthCommand } from "@aws-sdk/client-cognito-identity-provider";
import { cognito, CLIENT_ID, getVerifier } from "@/lib/cognito";
import { setSessionCookies } from "@/lib/session";
import { getProfile, putProfile, toPublicUser, type UserProfile } from "@/lib/users";
import { cleanEmail, cognitoFail, fail, ok, readJson } from "@/lib/auth-api";

export async function POST(req: Request) {
  const body = await readJson<{ email: string; password: string }>(req);
  const email = cleanEmail(body.email);
  const password = body.password ?? "";
  if (!email || !password) return fail("Enter your email and password.");

  // Which step we're on, so the terminal says exactly where a failure happened
  let step = "checking the password with Cognito";

  try {
    const res = await cognito.send(
      new InitiateAuthCommand({
        ClientId: CLIENT_ID,
        AuthFlow: "USER_PASSWORD_AUTH",
        AuthParameters: { USERNAME: email, PASSWORD: password },
      })
    );

    const result = res.AuthenticationResult;
    if (!result?.AccessToken) {
      // Cognito wants an extra step (e.g. NEW_PASSWORD_REQUIRED for users made in the AWS console)
      console.error("[login] no token, Cognito asked for:", res.ChallengeName);
      return fail("We couldn't log you in. Please try again.", 400);
    }

    step = "verifying the login token";
    const { sub } = await getVerifier().verify(result.AccessToken);

    step = "loading the profile from the users table";
    let profile: UserProfile | null = await getProfile(sub);

    // Accounts made outside the website (e.g. in the AWS console) get a basic shopper profile
    if (!profile) {
      step = "creating a profile in the users table";
      profile = {
        userId: sub,
        email,
        name: email.split("@")[0],
        role: "consumer",
        createdAt: new Date().toISOString(),
      };
      await putProfile(profile);
    }

    step = "saving the session cookies";
    await setSessionCookies({
      access: result.AccessToken,
      refresh: result.RefreshToken,
      expiresIn: result.ExpiresIn ?? 3600,
    });

    return ok({ user: toPublicUser(profile) });
  } catch (e) {
    console.error(`[login] failed while ${step}`);
    return cognitoFail(e);
  }
}