import { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy, Download } from "lucide-react";
import type { DirectPaymentInfo } from "../../../../../services/paymentService";
import downloadQrImage from "../../../../../utils/downloadQrImage";

export interface PaymentBookingItem {
  id: string;
  facilityName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
}

interface PaymentInstructionCardProps {
  info: DirectPaymentInfo | null;
  totalLabel: string;
  channelLabel: string;
  bookings?: PaymentBookingItem[];
  showPaymentInstructions?: boolean;
  onCheckStatus: () => void;
}

const FONT_MONTSERRAT = "font-['Montserrat',sans-serif]";

const CHANNEL_LABEL: Record<DirectPaymentInfo["channel"], string> = {
  qris: "QRIS",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  bca_va: "BCA Virtual Account",
  bni_va: "BNI Virtual Account",
  bri_va: "BRI Virtual Account",
  mandiri_va: "Mandiri Virtual Account",
  permata_va: "Permata Virtual Account",
  alfamart: "Alfamart",
  indomaret: "Indomaret",
};

// Sisa waktu pembayaran (format JJ:MM:DD)
function useCountdown(expiryTime?: string) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (!expiryTime) return;
    // Midtrans mengirim waktu WIB tanpa zona: "2026-10-19 18:33:00"
    const target = new Date(expiryTime.replace(" ", "T") + "+07:00").getTime();
    const tick = () => setRemaining(Math.max(target - Date.now(), 0));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiryTime]);

  if (remaining === null) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  const totalSeconds = Math.floor(remaining / 1000);
  return `${pad(Math.floor(totalSeconds / 3600))}:${pad(Math.floor((totalSeconds % 3600) / 60))}:${pad(totalSeconds % 60)}`;
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard tidak tersedia, abaikan */
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-[#D4D4D4] px-3 py-2">
      <div className="min-w-0">
        <p className="font-heading text-[10px] text-[#6F6B6E]">{label}</p>
        <p
          className={`${FONT_MONTSERRAT} break-all text-base font-bold text-[#121212]`}
        >
          {value}
        </p>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className="flex h-8 shrink-0 items-center gap-1 rounded-md bg-[#E6F0E0] px-2 font-heading text-xs font-bold text-[#404F14] cursor-pointer"
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? "Tersalin" : "Salin"}
      </button>
    </div>
  );
}

