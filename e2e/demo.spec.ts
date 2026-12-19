import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test("Demo LineCut: login, booking, laporan, ekspor, error ramah", async ({ page }, testInfo) => {
  const admin = page;
  const customer = await page.context().newPage();

  await test.step("1. Login admin", async () => {
    await admin.goto("/admin/login", { waitUntil: "networkidle" });
    await expect(admin.getByRole("heading", { name: "Masuk ke Konsol Admin" })).toBeVisible();
    await admin.waitForTimeout(700);

    await admin.locator('input[type="email"]').fill("andi.admin@linecut.id");
    await admin.locator('input[type="password"]').fill("Admin123!");
    await admin.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(admin).toHaveURL(/\/admin$/);
    await expect(admin.getByRole("heading", { name: "Ringkasan Operasional" })).toBeVisible();
    await admin.waitForTimeout(700);
  });

  await test.step("2. Alur utama: booking customer", async () => {
    await customer.bringToFront();
    await customer.goto("/", { waitUntil: "networkidle" });
    await expect(customer.getByRole("heading", { name: /Potong rapi/ })).toBeVisible();
    await customer.waitForTimeout(700);

    await customer.getByRole("link", { name: "Ambil antrean", exact: true }).click();
    await expect(customer).toHaveURL(/\/booking$/);
    await customer.waitForTimeout(700);

    await customer.getByPlaceholder("Contoh: Budi Santoso").fill("Demo Pelanggan");
    await customer.getByPlaceholder("0812 3456 7890").fill("081234567890");
    const dateInput = customer.locator('input[type="date"]');
    await dateInput.fill((await dateInput.getAttribute("min"))!);

    const slot = customer.locator("form select");
    const choices = (await slot.locator("option").allTextContents())
      .map((text) => text.trim())
      .filter((text) => /^\d{2}:\d{2}$/.test(text) && text !== "10:00");
    expect(choices.length).toBeGreaterThan(0);
    await slot.selectOption({ label: choices[0] });
    await customer.waitForTimeout(700);

    await customer.getByRole("button", { name: "Ambil nomor antrean" }).click();
    await expect(customer).toHaveURL(/\/booking\/[A-Z0-9-]+$/);
    const code = customer.url().split("/").pop()!;
    await customer.waitForTimeout(700);

    await customer
      .getByRole("navigation", { name: "Navigasi utama" })
      .getByRole("link", { name: "Cek Antrean" })
      .click();
    await expect(customer).toHaveURL(/\/queue$/);
    await expect(customer.getByText("Nomor antrean", { exact: true })).toBeVisible();
    await expect(customer.getByText(code, { exact: true })).toBeVisible();
    await customer.waitForTimeout(900);
  });

  await test.step("3. Halaman laporan", async () => {
    await admin.bringToFront();
    await admin
      .getByRole("navigation", { name: "Navigasi konsol" })
      .getByRole("link", { name: "Laporan" })
      .click();
    await expect(admin).toHaveURL(/\/admin\/reports$/);
    await expect(admin.getByRole("heading", { name: "Laporan & Analitik" })).toBeVisible();
    await expect(admin.getByText("Total antrean", { exact: true })).toBeVisible();
    await admin.waitForTimeout(700);

    const dates = admin.locator('input[type="date"]');
    await dates.nth(0).fill(await dates.nth(1).inputValue());
    await expect(admin.getByRole("heading", { name: "Performa per barber" })).toBeVisible();
    await admin.waitForTimeout(700);
  });

  await test.step("4. Ekspor CSV", async () => {
    const [download] = await Promise.all([
      admin.waitForEvent("download"),
      admin.getByRole("button", { name: "Export CSV" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
    const csvPath = testInfo.outputPath("linecut-report.csv");
    await download.saveAs(csvPath);
    expect(readFileSync(csvPath, "utf8")).toContain("Barber,Booking,Walk-in");
    await testInfo.attach("linecut-report.csv", { path: csvPath, contentType: "text/csv" });
    await expect(admin.getByText("Laporan CSV berhasil diunduh.")).toBeVisible();
    await admin.waitForTimeout(700);
  });

  await test.step("5. Kasus error: kata sandi salah", async () => {
    await admin.getByRole("button", { name: "Keluar", exact: true }).click();
    await expect(admin).toHaveURL(/\/admin\/login$/);
    await admin.waitForTimeout(700);

    await admin.locator('input[type="email"]').fill("andi.admin@linecut.id");
    await admin.locator('input[type="password"]').fill("KataSandiSalah123!");
    await admin.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(admin.getByText("Gagal masuk", { exact: true })).toBeVisible();
    await expect(admin.getByText("Email atau kata sandi salah.")).toBeVisible();
    await admin.waitForTimeout(1600);
  });

  // Playwright menyimpan dan melampirkan video tiap halaman otomatis ke Allure.
  await admin.close();
  await customer.close();
});
