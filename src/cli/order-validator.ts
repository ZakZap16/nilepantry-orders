import type { Catalogue } from "./catalogue";
import { parseOrderDate } from "./dates";
import { PAYMENT_METHODS } from "./types";
import type {
	CsvRow,
	OrderLine,
	PaymentMethod,
	Reject,
	RejectReason,
} from "./types";

const MAX_LINES_PER_ORDER = 30;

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

export class OrderValidator {
	private readonly acceptedPairs = new Set<string>();
	private readonly acceptedLineCounts = new Map<string, number>();

	constructor(
		private readonly catalogue: Catalogue,
		private readonly file: string,
		private readonly storeId: string,
	) {}
	validate(row: CsvRow): OrderLine | Reject {
		const get = (name: string): string => (row.fields[name] ?? "").trim();

		const orderId = get("order_id");
		const rowStoreId = get("store_id");
		const orderedAtText = get("ordered_at");
		const customerArea = get("customer_area");
		const customerPhone = get("customer_phone");
		const productCode = get("product_code");
		const quantityText = get("quantity");
		const paymentText = get("payment_method");

		const requiredValues = [
			orderId,
			rowStoreId,
			orderedAtText,
			customerArea,
			customerPhone,
			productCode,
			productCode,
			quantityText,
			paymentText,
		];
		if (requiredValues.some((value) => value === "")) {
			return this.reject(row.line, orderId, productCode, "missing_field");
		}
		const orderedAt = parseOrderDate(orderedAtText);
		if (orderedAt === null) {
			return this.reject(row.line, orderId, productCode, "bad_date");
		}

		if (!isValidEgyptianPhone(customerPhone)) {
			return this.reject(row.line, orderId, productCode, "bad_phone");
		}

		const quantity = parseQuantity(quantityText);
		if (quantity === null) {
			return this.reject(row.line, orderId, productCode, "bad_quantity");
		}

		const paymentMethod = parsePaymentMethod(paymentText);
		if (paymentMethod === null) {
			return this.reject(row.line, orderId, productCode, "bad_payment");
		}

		if (!this.catalogue.has(productCode)) {
			return this.reject(row.line, orderId, productCode, "unknown_product");
		}

		const pairKey = `${orderId}\u0000${productCode}`;
		if (this.acceptedPairs.has(pairKey)) {
			return this.reject(row.line, orderId, productCode, "duplicate_line");
		}

		const acceptedForOrder = this.acceptedLineCounts.get(orderId) ?? 0;
		if (acceptedForOrder >= MAX_LINES_PER_ORDER) {
			return this.reject(row.line, orderId, productCode, "too_many_lines");
		}

		this.acceptedPairs.add(pairKey);
		this.acceptedLineCounts.set(orderId, acceptedForOrder + 1);

		return {
			file: this.file,
			line: row.line,
			orderId,
			storeId: this.storeId,
			orderedAt,
			customerArea,
			productCode,
			quantity,
			paymentMethod,
		};
	}
	private reject(
		line: number,
		orderId: string,
		productCode: string,
		reason: RejectReason,
	): Reject {
		return {
			file: this.file,
			line,
			orderId,
			productCode,
			reason,
		};
	}
}
