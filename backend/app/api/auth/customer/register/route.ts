import { signSession, setSessionCookie } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { customerRegisterSchema } from "@/lib/validation";
import { registerCustomer } from "@/services/auth.service";

export async function POST(request: Request) {
  return handle(async () => {
    const input = customerRegisterSchema.parse(await request.json());
    const result = await registerCustomer(input);
    const token = await signSession(result.session);
    const response = ok(
      { customer: result.customer, user: result.session },
      201,
    );
    setSessionCookie(response, token);
    return response;
  });
}
