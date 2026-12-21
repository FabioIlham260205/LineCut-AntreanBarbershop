import { handle, ok } from "@/lib/http";
import { assertRateLimit, clientIp } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/lib/validation";
import { requestPasswordReset } from "@/services/auth.service";

export async function POST(request: Request) {
  return handle(async () => {
    const input = forgotPasswordSchema.parse(await request.json());
    assertRateLimit(`forgot:${clientIp(request)}:${input.email.toLowerCase()}`);
    await requestPasswordReset(input.email);
    return ok({ sent: true });
  });
}
