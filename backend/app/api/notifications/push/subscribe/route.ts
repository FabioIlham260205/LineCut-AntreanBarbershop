import { requireCustomer } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { pushSubscriptionSchema, pushUnsubscribeSchema } from "@/lib/validation";
import {
  removePushSubscription,
  savePushSubscription,
} from "@/services/push.service";

export async function POST(request: Request) {
  return handle(async () => {
    const session = await requireCustomer(request);
    const input = pushSubscriptionSchema.parse(await request.json());
    await savePushSubscription(
      session.sub,
      input,
      request.headers.get("user-agent"),
    );
    return ok({ subscribed: true }, 201);
  });
}

export async function DELETE(request: Request) {
  return handle(async () => {
    const session = await requireCustomer(request);
    const input = pushUnsubscribeSchema.parse(await request.json());
    await removePushSubscription(session.sub, input.endpoint);
    return ok({ unsubscribed: true });
  });
}
