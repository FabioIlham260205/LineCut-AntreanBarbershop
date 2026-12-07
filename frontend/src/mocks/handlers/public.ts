import { delay, http } from "msw";
import { publicMockBarbershop } from "@/mocks/admin-data";
import { MOCK_DELAY, ok } from "./shared";

export const publicHandlers = [
  http.get("/api/barbershop", async () => {
    await delay(MOCK_DELAY);
    return ok(publicMockBarbershop());
  }),
];
