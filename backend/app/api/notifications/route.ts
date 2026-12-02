import { requireCustomer } from "@/lib/auth";
import { handle, okPage } from "@/lib/http";
import { parsePagination } from "@/lib/pagination";
import { listCustomerNotifications } from "@/services/customer.service";

export async function GET(request: Request) {
  return handle(async () => {
    const session = await requireCustomer(request);
    const url = new URL(request.url);
    const pagination = parsePagination(url.searchParams);
    const unread = url.searchParams.get("unread") === "true";

    return okPage(await listCustomerNotifications(session.sub, { unread, pagination }));
  });
}
