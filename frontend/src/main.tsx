import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { env } from "@/config/env";

async function enableMocking(): Promise<void> {
  if (!env.useMock) return;

  const { worker } = await import("@/mocks/browser");
  await worker.start({
    onUnhandledFrame: "bypass",
    quiet: true,
  });
}

const root = createRoot(document.getElementById("root")!);

enableMocking()
  .catch((error: unknown) => {
    console.error("Gagal mengaktifkan mock API:", error);
  })
  .finally(() => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });
