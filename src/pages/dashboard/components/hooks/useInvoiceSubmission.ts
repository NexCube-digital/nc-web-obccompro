import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  invoiceService,
  toPricingPaymentMethod,
  type Invoice,
  type InvoicePaymentMethod,
  type PriceBreakdownItem,
} from "../../services/admin/invoiceService";

export const SERVICE_FEE_ITEM = "Biaya layanan";
export const DISCOUNT_ITEM = "Diskon";

export function generateInvoiceNumber() {
  const now = new Date();
  return `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getTime()).slice(-6)}`;
}

type UseInvoiceSubmissionOptions = {
  invoiceNumber: string;
  setInvoiceNumber: (value: string) => void;
  visibleFormSteps: { id: number }[];
  validateStep: (step: number) => boolean;
  setActiveStep: (step: number) => void;
  clientName: string;
  clientEmail: string;
  phone: string;
  contactId: string;
  setAmount: (value: number) => void;
  serviceFee: number;
  setServiceFee: (value: number) => void;
  discountAmount: number;
  setDiscountAmount: (value: number) => void;
  items: PriceBreakdownItem[];
  setItems: Dispatch<SetStateAction<PriceBreakdownItem[]>>;
  service: string;
  description: string;
  issueDate: string;
  dueDate: string;
  resourceId: string;
  startTime: string;
  endTime: string;
  selectedSportType: string;
  selectedFacilityName?: string;
  paymentMethod: InvoicePaymentMethod | "";
  membershipSessions?: Array<{ bookingDate: string; startTime: string; endTime: string }>;
  membershipPackage?: {
    id: string;
    name: string;
    memberPrice: number;
    sportType: string | null;
    dayOption?: "no_preference" | "weekday" | "weekend";
    equipmentOption?: string;
    startTime?: string | null;
    endTime?: string | null;
    totalSessions?: number;
    validityDays?: number;
  } | null;
  membershipAmount?: number;
  onSaved: (invoice: Invoice) => void;
};

