import { delay, http } from "msw";
import { publicMockBarbershop } from "@/mocks/admin-data";
import { mockPublicBarbers, mockServices } from "@/mocks/catalog-data";
import { MOCK_DELAY, ok } from "./shared";

export const publicHandlers = [
  http.get("/api/barbershop", async () => {
    await delay(MOCK_DELAY);
    return ok(publicMockBarbershop());
  }),

  http.get("/api/services", async () => {
    await delay(MOCK_DELAY);
    return ok(mockServices.filter((service) => service.isActive));
  }),

  http.get("/api/barbers", async () => {
    await delay(MOCK_DELAY);
    return ok(mockPublicBarbers);
  }),
];
