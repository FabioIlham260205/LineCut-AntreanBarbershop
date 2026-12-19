import { handle, ok } from "@/lib/http";
import { assertRateLimit, clientIp } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/lib/validation";
import { requestPasswordReset } from "@/services/auth.service";

export async function POST(request: Request) {
  return handle(async () => {
    const input = forgotPasswordSchema.parse(await request.json());
    assertRateLimit(`forgot:${clientIp(request)}:${input.email.toLowerCase()}`);
    const result = await requestPasswordReset(input.email);

    return ok({
      sent: true,
      // Development convenience: there is no email adapter in this project yet.
      ...(process.env.NODE_ENV !== "production" && result.token
        ? { resetToken: result.token }
        : {}),
    });
  });
}
