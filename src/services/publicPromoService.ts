import apiClient from "./api";

export interface PublicPromo {
	id: string;
	code: string;
	name: string;
	description: string | null;
	discountType: "percentage" | "fixed";
	discountValue: number;
	maxDiscount: number | null;
	startDate: string;
	endDate: string;
	bannerUrl: string | null;
	tenant: { name: string; slug: string } | null;
}

interface ApiSuccess<T> {
	data: T;
}

export async function getPublicPromos(signal?: AbortSignal): Promise<PublicPromo[]> {
	const response = await apiClient.get<ApiSuccess<PublicPromo[]>>("/public/promos", {
		signal,
	});
	return response.data.data;
}