export default function useInvoiceSubmission({
  invoiceNumber,
  setInvoiceNumber,
  visibleFormSteps,
  validateStep,
  setActiveStep,
  clientName,
  clientEmail,
  phone,
  contactId,
  setAmount,
  serviceFee,
  setServiceFee,
  discountAmount,
  setDiscountAmount,
  items,
  setItems,
  service,
  description,
  issueDate,
  dueDate,
  resourceId,
  startTime,
  endTime,
  selectedSportType,
  selectedFacilityName,
  paymentMethod,
  membershipSessions,
  membershipPackage,
  membershipAmount,
  onSaved,
}: UseInvoiceSubmissionOptions) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (membershipSessions && membershipPackage) return;
    if (!resourceId || !issueDate || !startTime || !endTime || !selectedSportType)
      return;

    let active = true;
    const pricingPaymentMethod = paymentMethod
      ? toPricingPaymentMethod(paymentMethod)
      : undefined;
    invoiceService
      .previewBookingPrice({
        resourceId,
        bookingDate: issueDate,
        startTime,
        endTime,
        sportType: selectedSportType,
        ...(paymentMethod
          ? { paymentChannel: paymentMethod }
          : {}),
        ...(pricingPaymentMethod ? { paymentMethod: pricingPaymentMethod } : {}),
      })
      .then((price) => {
        if (!active) return;
        setAmount(price.totalPrice);
        setServiceFee(price.adminFee);
        setDiscountAmount(price.discountAmount);
        setItems([
          {
            name: `${selectedFacilityName ?? "Lapangan"} - ${issueDate} (${startTime}-${endTime})`,
            price: price.basePrice,
            quantity: 1,
            subtotal: price.basePrice,
          },
        ]);
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(
            error instanceof Error ? error.message : "Harga booking gagal dihitung.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [
    resourceId,
    issueDate,
    startTime,
    endTime,
    selectedSportType,
    selectedFacilityName,
    paymentMethod,
    setAmount,
    setServiceFee,
    setDiscountAmount,
    setItems,
  ]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    for (const step of visibleFormSteps.map((item) => item.id)) {
      if (!validateStep(step)) {
        setActiveStep(step);
        return;
      }
    }
    if (!paymentMethod) return;

    const finalInvoiceNumber = invoiceNumber.trim() || generateInvoiceNumber();
    setInvoiceNumber(finalInvoiceNumber);

    const breakdown: PriceBreakdownItem[] = items.map((item) => ({
      name: item.name.trim(),
      price: item.price,
      quantity: item.quantity,
      subtotal: item.price * item.quantity,
    }));
    if (membershipPackage) {
      breakdown.unshift({
        name: membershipPackage.name,
        price: membershipPackage.memberPrice,
        quantity: 1,
        subtotal: membershipPackage.memberPrice,
      });
    }
    if (discountAmount > 0) {
      breakdown.push({
        name: DISCOUNT_ITEM,
        price: -discountAmount,
        quantity: 1,
        subtotal: -discountAmount,
      });
    }
    if (serviceFee > 0) {
      breakdown.push({
        name: SERVICE_FEE_ITEM,
        price: serviceFee,
        quantity: 1,
        subtotal: serviceFee,
      });
    }
    const savedBreakdown = breakdown.length ? breakdown : null;

    setSaving(true);
    try {
      let booking;
      if (membershipSessions && membershipPackage) {
        const checkout = await invoiceService.createMembershipCheckout({
          items: membershipSessions.map((session) => ({
            resourceId,
            bookingDate: session.bookingDate,
            startTime: session.startTime,
            endTime: session.endTime,
            sportType: membershipPackage.sportType ?? selectedSportType,
            bookingType: "regular",
          })),
          paymentChannel: paymentMethod as InvoicePaymentMethod,
          invoiceCheckout: true,
          invoiceAmount: membershipAmount ?? membershipPackage.memberPrice,
          invoiceLabel: `${membershipPackage.name} - ${membershipSessions.length} sesi`.slice(0, 64),
          guestName: clientName.trim(),
          guestEmail: clientEmail.trim(),
          guestPhone: phone.trim() || undefined,
          notes: `Invoice membership ${membershipPackage.name} ${finalInvoiceNumber}\n[MEMBERSHIP_PACKAGE]${JSON.stringify({
            id: membershipPackage.id,
            name: membershipPackage.name,
            dayOption: membershipPackage.dayOption ?? "no_preference",
            startTime: membershipPackage.startTime ?? null,
            endTime: membershipPackage.endTime ?? null,
            equipmentOption: membershipPackage.equipmentOption ?? "no_preference",
            totalSessions: membershipPackage.totalSessions ?? membershipSessions.length,
            validityDays: membershipPackage.validityDays ?? null,
          })}[/MEMBERSHIP_PACKAGE]`,
        });
        const bookingId = checkout.bookingIds[0];
        if (!bookingId) throw new Error("Booking sesi membership tidak berhasil dibuat.");
        booking = {
          bookingId,
          status: "unpaid",
          totalPrice: checkout.totalAmount,
          totalPriceFormatted: checkout.totalAmountFormatted,
          payment: checkout.payment,
          holdExpiresAt: checkout.holdExpiresAt,
          message: "Seluruh sesi membership berhasil dipesan.",
        };
      } else {
        booking = await invoiceService.createBooking({
          resourceId,
          bookingDate: issueDate,
          startTime,
          endTime,
          sportType: selectedSportType,
          bookingType: "regular",
          paymentChannel: paymentMethod as InvoicePaymentMethod,
          allowPastSlot: false,
          invoiceCheckout: true,
          guestName: clientName.trim(),
          guestEmail: clientEmail.trim(),
          guestPhone: phone.trim() || undefined,
          notes: `Invoice ${finalInvoiceNumber} untuk ${clientName} (${clientEmail})${phone ? `, ${phone}` : ""}`,
          returnUrl: `${window.location.origin}/invoice-payment/finalizing`,
        });
      }
      void queryClient.invalidateQueries({ queryKey: ["sport-booking-day"] });
      void queryClient.invalidateQueries({ queryKey: ["invoice-membership-calendar"] });
      void queryClient.invalidateQueries({ queryKey: ["invoice-membership-availability"] });
      void queryClient.invalidateQueries({ queryKey: ["invoice-facility-calendar"] });
      void queryClient.invalidateQueries({ queryKey: ["invoice-facility-availability"] });
      if (booking.payment && "unavailable" in booking.payment) {
        throw new Error(booking.payment.message);
      }

      const bookingDescription = membershipPackage
        ? `${membershipPackage.name} - ${membershipSessions?.length ?? 0} sesi`
        : `${selectedFacilityName ?? "Lapangan"} - ${issueDate} (${startTime}-${endTime})`;
      const membershipDescription = membershipPackage
        ? [
            `Paket membership: ${membershipPackage.name}`,
            ...(membershipSessions ?? []).map((session, index) =>
              `Sesi ${index + 1}: ${session.bookingDate} · ${session.startTime}-${session.endTime}`,
            ),
          ].join("\n")
        : null;
      const saved = await invoiceService.createInvoice({
        invoiceNumber: finalInvoiceNumber,
        contactId: contactId || null,
        bookingId: booking.bookingId,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        phone,
        amount: membershipAmount ?? membershipPackage?.memberPrice ?? booking.totalPrice,
        status: "sent",
        paymentMethod: paymentMethod as InvoicePaymentMethod,
        service: selectedFacilityName || service || "Booking lapangan",
        description: description || membershipDescription,
        priceBreakdown: savedBreakdown ?? [
          {
            name: bookingDescription,
            price: membershipPackage?.memberPrice ?? booking.totalPrice,
            quantity: 1,
            subtotal: membershipPackage?.memberPrice ?? booking.totalPrice,
          },
        ],
        issueDate: issueDate || null,
        dueDate: dueDate || null,
      });
      onSaved(saved);

      if (paymentMethod === "cod") {
        toast.success("Booking COD berhasil dikonfirmasi.");
        navigate(
          `/invoice-payment/success?bookingId=${encodeURIComponent(booking.bookingId)}`,
          { replace: true },
        );
      } else if (
        paymentMethod === "credit_card" ||
        (booking.payment && "cardPayment" in booking.payment)
      ) {
        navigate(
          `/invoice-payment/card?bookingId=${encodeURIComponent(booking.bookingId)}`,
          { replace: true },
        );
      } else if (booking.payment && "redirectUrl" in booking.payment) {
        window.location.assign(booking.payment.redirectUrl);
      } else {
        navigate(
          `/invoice-payment/finalizing?bookingId=${encodeURIComponent(booking.bookingId)}`,
          { replace: true },
        );
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal menyimpan invoice.",
      );
    } finally {
      setSaving(false);
    }
  };

  return { saving, handleSubmit };
}
