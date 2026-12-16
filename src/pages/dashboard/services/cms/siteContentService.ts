import apiClient from "../../../../services/api";

interface ApiSuccess<T> { data: T }

export interface SiteContactContent {
	section: "site-contact";
	email: string;
	whatsapp: string;
	instagram: string;
	tiktok: string;
	address: string;
	maps: string;
}

async function getContent<T>(section: string): Promise<T> {
	const response = await apiClient.get<ApiSuccess<T> | T>("/admin/cms/content", { params: { section } });
	const body = response.data as ApiSuccess<T> | T;
	if (typeof body === "object" && body !== null && "data" in body) {
		return (body as ApiSuccess<T>).data;
	}
	return body as T;
}

async function saveContent<T>(payload: T): Promise<T> {
	const response = await apiClient.put<ApiSuccess<T>>("/admin/cms/content", payload);
	return response.data.data;
}

export const siteContentService = {
	getContact: () => getContent<SiteContactContent>("site-contact"),
	saveContact: (payload: SiteContactContent) => saveContent(payload),
};
