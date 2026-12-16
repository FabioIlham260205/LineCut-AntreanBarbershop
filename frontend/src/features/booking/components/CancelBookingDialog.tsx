import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface CancelBookingDialogProps {
  open: boolean;
  bookingCode: string;
  isPending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function CancelBookingDialog({
  open,
  bookingCode,
  isPending,
  onConfirm,
  onClose,
}: CancelBookingDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      title="Batalkan antrean?"
      description={`Booking ${bookingCode} akan dibatalkan dan nomor antreanmu dilepas. Tindakan ini tidak bisa diurungkan.`}
      confirmLabel="Ya, batalkan"
      cancelLabel="Tetap menunggu"
      isLoading={isPending}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
