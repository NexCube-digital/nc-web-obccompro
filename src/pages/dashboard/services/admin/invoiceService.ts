import apiClient from "../../../../services/api";

export type PriceBreakdownItem = {
	name: string;
	price: number;
	quantity: number;
	subtotal: number;
};

export type InvoicePaymentMethod = "qris" | "gopay" | "shopeepay" | "ovo" | "dana" | "credit_card" | "bca_va" | "bni_va" | "bri_va" | "mandiri_va" | "permata_va" | "alfamart" | "indomaret" | "cod";

export type PricingPaymentMethod = "bank_transfer" | "credit_card" | "ewallet" | "convenience_store" | "qris" | "other";

export function toPricingPaymentMethod(method: InvoicePaymentMethod): PricingPaymentMethod | undefined {
	if (method === "cod") return undefined;
	if (method === "qris" || method === "credit_card") return method;
	if (["gopay", "shopeepay", "ovo", "dana"].includes(method)) return "ewallet";
	if (["alfamart", "indomaret"].includes(method)) return "convenience_store";
	return "bank_transfer";
}

export type InvoiceContact = {
	id: string;
	name: string;
	email: string;
	phone: string | null;
};

export type Invoice = {
	id: string;
	invoiceNumber: string;
	contactId: string | null;
	bookingId: string | null;
	clientName: string;
	clientEmail: string;
	phone: string | null;
	amount: number;
	status: InvoiceStatus;
	paymentMethod: InvoicePaymentMethod | null;
	service: string | null;
	description: string | null;
	priceBreakdown: PriceBreakdownItem[] | null;
	issueDate: string | null;
	dueDate: string | null;
	paidAt: string | null;
	createdAt: string;
	terms: PaymentTerm[];
	booking?: {
		status: "unpaid" | "dp_paid" | "fully_paid" | "rescheduled" | "completed" | "cancelled" | "expired" | "refund_requested" | "refunded";
		cancellationReason: string | null;
	} | null;
};

export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "expired" | "partial" | "cancelled";

export type InvoiceStatusResult = {
	id: string;
	status: InvoiceStatus;
	paidAt: string | null;
};

export interface AvailabilitySlot {
	startTime: string;
	endTime: string;
	available: boolean;
	price: number | null;
	priceFormatted: string | null;
}

export interface FacilityAvailability {
	resourceId: string;
	resourceName: string;
	date: string;
	slotMinutes: number;
	operatingHours: { openTime: string; closeTime: string } | null;
	slots: AvailabilitySlot[];
}

export interface FacilityCalendarDate {
	date: string;
	status: "available" | "partial" | "full" | "closed" | "maintenance";
	availableCount: number;
	totalCount: number;
	hasBookings: boolean;
}

export interface FacilityCalendar {
	resourceId: string;
	from: string;
	to: string;
	dates: FacilityCalendarDate[];
}

export interface BookingPricePreview {
	basePrice: number;
	discountAmount: number;
	adminFee: number;
	totalPrice: number;
	durationMinutes: number;
	breakdown: Array<{ tierName: string; minutes: number; subtotal: number }>;
	feeRule: {
		feeType: "percent" | "flat" | "percent_plus_flat";
		value: number;
		flatAmount: number;
	} | null;
}

export type PaymentLink = {
	token: string;
	redirectUrl: string;
	invoiceNumber: string;
	amount: number;
};

export type PaymentTerm = {
	id: string;
	invoiceId: string;
	termNumber: number;
	amount: number;
	dueDate: string | null;
	paidAt: string | null;
	paymentMethod: string | null;
	notes: string | null;
};

export interface InvoiceBookingResult {
	bookingId: string;
	status: string;
	totalPrice: number;
	totalPriceFormatted: string;
	payment:
		| { token: string; redirectUrl: string }
		| { cardPayment: true }
		| { chargeResponse: Record<string, unknown> }
		| { unavailable: true; message: string }
		| null;
	holdExpiresAt: string | null;
	message: string;
}

export interface InvoiceMembershipCheckoutResult {
	bookingIds: string[];
	totalAmount: number;
	totalAmountFormatted: string;
	payment: InvoiceBookingResult["payment"];
	holdExpiresAt: string;
};

export interface InvoiceBookingDetails {
	id: string;
	status: string;
	bookingDate: string;
	startTime: string;
	endTime: string;
	durationMinutes: number;
	sportType: string;
	resource: { id: string; name: string; slug: string; resourceType: string };
	pricing: { basePrice: number; discountAmount: number; adminFee: number; totalPrice: number };
	payments: Array<{
		id: string;
		midtransOrderId: string | null;
		method: string | null;
		amount: number;
		status: string;
		paymentDetails: Record<string, unknown> | null;
		paidAt: string | null;
		redirectUrl: string | null;
		expiredAt: string | null;
	}>;
	lockedUntil: string | null;
	paidAt: string | null;
	notes: string | null;
}

export interface InvoiceCardChargeResult {
	transactionStatus: string;
	redirectUrl: string | null;
}

interface ApiSuccess<T> {
	data: T;
}

