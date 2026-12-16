import { signSession, setSessionCookie } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { assertRateLimit, clientIp } from "@/lib/rate-limit";
import { customerLoginSchema } from "@/lib/validation";
import { loginCustomer } from "@/services/auth.service";

export async function POST(request: Request) {
  return handle(async () => {
    const input = customerLoginSchema.parse(await request.json());
    assertRateLimit(`login:customer:${clientIp(request)}:${input.identifier.toLowerCase()}`);
    const result = await loginCustomer(input.identifier, input.password);
    const token = await signSession(result.session);
    const response = ok({ customer: result.customer, user: result.session });
    setSessionCookie(response, token);
    return response;
  });
}
