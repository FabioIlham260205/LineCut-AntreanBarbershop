import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";

export type PushStatus = {
  supported: boolean;
  permission: NotificationPermission | "unsupported";
  subscribed: boolean;
};

function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const output = new Uint8Array(new ArrayBuffer(rawData.length));

  for (let index = 0; index < rawData.length; index += 1) {
    output[index] = rawData.charCodeAt(index);
  }

  return output;
}

async function getServiceWorkerRegistration(): Promise<ServiceWorkerRegistration> {
  if (!isPushSupported()) {
    throw new Error("Browser ini tidak mendukung notifikasi push.");
  }

  const existing = await navigator.serviceWorker.getRegistration();
  if (!existing) {
    throw new Error("Service worker belum aktif. Muat ulang halaman lalu coba lagi.");
  }

  return navigator.serviceWorker.ready;
}

function subscriptionPayload(subscription: PushSubscription) {
  const keys = subscription.toJSON().keys;
  if (!subscription.endpoint || !keys?.p256dh || !keys.auth) {
    throw new Error("Data langganan push dari browser tidak lengkap.");
  }

  return {
    endpoint: subscription.endpoint,
    keys: { p256dh: keys.p256dh, auth: keys.auth },
  };
}

export async function getPushStatus(): Promise<PushStatus> {
  if (!isPushSupported()) {
    return { supported: false, permission: "unsupported", subscribed: false };
  }

  const permission = Notification.permission;
  if (permission !== "granted") {
    return { supported: true, permission, subscribed: false };
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = registration
      ? await registration.pushManager.getSubscription()
      : null;
    return { supported: true, permission, subscribed: subscription !== null };
  } catch {
    return { supported: true, permission, subscribed: false };
  }
}

export async function enablePushNotifications(): Promise<void> {
  if (!isPushSupported()) {
    throw new Error("Browser ini tidak mendukung notifikasi push.");
  }
  if (!window.isSecureContext) {
    throw new Error("Notifikasi push memerlukan HTTPS atau localhost.");
  }

  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();
  if (permission === "denied") {
    throw new Error(
      "Izin notifikasi diblokir. Buka pengaturan situs untuk mengizinkan notifikasi.",
    );
  }
  if (permission !== "granted") {
    throw new Error("Izin notifikasi belum diberikan.");
  }

  const response = await api.get<{ publicKey: string }>(endpoints.push.key);
  const registration = await getServiceWorkerRegistration();
  const existing = await registration.pushManager.getSubscription();
  if (existing) {
    await existing.unsubscribe();
  }

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(response.data.publicKey),
  });

  try {
    await api.post(endpoints.push.subscribe, subscriptionPayload(subscription));
  } catch (error) {
    await subscription.unsubscribe().catch(() => undefined);
    throw error;
  }
}

export async function disablePushNotifications(): Promise<void> {
  if (!isPushSupported()) return;

  const registration = await getServiceWorkerRegistration();
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;

  let requestError: unknown;
  try {
    await api.delete(endpoints.push.subscribe, {
      data: { endpoint: subscription.endpoint },
    });
  } catch (error) {
    requestError = error;
  }

  await subscription.unsubscribe();
  if (requestError) throw requestError;
}

export async function detachPushSubscription(): Promise<void> {
  if (!isPushSupported()) return;

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = registration
      ? await registration.pushManager.getSubscription()
      : null;
    if (!subscription) return;

    try {
      await api.delete(endpoints.push.subscribe, {
        data: { endpoint: subscription.endpoint },
      });
    } catch {
      // best effort: server akan menghapus endpoint ini saat push berikutnya gagal (410)
    }
    await subscription.unsubscribe();
  } catch {
    // best effort saat logout
  }
}
