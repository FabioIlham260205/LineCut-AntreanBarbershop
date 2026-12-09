import { requireCustomer } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { changePasswordSchema } from "@/lib/validation";
import { changeCustomerPassword } from "@/services/auth.service";

export async function POST(request: Request) {
  return handle(async () => {
    const session = await requireCustomer(request);
    const input = changePasswordSchema.parse(await request.json());
    await changeCustomerPassword(
      session.sub,
      input.currentPassword,
      input.newPassword,
    );
    return ok({ updated: true });
  });
}
