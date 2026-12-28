import { PAYMENT_METHODS } from "./types";
import type { PaymentMethod } from "./types";

export function isValidEgyptianPhone(value: string): boolean {
	return /^(010|011|012|015)\d{8}$/.test(value);
}

export function parseQuantity(value: string): number | null {
	if (!/^\d+$/.test(value)) {
		return null;
	}

	const quantity = Number(value);
	return quantity >= 1 && quantity <= 20 ? quantity : null;
}

export function parsePaymentMethod(value: string): PaymentMethod | null {
	return PAYMENT_METHODS.find((method) => method === value) ?? null;
}
