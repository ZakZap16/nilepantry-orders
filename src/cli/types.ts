export const PAYMENT_METHODS = ["cash", "card", "wallet"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const REJECT_REASONS = [
	"missing_field",
	"bad_date",
	"bad_phone",
	"bad_quantity",
	"bad_payment",
	"unknown_product",
	"duplicate_line",
	"too_many_lines",
] as const;

export type RejectReason = (typeof REJECT_REASONS)[number];
export type RejectsByReason = Record<RejectReason, number>;

export interface Product {
	productCode: string;
	name: string;
	category: string;
	unit: string;
	pricePiastres: number;
}

export interface CsvRow {
	line: number;
	fields: Record<string, string>;
}

export interface OrderLine {
	file: string;
	line: number;
	orderId: string;
	storeId: string;
	orderedAt: string;
	customerArea: string;
	productCode: string;
	quantity: number;
	paymentMethod: PaymentMethod;
}

export interface Reject {
	file: string;
	line: number;
	orderId: string;
	productCode: string;
	reason: RejectReason;
}

export interface Totals {
	linesRead: number;
	linesAccepted: number;
	linesRejected: number;
	orders: number;
	units: number;
	revenueEgp: number;
}

export interface StoreSummary {
	storeId: string;
	file: string;
	linesRead: number;
	linesAccepted: number;
	linesRejected: number;
	rejectsByReason: RejectsByReason;
	orders: number;
	units: number;
	revenueEgp: number;
	firstOrderAt: string | null;
	lastOrderAt: string | null;
}

export interface ProductSummary {
	productCode: string;
	name: string;
	category: string;
	units: number;
	revenueEgp: number;
	unitsByStore: Record<string, number>;
}

export interface Summary {
	generatedAt: string;
	inputFiles: string[];
	totals: Totals;
	rejectsByReason: RejectsByReason;
	stores: StoreSummary[];
	products: ProductSummary[];
}
