import axios, { type InternalAxiosRequestConfig } from "axios";

const AUTH_SESSION_MAX_AGE_MS = 3 * 60 * 60 * 1000;
export const AUTH_SESSION_KEY = "obc.auth.session";
const AUDIT_SESSION_KEY = "obc.audit.session";
let inMemoryAuthSession: StoredSession | null = null;
let authSessionPersistence: "session" | "local" | null = null;

interface StoredSession {
	accessToken: string;
	refreshToken: string;
	sessionExpiresAt: number;
	user: unknown;
}

interface ApiSuccess<T> {
	success: true;
	data: T;
}

interface TokenPair {
	accessToken: string;
	refreshToken: string;
	expiresIn: number;
}

type RetriableRequest = InternalAxiosRequestConfig & { authRetry?: boolean };

interface ApiErrorBody {
	error?: string;
	message?: string;
	details?: Array<{ field?: string; message?: string }>;
}

export class ApiError extends Error {
	readonly status?: number;
	readonly code?: string;

	constructor(message: string, status?: number, code?: string) {
		super(message);
		this.name = "ApiError";
		this.status = status;
		this.code = code;
	}
}

function isAuditSessionMode(): boolean {
	return typeof window !== "undefined" &&
		window.location.hostname === "127.0.0.1" &&
		new URLSearchParams(window.location.search).has("auditSession");
}

export function getStoredAuthSession<T>(): T | null {
	if (!inMemoryAuthSession) {
		try {
			if (isAuditSessionMode()) {
				const storedSession = sessionStorage.getItem(AUDIT_SESSION_KEY);
				if (storedSession) {
					inMemoryAuthSession = JSON.parse(storedSession) as StoredSession;
					authSessionPersistence = "session";
				}
			} else {
				const sessionSerialized = sessionStorage.getItem(AUTH_SESSION_KEY);
				const localSerialized = localStorage.getItem(AUTH_SESSION_KEY);
				const serialized = sessionSerialized ?? localSerialized;
				if (serialized) {
					inMemoryAuthSession = JSON.parse(serialized) as StoredSession;
					authSessionPersistence = sessionSerialized ? "session" : "local";
				}
			}
		} catch {
			inMemoryAuthSession = null;
			authSessionPersistence = null;
		}
	}
	if (!inMemoryAuthSession) return null;
	if (inMemoryAuthSession.sessionExpiresAt <= Date.now()) {
		clearAuthSession();
		return null;
	}
	return inMemoryAuthSession as T;
}

function hasPermanentDeletePermission(session: StoredSession | null): boolean {
	const user = session?.user as { role?: unknown } | undefined;
	return user?.role === "admin" || user?.role === "super_admin";
}

export function shouldDeletePermanently(): boolean {
	return hasPermanentDeletePermission(getStoredAuthSession<StoredSession>());
}

export function getDeleteConfirmationMessage(itemName: string): string {
	return shouldDeletePermanently()
		? `Hapus permanen ${itemName}? Tindakan ini tidak dapat dibatalkan.`
		: `Pindahkan ${itemName} ke Sampah?`;
}

export function getDeleteSuccessMessage(itemName: string): string {
	return shouldDeletePermanently()
		? `${itemName} berhasil dihapus permanen.`
		: `${itemName} dipindahkan ke Sampah.`;
}

export function storeAuthSession<T>(session: T, rememberMe?: boolean): void {
	const sessionData = session as T & { sessionExpiresAt?: number };
	const sessionExpiresAt = typeof sessionData.sessionExpiresAt === "number" &&
		sessionData.sessionExpiresAt > Date.now()
		? sessionData.sessionExpiresAt
		: Date.now() + AUTH_SESSION_MAX_AGE_MS;
	inMemoryAuthSession = { ...sessionData, sessionExpiresAt } as unknown as StoredSession;

	if (isAuditSessionMode()) {
		authSessionPersistence = "session";
		sessionStorage.setItem(AUDIT_SESSION_KEY, JSON.stringify(inMemoryAuthSession));
		return;
	}

	const persistLocally = rememberMe ?? authSessionPersistence === "local";
	authSessionPersistence = persistLocally ? "local" : "session";
	const storage = persistLocally ? localStorage : sessionStorage;
	const otherStorage = persistLocally ? sessionStorage : localStorage;
	otherStorage.removeItem(AUTH_SESSION_KEY);
	storage.setItem(AUTH_SESSION_KEY, JSON.stringify(inMemoryAuthSession));
}

