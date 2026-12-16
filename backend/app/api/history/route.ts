import { requireCustomer } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { getCustomerHistory } from "@/services/customer.service";

export async function GET(request: Request) {
  return handle(async () => {
    const session = await requireCustomer(request);
    const url = new URL(request.url);

    return ok(
      await getCustomerHistory(session.sub, {
        from: url.searchParams.get("from") ?? undefined,
        to: url.searchParams.get("to") ?? undefined,
        status: url.searchParams.get("status") ?? undefined,
        type: url.searchParams.get("type") ?? undefined,
      }),
    );
  });
}
