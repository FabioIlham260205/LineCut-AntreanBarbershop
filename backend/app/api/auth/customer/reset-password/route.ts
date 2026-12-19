import { handle, ok } from "@/lib/http";
import { resetPasswordSchema } from "@/lib/validation";
import { resetCustomerPassword } from "@/services/auth.service";

export async function POST(request: Request) {
  return handle(async () => {
    const input = resetPasswordSchema.parse(await request.json());
    await resetCustomerPassword(input.token, input.newPassword);
    return ok({ reset: true });
  });
}
