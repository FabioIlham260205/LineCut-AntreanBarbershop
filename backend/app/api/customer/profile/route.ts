import { requireCustomer } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { customerProfileUpdateSchema } from "@/lib/validation";
import {
  getCustomerProfile,
  updateCustomerProfile,
} from "@/services/customer.service";

export async function GET(request: Request) {
  return handle(async () => {
    const session = await requireCustomer(request);
    return ok(await getCustomerProfile(session.sub));
  });
}

export async function PATCH(request: Request) {
  return handle(async () => {
    const session = await requireCustomer(request);
    const input = customerProfileUpdateSchema.parse(await request.json());
    return ok(await updateCustomerProfile(session.sub, input));
  });
}
