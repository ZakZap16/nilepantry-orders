import type { Catalogue } from "./catalogue";
import type {
	OrderLine,
	ProductSummary,
	Reject,
	RejectReason,
	RejectsByReason,
	StoreSummary,
	Summary,
	Totals,
} from "./types";

interface ProcessedFile {
	file: string;
	storeId: string;
	accepted: OrderLine[];
	rejects: Reject[];
}

interface ProductAccumulator {
	productCode: string;
	name: string;
	category: string;
	units: number;
	revenuePiastres: number;
	unitsByStore: Record<string, number>;
}

function compareStrings(left: string, right: string): number {
	if (left < right) {
		return -1;
	}

	if (left > right) {
		return 1;
	}

	return 0;
}

function emptyRejectsByReason(): RejectsByReason {
	return {
		missing_field: 0,
		bad_date: 0,
		bad_phone: 0,
		bad_quantity: 0,
		bad_payment: 0,
		unknown_product: 0,
		duplicate_line: 0,
		too_many_lines: 0,
	};
}

function createUnitsByStore(
	storeIds: readonly string[],
): Record<string, number> {
	const unitsByStore: Record<string, number> = {};

	for (const storeId of storeIds) {
		unitsByStore[storeId] = 0;
	}

	return unitsByStore;
}

export class SummaryBuilder {
	private readonly files: ProcessedFile[] = [];

	constructor(private readonly catalogue: Catalogue) {}

	addFile(
		file: string,
		storeId: string,
		results: ReadonlyArray<OrderLine | Reject>,
	): void {
		const accepted: OrderLine[] = [];
		const rejects: Reject[] = [];

		for (const result of results) {
			if ("reason" in result) {
				rejects.push(result);
			} else {
				accepted.push(result);
			}
		}

		this.files.push({ file, storeId, accepted, rejects });
	}

	build(generatedAt: Date = new Date()): Summary {
		const storeIds = Array.from(
			new Set(this.files.map((entry) => entry.storeId)),
		).sort(compareStrings);

		const productMap = new Map<string, ProductAccumulator>();
		const stores: StoreSummary[] = [];

		const totalRejectsByReason = emptyRejectsByReason();
		const allOrderIds = new Set<string>();

		let totalLinesRead = 0;
		let totalAccepted = 0;
		let totalRejected = 0;
		let totalUnits = 0;
		let totalRevenuePiastres = 0;

		for (const entry of this.files) {
			const rejectsByReason = emptyRejectsByReason();

			for (const reject of entry.rejects) {
				rejectsByReason[reject.reason] += 1;
				totalRejectsByReason[reject.reason] += 1;
			}

			const orderIds = new Set<string>();
			let units = 0;
			let revenuePiastres = 0;
			let firstOrderAt: string | null = null;
			let lastOrderAt: string | null = null;

			for (const line of entry.accepted) {
				const product = this.catalogue.productOf(line.productCode);
				const linePiastres = line.quantity * product.pricePiastres;

				units += line.quantity;
				revenuePiastres += linePiastres;
				orderIds.add(line.orderId);
				allOrderIds.add(line.orderId);

				if (firstOrderAt === null || line.orderedAt < firstOrderAt) {
					firstOrderAt = line.orderedAt;
				}

				if (lastOrderAt === null || line.orderedAt > lastOrderAt) {
					lastOrderAt = line.orderedAt;
				}

				let productEntry = productMap.get(line.productCode);

				if (productEntry === undefined) {
					productEntry = {
						productCode: product.productCode,
						name: product.name,
						category: product.category,
						units: 0,
						revenuePiastres: 0,
						unitsByStore: createUnitsByStore(storeIds),
					};
					productMap.set(line.productCode, productEntry);
				}

				productEntry.units += line.quantity;
				productEntry.revenuePiastres += linePiastres;
				productEntry.unitsByStore[line.storeId] =
					(productEntry.unitsByStore[line.storeId] ?? 0) + line.quantity;
			}

			const linesRead = entry.accepted.length + entry.rejects.length;

			stores.push({
				storeId: entry.storeId,
				file: entry.file,
				linesRead,
				linesAccepted: entry.accepted.length,
				linesRejected: entry.rejects.length,
				rejectsByReason,
				orders: orderIds.size,
				units,
				revenueEgp: revenuePiastres / 100,
				firstOrderAt,
				lastOrderAt,
			});

			totalLinesRead += linesRead;
			totalAccepted += entry.accepted.length;
			totalRejected += entry.rejects.length;
			totalUnits += units;
			totalRevenuePiastres += revenuePiastres;
		}

		stores.sort(
			(left, right) =>
				compareStrings(left.storeId, right.storeId) ||
				compareStrings(left.file, right.file),
		);

		const products: ProductSummary[] = Array.from(productMap.values())
			.filter((product) => product.units > 0)
			.sort(
				(left, right) =>
					right.revenuePiastres - left.revenuePiastres ||
					compareStrings(left.productCode, right.productCode),
			)
			.map((product) => ({
				productCode: product.productCode,
				name: product.name,
				category: product.category,
				units: product.units,
				revenueEgp: product.revenuePiastres / 100,
				unitsByStore: product.unitsByStore,
			}));

		const totals: Totals = {
			linesRead: totalLinesRead,
			linesAccepted: totalAccepted,
			linesRejected: totalRejected,
			orders: allOrderIds.size,
			units: totalUnits,
			revenueEgp: totalRevenuePiastres / 100,
		};

		return {
			generatedAt: generatedAt.toISOString(),
			inputFiles: this.files.map((entry) => entry.file).sort(compareStrings),
			totals,
			rejectsByReason: totalRejectsByReason,
			stores,
			products,
		};
	}
}
