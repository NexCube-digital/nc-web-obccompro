import apiClient from "../../../../services/api";
import { getPaginated, type ApiSuccess, type ListParams } from "./sportServiceUtils";
import type {
	AdminBookingCustomer,
	AdminFullDayBookingResult,
	BookingCalendarItem,
	BookingStatus,
	Paginated,
	SportBooking,
	SportBookingDetails,
	SportType,
} from "./sportTypes";

export const sportBookingService = {
	async searchAdminCustomers(search: string): Promise<AdminBookingCustomer[]> {
		const response = await apiClient.get<ApiSuccess<{ items: AdminBookingCustomer[] }>>("/admin/customers", {
			params: { search, status: "active", limit: 10 },
		});
		return response.data.data.items;
	},
	async createAdminFullDayBooking(input: {
		resourceId: string;
		bookingDate: string;
		startTime: string;
		endTime: string;
		sportType: SportType;
		customerId?: string;
		guestName?: string;
		guestEmail?: string;
		guestPhone?: string;
	}): Promise<AdminFullDayBookingResult> {
		const response = await apiClient.post<ApiSuccess<AdminFullDayBookingResult>>("/sports/bookings", {
			...input,
			fullDayAdmin: true,
			bookingType: "regular",
		});
		return response.data.data;
	},
	getBookings(params: ListParams & { status?: BookingStatus }): Promise<Paginated<SportBooking>> {
		return getPaginated("/admin/bookings", params);
	},
	async getBookingsByInvoiceNumber(invoiceNumber: string): Promise<SportBooking[]> {
		const limit = 100;
		const params = { limit, search: invoiceNumber };
		const firstPage = await getPaginated<SportBooking>("/admin/bookings", { ...params, page: 1 });
		const remainingPages = await Promise.all(
			Array.from({ length: Math.max(0, firstPage.meta.totalPages - 1) }, (_, index) =>
				getPaginated<SportBooking>("/admin/bookings", { ...params, page: index + 2 }),
			),
		);
		return [firstPage, ...remainingPages]
			.flatMap((page) => page.data)
			.filter((booking) => booking.notes?.includes(invoiceNumber));
	},
	getBookingCalendar(date: string): Promise<BookingCalendarItem[]> {
		return apiClient.get<ApiSuccess<BookingCalendarItem[]>>("/admin/bookings/calendar", { params: { date } })
			.then((response) => response.data.data);
	},
	getBookingDetails(id: string): Promise<SportBookingDetails> {
		return apiClient.get<ApiSuccess<SportBookingDetails>>(`/admin/bookings/${id}`).then((response) => response.data.data);
	},
	rescheduleBooking(id: string, input: { bookingDate: string; startTime: string; endTime: string; reason?: string }): Promise<{ bookingId: string; invoiceNumber: string | null; message: string }> {
		return apiClient.patch<ApiSuccess<{ bookingId: string; invoiceNumber: string | null; message: string }>>(`/admin/bookings/${id}/reschedule`, input)
			.then((response) => response.data.data);
	},
};