export const invoiceService = {
	async getContacts(): Promise<InvoiceContact[]> {
		const response = await apiClient.get<ApiSuccess<InvoiceContact[]>>("/admin/contacts");
		return response.data.data;
	},

	async getFacilityAvailability(resourceId: string, date: string, sportType?: string, includePrices = true, signal?: AbortSignal): Promise<FacilityAvailability> {
		const response = await apiClient.get<ApiSuccess<FacilityAvailability>>("/sports/availability", {
			params: { resourceId, date, ...(sportType ? { sportType } : {}), ...(includePrices ? {} : { includePrices: false }) },
			signal,
		});
		return response.data.data;
	},

	async getFacilityCalendar(resourceId: string, from: string, to: string, signal?: AbortSignal): Promise<FacilityCalendar> {
		const response = await apiClient.get<ApiSuccess<FacilityCalendar>>("/sports/availability/calendar", {
			params: { resourceId, from, to },
			signal,
		});
		return response.data.data;
	},

	async previewBookingPrice(payload: {
		resourceId: string;
		bookingDate: string;
		startTime: string;
		endTime: string;
		sportType: string;
		paymentChannel?: InvoicePaymentMethod;
		paymentMethod?: "bank_transfer" | "credit_card" | "ewallet" | "convenience_store" | "qris" | "other";
	}): Promise<BookingPricePreview> {
		const response = await apiClient.post<ApiSuccess<BookingPricePreview>>("/sports/pricing/calculate", payload);
		return response.data.data;
	},

	async createBooking(payload: {
		resourceId: string;
		bookingDate: string;
		startTime: string;
		endTime: string;
		sportType: string;
		bookingType: "regular";
		paymentChannel: InvoicePaymentMethod;
		allowPastSlot: false;
		invoiceCheckout: true;
		guestName: string;
		guestEmail: string;
		guestPhone?: string;
		notes: string;
		returnUrl: string;
	}): Promise<InvoiceBookingResult> {
		const response = await apiClient.post<ApiSuccess<InvoiceBookingResult>>("/sports/bookings", payload);
		return response.data.data;
	},
	async createMembershipCheckout(payload: {
		items: Array<{
			resourceId: string;
			bookingDate: string;
			startTime: string;
			endTime: string;
			sportType: string;
			bookingType: "regular";
		}>;
		paymentChannel: InvoicePaymentMethod;
		invoiceCheckout: true;
		invoiceAmount: number;
		invoiceLabel: string;
		guestName: string;
		guestEmail: string;
		guestPhone?: string;
		notes: string;
	}): Promise<InvoiceMembershipCheckoutResult> {
		const response = await apiClient.post<ApiSuccess<InvoiceMembershipCheckoutResult>>("/sports/bookings/checkout-cart", payload);
		return response.data.data;
	},

	async getBookingDetails(id: string, signal?: AbortSignal): Promise<InvoiceBookingDetails> {
		const response = await apiClient.get<ApiSuccess<InvoiceBookingDetails>>(`/sports/bookings/${id}`, { signal });
		return response.data.data;
	},

	async chargeBookingByCreditCard(id: string, tokenId: string, retry = false): Promise<InvoiceCardChargeResult> {
		const response = await apiClient.post<ApiSuccess<InvoiceCardChargeResult>>(`/sports/bookings/${id}/credit-card`, { tokenId, retry });
		return response.data.data;
	},

	async getInvoiceList(): Promise<Invoice[]> {
		const response = await apiClient.get<ApiSuccess<Invoice[]>>("/admin/compro-invoices");
		return response.data.data;
	},

	async getInvoiceById(id: string): Promise<Invoice> {
		const response = await apiClient.get<ApiSuccess<Invoice>>(`/admin/compro-invoices/${id}`);
		return response.data.data;
	},

	async getPaymentTerms(id: string): Promise<PaymentTerm[]> {
		const invoice = await this.getInvoiceById(id);
		return invoice.terms;
	},

	async payInvoiceTerm(id: string, payload: { termId?: string; termNumber?: number; paymentMethod?: string; paidAt?: string; notes?: string }): Promise<Invoice> {
		const response = await apiClient.post<ApiSuccess<Invoice>>(`/admin/compro-invoices/${id}/pay-term`, payload);
		return response.data.data;
	},

	async createInvoice(payload: {
		invoiceNumber: string;
		bookingId?: string | null;
		contactId?: string | null;
		clientName: string;
		clientEmail: string;
		phone?: string | null;
		amount: number;
		status?: InvoiceStatus;
		paymentMethod?: InvoicePaymentMethod | null;
		service?: string | null;
		description?: string | null;
		priceBreakdown?: PriceBreakdownItem[] | null;
		issueDate?: string | null;
		dueDate?: string | null;
	}): Promise<Invoice> {
		const response = await apiClient.post<ApiSuccess<Invoice>>("/admin/compro-invoices", payload);
		return response.data.data;
	},

	async updateInvoice(id: string, payload: Partial<Pick<Invoice, "clientName" | "clientEmail" | "phone" | "amount" | "status" | "paymentMethod" | "service" | "description" | "priceBreakdown" | "issueDate" | "dueDate" | "paidAt">>): Promise<Invoice> {
		const response = await apiClient.put<ApiSuccess<Invoice>>(`/admin/compro-invoices/${id}`, payload);
		return response.data.data;
	},

	async createPaymentLink(id: string): Promise<PaymentLink> {
		const response = await apiClient.post<ApiSuccess<PaymentLink>>(`/admin/compro-invoices/${id}/payment-link`);
		return response.data.data;
	},

	async updateInvoiceStatus(id: string, status: InvoiceStatus): Promise<InvoiceStatusResult> {
		const response = await apiClient.patch<ApiSuccess<InvoiceStatusResult>>(`/admin/compro-invoices/${id}/status`, { status });
		return response.data.data;
	},

	async deleteInvoice(id: string): Promise<void> {
		await apiClient.delete(`/admin/compro-invoices/${id}`);
	},
};
