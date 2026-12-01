import "@testing-library/jest-dom/vitest";

// jsdom tidak mengimplementasikan scrollTo; ScrollRestoration memanggilnya saat navigasi.
Object.defineProperty(window, "scrollTo", {
  value: () => undefined,
  writable: true,
});
