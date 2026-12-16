import { signSession, setSessionCookie } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { assertRateLimit, clientIp } from "@/lib/rate-limit";
import { staffLoginSchema } from "@/lib/validation";
import { loginProfile } from "@/services/auth.service";

export async function POST(request: Request) {
  return handle(async () => {
    const input = staffLoginSchema.parse(await request.json());
    assertRateLimit(`login:admin:${clientIp(request)}:${input.email.toLowerCase()}`);
    const result = await loginProfile(input.email, input.password);
    const token = await signSession(result.session);
    const response = ok({ profile: result.profile, user: result.session });
    setSessionCookie(response, token);
    return response;
  });
}
