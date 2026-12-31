import type { Invoice } from "../../services/admin/invoiceService";
import type { MembershipPackage } from "../../services/sport/SportService";
import InvoiceFormView from "./stepbooking/InvoiceFormView";
import useInvoiceForm from "./useInvoiceForm";

export type BookingInvoiceDraft = {
  resourceId: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  sportType: string;
};

export type MembershipInvoiceDraft = {
  package: MembershipPackage;
  sessions: Array<{ bookingDate: string; startTime: string; endTime: string }>;
};

export interface InvoiceFormProps {
  initialBooking?: BookingInvoiceDraft | null;
  initialMembership?: MembershipInvoiceDraft | null;
  onClose: () => void;
  onSaved: (invoice: Invoice) => void;
}

export default function InvoiceForm(props: InvoiceFormProps) {
  const model = useInvoiceForm(props);

  return (
    <InvoiceFormView
      initialMembership={props.initialMembership}
      onClose={props.onClose}
      model={model}
    />
  );
}