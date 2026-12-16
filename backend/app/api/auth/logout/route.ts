import { clearSessionCookie } from "@/lib/auth";
import { handle, ok } from "@/lib/http";

export async function POST() {
  return handle(async () => {
    const response = ok({ loggedOut: true });
    clearSessionCookie(response);
    return response;
  });
}
