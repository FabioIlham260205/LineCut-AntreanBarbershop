import { requireCustomer } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { getCustomerDashboard } from "@/services/customer.service";

export async function GET(request: Request) {
  return handle(async () => {
    const session = await requireCustomer(request);
    return ok(await getCustomerDashboard(session.sub));
  });
}