function PaymentInstructionCard({
  info,
  totalLabel,
  channelLabel,
  bookings = [],
  showPaymentInstructions = false,
  onCheckStatus,
}: PaymentInstructionCardProps) {
  const countdown = useCountdown(info?.expiryTime);
  const [instructionsExpanded, setInstructionsExpanded] = useState(false);
  const normalizedChannel = channelLabel.toLowerCase().replaceAll("_", " ");
  const channelName = info ? CHANNEL_LABEL[info.channel] : channelLabel;
  const paymentInstructions = info?.qrUrl || info?.channel === "qris" || normalizedChannel.includes("qris")
    ? [
        "Buka aplikasi mobile banking atau e-wallet yang mendukung QRIS.",
        "Pilih menu Scan atau QRIS, lalu pindai kode QR yang tampil.",
        "Pastikan nominal pembayaran sesuai dan konfirmasi transaksi.",
      ]
    : info?.channel === "gopay" || info?.channel === "shopeepay" || info?.deeplinkUrl
      || normalizedChannel.includes("gopay") || normalizedChannel.includes("shopeepay")
      ? [
          `Buka aplikasi ${channelName} jika tombol tersedia.`,
          "Periksa detail dan nominal pembayaran di aplikasi.",
          "Konfirmasi pembayaran, lalu kembali ke halaman ini.",
        ]
      : info?.billerCode && info.billKey
        ? [
            "Buka kanal pembayaran Bank Mandiri dan pilih menu Multipayment.",
            `Masukkan kode biller ${info.billerCode} dan bill key ${info.billKey}.`,
            "Periksa nominal tagihan, lalu konfirmasi pembayaran.",
          ]
        : info?.vaNumber || info?.channel?.endsWith("_va") || normalizedChannel.includes("virtual account")
          ? [
              `Salin nomor ${info?.bankName ?? "Virtual Account"} di atas.`,
              "Buka mobile banking atau ATM, lalu pilih menu Virtual Account.",
              "Masukkan nomor VA, pastikan nominalnya sesuai, lalu selesaikan pembayaran.",
            ]
          : info?.paymentCode || normalizedChannel.includes("alfamart") || normalizedChannel.includes("indomaret")
            ? [
                `Tunjukkan kode pembayaran kepada kasir ${info?.storeName ?? "gerai"}.`,
                "Pastikan nominal tagihan sesuai sebelum membayar.",
                "Simpan bukti pembayaran dan kembali ke halaman ini.",
              ]
            : normalizedChannel.includes("kartu") || normalizedChannel.includes("credit card")
              ? [
                  "Ikuti proses verifikasi kartu yang ditampilkan oleh penyedia pembayaran.",
                  "Pastikan transaksi berhasil dan jangan menutup halaman sebelum proses selesai.",
                  "Kembali ke halaman ini untuk memeriksa status pembayaran.",
                ]
              : [
                  "Ikuti instruksi pada aplikasi atau halaman pembayaran yang digunakan.",
                  "Pastikan nominal pembayaran sesuai sebelum mengonfirmasi transaksi.",
                  "Setelah membayar, kembali ke halaman ini untuk memeriksa status.",
                ];

  return (
    <section className="rounded-2xl border border-[#D4D4D4] bg-white p-5">
      <h1 className={`${FONT_MONTSERRAT} text-lg font-bold text-[#343133]`}>
        Menunggu pembayaran
      </h1>
      <p className="mt-0.5 font-heading text-xs text-[#6F6B6E]">
        {channelLabel ||
          (info ? CHANNEL_LABEL[info.channel] : "Pembayaran online")}
      </p>
      {bookings.length > 0 && (
        <section className="mt-3 rounded-lg border border-[#D4D4D4] bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-[#E5E5E5] px-3 py-2">
            <h2 className="font-heading text-xs font-bold text-[#121212]">
              Detail booking
            </h2>
            {bookings.length > 1 && (
              <span className="rounded-full bg-[#E6F0E0] px-2 py-1 text-[10px] font-bold text-[#404F14]">
                {bookings.length} booking
              </span>
            )}
          </div>
          <div className="max-h-36 space-y-2 overflow-y-auto p-3">
            {bookings.map((booking, index) => (
              <div
                key={booking.id}
                className="rounded-lg bg-[#FDFCF7] px-3 py-2"
              >
                <p className="font-heading text-[11px] font-bold text-[#121212]">
                  {bookings.length > 1 ? `${index + 1}. ` : ""}
                  {booking.facilityName}
                </p>
                <div className="mt-1 flex items-center justify-between gap-3 font-heading text-[10px] text-[#6F6B6E]">
                  <span>{booking.bookingDate}</span>
                  <span className="shrink-0 font-bold text-[#404F14]">
                    {booking.startTime} - {booking.endTime}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      <div className="mt-4 flex items-center justify-between rounded-lg bg-[#E6F0E0] px-3 py-2">
        <span className="font-heading text-xs text-[#404F14]">
          Total pembayaran
        </span>
        <span className={`${FONT_MONTSERRAT} text-lg font-bold text-[#404F14]`}>
          {totalLabel}
        </span>
      </div>

      {countdown && (
        <p className="mt-3 text-center font-heading text-xs text-[#C00000]">
          Selesaikan sebelum <span className="font-bold">{countdown}</span>
        </p>
      )}

      {!info && (
        <p className="mt-4 rounded-lg bg-[#F5FAF0] px-3 py-3 font-heading text-xs leading-5 text-[#404F14]">
          Pembayaran sedang menunggu konfirmasi dari Midtrans. Status booking
          akan diperbarui otomatis.
        </p>
      )}

      {info && (
        <div className="mt-4 space-y-3">
          {/* QRIS / GoPay: tampilkan kode QR */}
          {info.qrUrl && (
            <div className="flex flex-col items-center gap-2">
              <img
                src={info.qrUrl}
                alt="Kode QR pembayaran"
                className="h-56 w-56 rounded-lg border border-[#D4D4D4] object-contain"
              />
              <p className="font-heading text-xs text-[#6F6B6E]">
                Pindai QR untuk membayar
              </p>
              {info.channel === "qris" && (
                <button
                  type="button"
                  onClick={() => {
                    if (info.qrUrl) void downloadQrImage(info.qrUrl, "kode-pembayaran-qris.png");
                  }}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D4D4D4] px-3 font-heading text-xs font-bold text-[#404F14] transition-colors hover:bg-[#F5FAF3]"
                >
                  <Download size={15} /> Unduh gambar QR
                </button>
              )}
            </div>
          )}

          {/* E-wallet: buka aplikasi (khusus HP) */}
          {info.deeplinkUrl && (
            <a
              href={info.deeplinkUrl}
              className="flex h-10 w-full items-center justify-center rounded-lg border-2 border-[#404F14] font-heading text-xs font-bold text-[#404F14]"
            >
              Buka aplikasi {CHANNEL_LABEL[info.channel]}
            </a>
          )}

          {/* Virtual Account */}
          {info.vaNumber && (
            <CopyRow
              label={`Virtual Account ${info.bankName ?? ""}`}
              value={info.vaNumber}
            />
          )}

          {/* Mandiri (echannel) */}
          {info.billerCode && (
            <CopyRow label="Kode biller" value={info.billerCode} />
          )}
          {info.billKey && <CopyRow label="Bill key" value={info.billKey} />}

          {/* Alfamart / Indomaret */}
          {info.paymentCode && (
            <CopyRow
              label={`Kode bayar ${info.storeName ?? ""}`}
              value={info.paymentCode}
            />
          )}
        </div>
      )}

      {showPaymentInstructions && (
        <section className="mt-4 rounded-lg border border-[#D4D4D4]">
          <button
            type="button"
            aria-expanded={instructionsExpanded}
            aria-controls="membership-payment-instructions"
            onClick={() => setInstructionsExpanded((current) => !current)}
            className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left font-heading text-xs font-bold text-[#404F14]"
          >
            Tata cara pembayaran
            <span className="flex shrink-0 items-center gap-1">
              {instructionsExpanded ? "Sembunyikan" : "Lihat selengkapnya"}
              {instructionsExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </span>
          </button>
          {instructionsExpanded && (
            <ol id="membership-payment-instructions" className="space-y-2 border-t border-[#E5E5E5] px-4 py-3 font-heading text-xs leading-5 text-[#6F6B6E]">
              {paymentInstructions.map((instruction, index) => (
                <li key={instruction} className="flex gap-2">
                  <span className="font-bold text-[#404F14]">{index + 1}.</span>
                  <span>{instruction}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={onCheckStatus}
        className="mt-5 h-10 w-full rounded-lg bg-[#CDF178] font-heading text-xs font-bold text-[#404F14] transition-colors hover:bg-[#9AAD3E] cursor-pointer"
      >
        Periksa status pembayaran
      </button>
    </section>
  );
}

export default PaymentInstructionCard;
