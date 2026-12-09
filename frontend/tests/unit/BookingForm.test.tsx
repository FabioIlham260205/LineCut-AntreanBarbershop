import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BookingForm } from "@/features/booking/components/BookingForm";
import { todayInJakarta } from "@/lib/date";

afterEach(cleanup);

describe("BookingForm", () => {
  it("menampilkan error validasi lalu mengirim data yang valid", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<BookingForm onSubmit={onSubmit} isSubmitting={false} />);

    await user.click(screen.getByRole("button", { name: /ambil nomor antrean/i }));

    expect(await screen.findByText("Nama minimal 2 karakter.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/nama lengkap/i), "Budi Santoso");
    await user.type(screen.getByLabelText(/nomor hp/i), "081234567890");

    const tomorrow = todayInJakarta(new Date(Date.now() + 24 * 60 * 60 * 1000));
    fireEvent.change(screen.getByLabelText(/tanggal kunjungan/i), {
      target: { value: tomorrow },
    });
    await user.selectOptions(screen.getByLabelText(/jam kunjungan/i), "10:00");

    await user.click(screen.getByRole("button", { name: /ambil nomor antrean/i }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        customerName: "Budi Santoso",
        phone: "081234567890",
        visitDate: tomorrow,
        timeSlot: "10:00",
      }),
      expect.anything(),
    );
  });
});