export function clearAuthSession(): void {
	inMemoryAuthSession = null;
	authSessionPersistence = null;
	sessionStorage.removeItem(AUTH_SESSION_KEY);
	localStorage.removeItem(AUTH_SESSION_KEY);
	if (isAuditSessionMode()) sessionStorage.removeItem(AUDIT_SESSION_KEY);
}

const apiClient = axios.create({
	baseURL: import.meta.env.VITE_API_BASE_URL || "/api/v1",
	timeout: 15_000,
	headers: {
		"Content-Type": "application/json",
		...(import.meta.env.VITE_API_BASE_URL?.includes(".ngrok-free.app")
			? { "ngrok-skip-browser-warning": "true" }
			: {}),
	},
});

let refreshInFlight: Promise<void> | null = null;

apiClient.interceptors.request.use((config) => {
	if (typeof window === "undefined") return config;

	const isPublicAuthRequest = ["/auth/login", "/auth/refresh", "/auth/logout"]
		.some((path) => config.url?.includes(path));
	const session = getStoredAuthSession<StoredSession>();
	const isDashboardDelete = config.method?.toLowerCase() === "delete" &&
		config.url?.startsWith("/admin/") &&
		!config.url.startsWith("/admin/trash/");

	if (!isPublicAuthRequest && session?.accessToken) {
		config.headers.Authorization = `Bearer ${session.accessToken}`;
	}
	if (isDashboardDelete && hasPermanentDeletePermission(session)) {
		config.params = { ...(config.params ?? {}), permanent: true };
	}

	return config;
});

apiClient.interceptors.response.use(
	(response) => response,
	async (error: unknown) => {
		if (axios.isAxiosError<ApiErrorBody>(error)) {
			const request = error.config as RetriableRequest | undefined;
			const isPublicAuthRequest = ["/auth/login", "/auth/refresh", "/auth/logout"]
				.some((path) => request?.url?.includes(path));

			if (error.response?.status === 401 && request && !request.authRetry && !isPublicAuthRequest) {
				request.authRetry = true;
				try {
					if (!refreshInFlight) {
						refreshInFlight = refreshSession();
					}
					await refreshInFlight;
					const session = getStoredAuthSession<StoredSession>();
					if (!session) throw new Error("Sesi tidak tersedia.");
					request.headers.Authorization = `Bearer ${session.accessToken}`;
					return apiClient(request);
				} catch {
					clearAuthSession();
				} finally {
					refreshInFlight = null;
				}
			}

			const responseData = error.response?.data;
			const detailMessage = responseData?.details
				?.map((detail) => detail.message)
				.filter(Boolean)
				.join("\n");
			const message = detailMessage
				? detailMessage
				: (responseData?.message ?? (error.response
					? "Permintaan tidak dapat diproses. Silakan coba lagi."
					: "Tidak dapat terhubung ke server. Periksa koneksi Anda."));

			return Promise.reject(
				new ApiError(message, error.response?.status, error.response?.data?.error),
			);
		}

		return Promise.reject(error);
	},
);

async function refreshSession(): Promise<void> {
	const session = getStoredAuthSession<StoredSession>();
	if (!session?.refreshToken) throw new Error("Refresh token tidak tersedia.");

	const response = await apiClient.post<ApiSuccess<TokenPair>>("/auth/refresh", {
		refreshToken: session.refreshToken,
	});
	storeAuthSession({ ...session, ...response.data.data });
}

export function getApiErrorMessage(error: unknown): string {
	return error instanceof Error
		? error.message
		: "Terjadi kesalahan. Silakan coba lagi.";
}

export default apiClient;
