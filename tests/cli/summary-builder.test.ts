import { Catalogue } from "../../src/cli/catalogue";
import { readCsv } from "../../src/cli/csv";
import { OrderValidator } from "../../src/cli/order-validator";
import { SummaryBuilder } from "../../src/cli/summary-builder";
import type { OrderLine, Reject } from "../../src/cli/types";

const FIXED_DATE = new Date("2026-11-25T06:00:00.000Z");

function makeAccepted(overrides: Partial<OrderLine> = {}): OrderLine {
	return {
		file: "orders_DOK_2026-11-24.csv",
		line: 2,
		orderId: "NP-DOK-1",
		storeId: "DOK",
		orderedAt: "2026-11-24T09:00",
		customerArea: "Mesaha",
		productCode: "NP-1001",
		quantity: 1,
		paymentMethod: "cash",
		...overrides,
	};
}

function makeReject(overrides: Partial<Reject> = {}): Reject {
	return {
		file: "orders_DOK_2026-11-24.csv",
		line: 2,
		orderId: "NP-DOK-1",
		productCode: "NP-1001",
		reason: "missing_field",
		...overrides,
	};
}

function zeroReasons(): Record<string, number> {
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

describe("SummaryBuilder", () => {
	let catalogue: Catalogue;

	beforeAll(async () => {
		catalogue = await Catalogue.load("data/products.csv");
	});

	it("returns a complete empty summary when no files are added", () => {
		const summary = new SummaryBuilder(catalogue).build(FIXED_DATE);

		expect(summary).toEqual({
			generatedAt: "2026-11-25T06:00:00.000Z",
			inputFiles: [],
			totals: {
				linesRead: 0,
				linesAccepted: 0,
				linesRejected: 0,
				orders: 0,
				units: 0,
				revenueEgp: 0,
			},
			rejectsByReason: zeroReasons(),
			stores: [],
			products: [],
		});
	});

	it("adds revenue in piastres and converts once to EGP", () => {
		const builder = new SummaryBuilder(catalogue);

		builder.addFile("orders_DOK_2026-11-24.csv", "DOK", [
			makeAccepted({ productCode: "NP-1003", quantity: 1, line: 2 }),
			makeAccepted({
				productCode: "NP-1008",
				quantity: 1,
				line: 3,
				orderId: "NP-DOK-2",
			}),
		]);

		const summary = builder.build(FIXED_DATE);

		expect(summary.stores[0].revenueEgp).toBe(58);
		expect(summary.totals.revenueEgp).toBe(58);
		expect(JSON.stringify(summary)).not.toContain("58.000000");

		expect(
			summary.products.find((product) => product.productCode === "NP-1003")
				?.revenueEgp,
		).toBe(8.75);
		expect(
			summary.products.find((product) => product.productCode === "NP-1008")
				?.revenueEgp,
		).toBe(49.25);
	});

	it("aggregates stores, products, times, rejects, and sorting", () => {
		const builder = new SummaryBuilder(catalogue);

		builder.addFile("orders_MAA_2026-11-24.csv", "MAA", [
			makeAccepted({
				file: "orders_MAA_2026-11-24.csv",
				storeId: "MAA",
				line: 2,
				orderId: "M1",
				productCode: "NP-1001",
				quantity: 1,
				orderedAt: "2026-11-24T08:00",
			}),
			makeAccepted({
				file: "orders_MAA_2026-11-24.csv",
				storeId: "MAA",
				line: 3,
				orderId: "M2",
				productCode: "NP-1001",
				quantity: 2,
				orderedAt: "2026-11-24T23:59",
			}),
			makeAccepted({
				file: "orders_MAA_2026-11-24.csv",
				storeId: "MAA",
				line: 4,
				orderId: "M2",
				productCode: "NP-1008",
				quantity: 1,
				orderedAt: "2026-11-24T23:59",
			}),
			makeReject({
				file: "orders_MAA_2026-11-24.csv",
				line: 5,
				orderId: "M3",
				productCode: "NP-9999",
				reason: "unknown_product",
			}),
			makeReject({
				file: "orders_MAA_2026-11-24.csv",
				line: 6,
				orderId: "M4",
				productCode: "NP-1001",
				reason: "missing_field",
			}),
		]);

		builder.addFile("orders_DOK_2026-11-24.csv", "DOK", [
			makeAccepted({
				line: 2,
				orderId: "D1",
				productCode: "NP-1001",
				quantity: 2,
				orderedAt: "2026-11-24T09:10",
			}),
			makeAccepted({
				line: 3,
				orderId: "D1",
				productCode: "NP-1003",
				quantity: 1,
				orderedAt: "2026-11-24T09:10",
			}),
		]);

		const summary = builder.build(FIXED_DATE);

		expect(summary.inputFiles).toEqual([
			"orders_DOK_2026-11-24.csv",
			"orders_MAA_2026-11-24.csv",
		]);

		expect(summary.stores).toEqual([
			{
				storeId: "DOK",
				file: "orders_DOK_2026-11-24.csv",
				linesRead: 2,
				linesAccepted: 2,
				linesRejected: 0,
				rejectsByReason: zeroReasons(),
				orders: 1,
				units: 3,
				revenueEgp: 92.75,
				firstOrderAt: "2026-11-24T09:10",
				lastOrderAt: "2026-11-24T09:10",
			},
			{
				storeId: "MAA",
				file: "orders_MAA_2026-11-24.csv",
				linesRead: 5,
				linesAccepted: 3,
				linesRejected: 2,
				rejectsByReason: {
					...zeroReasons(),
					missing_field: 1,
					unknown_product: 1,
				},
				orders: 2,
				units: 4,
				revenueEgp: 175.25,
				firstOrderAt: "2026-11-24T08:00",
				lastOrderAt: "2026-11-24T23:59",
			},
		]);

		expect(summary.products).toEqual([
			{
				productCode: "NP-1001",
				name: "Full-cream milk 1 L",
				category: "Dairy",
				units: 5,
				revenueEgp: 210,
				unitsByStore: { DOK: 2, MAA: 3 },
			},
			{
				productCode: "NP-1008",
				name: "Labneh 250 g",
				category: "Dairy",
				units: 1,
				revenueEgp: 49.25,
				unitsByStore: { DOK: 0, MAA: 1 },
			},
			{
				productCode: "NP-1003",
				name: "Plain yoghurt 105 g",
				category: "Dairy",
				units: 1,
				revenueEgp: 8.75,
				unitsByStore: { DOK: 1, MAA: 0 },
			},
		]);

		expect(summary.totals).toEqual({
			linesRead: 7,
			linesAccepted: 5,
			linesRejected: 2,
			orders: 3,
			units: 7,
			revenueEgp: 268,
		});

		expect(summary.rejectsByReason).toEqual({
			...zeroReasons(),
			missing_field: 1,
			unknown_product: 1,
		});
	});

	it("sorts equal-revenue products by product code", () => {
		const builder = new SummaryBuilder(catalogue);

		builder.addFile("orders_DOK_2026-11-24.csv", "DOK", [
			makeAccepted({
				productCode: "NP-1009",
				quantity: 1,
				orderId: "NP-DOK-1",
			}),
			makeAccepted({
				productCode: "NP-1001",
				quantity: 5,
				orderId: "NP-DOK-2",
				line: 3,
			}),
		]);

		const summary = builder.build(FIXED_DATE);

		expect(summary.products.map((product) => product.productCode)).toEqual([
			"NP-1001",
			"NP-1009",
		]);
		expect(summary.products[0].revenueEgp).toBe(210);
		expect(summary.products[1].revenueEgp).toBe(210);
	});

	it("sets first and last order time to null when store has no accepted lines", () => {
		const builder = new SummaryBuilder(catalogue);

		builder.addFile("orders_OCT_2026-11-24.csv", "OCT", [
			makeReject({
				file: "orders_OCT_2026-11-24.csv",
				line: 2,
				orderId: "",
				productCode: "",
			}),
		]);

		const summary = builder.build(FIXED_DATE);

		expect(summary.stores[0]).toMatchObject({
			storeId: "OCT",
			linesRead: 1,
			linesAccepted: 0,
			linesRejected: 1,
			orders: 0,
			units: 0,
			revenueEgp: 0,
			firstOrderAt: null,
			lastOrderAt: null,
		});
		expect(summary.products).toEqual([]);
		expect(summary.totals).toEqual({
			linesRead: 1,
			linesAccepted: 0,
			linesRejected: 1,
			orders: 0,
			units: 0,
			revenueEgp: 0,
		});
	});

	it("matches expected counts from all four real files", async () => {
		const orderFiles: Array<[string, string]> = [
			["DOK", "orders_DOK_2026-11-24.csv"],
			["MAA", "orders_MAA_2026-11-24.csv"],
			["NSR", "orders_NSR_2026-11-24.csv"],
			["OCT", "orders_OCT_2026-11-24.csv"],
		];

		const builder = new SummaryBuilder(catalogue);

		for (const [storeId, fileName] of orderFiles) {
			const rows = await readCsv(`data/${fileName}`);
			const validator = new OrderValidator(catalogue, fileName, storeId);
			const results = rows.map((row) => validator.validate(row));
			builder.addFile(fileName, storeId, results);
		}

		const summary = builder.build(FIXED_DATE);

		expect(summary.generatedAt).toBe("2026-11-25T06:00:00.000Z");
		expect(summary.inputFiles).toEqual([
			"orders_DOK_2026-11-24.csv",
			"orders_MAA_2026-11-24.csv",
			"orders_NSR_2026-11-24.csv",
			"orders_OCT_2026-11-24.csv",
		]);

		expect(summary.totals).toEqual({
			linesRead: 365,
			linesAccepted: 303,
			linesRejected: 62,
			orders: 107,
			units: 484,
			revenueEgp: 30443.75,
		});

		expect(summary.rejectsByReason).toEqual({
			missing_field: 9,
			bad_date: 11,
			bad_phone: 8,
			bad_quantity: 8,
			bad_payment: 4,
			unknown_product: 9,
			duplicate_line: 11,
			too_many_lines: 2,
		});

		expect(summary.stores).toEqual([
			{
				storeId: "DOK",
				file: "orders_DOK_2026-11-24.csv",
				linesRead: 84,
				linesAccepted: 67,
				linesRejected: 17,
				rejectsByReason: {
					missing_field: 3,
					bad_date: 3,
					bad_phone: 2,
					bad_quantity: 2,
					bad_payment: 1,
					unknown_product: 2,
					duplicate_line: 4,
					too_many_lines: 0,
				},
				orders: 30,
				units: 121,
				revenueEgp: 7855,
				firstOrderAt: "2026-11-24T09:02",
				lastOrderAt: "2026-11-24T22:08",
			},
			{
				storeId: "MAA",
				file: "orders_MAA_2026-11-24.csv",
				linesRead: 117,
				linesAccepted: 99,
				linesRejected: 18,
				rejectsByReason: {
					missing_field: 3,
					bad_date: 2,
					bad_phone: 2,
					bad_quantity: 2,
					bad_payment: 1,
					unknown_product: 3,
					duplicate_line: 3,
					too_many_lines: 2,
				},
				orders: 24,
				units: 151,
				revenueEgp: 9804.25,
				firstOrderAt: "2026-11-24T08:00",
				lastOrderAt: "2026-11-24T23:43",
			},
			{
				storeId: "NSR",
				file: "orders_NSR_2026-11-24.csv",
				linesRead: 98,
				linesAccepted: 83,
				linesRejected: 15,
				rejectsByReason: {
					missing_field: 2,
					bad_date: 4,
					bad_phone: 2,
					bad_quantity: 2,
					bad_payment: 1,
					unknown_product: 2,
					duplicate_line: 2,
					too_many_lines: 0,
				},
				orders: 32,
				units: 123,
				revenueEgp: 7428,
				firstOrderAt: "2026-11-24T08:21",
				lastOrderAt: "2026-11-24T23:25",
			},
			{
				storeId: "OCT",
				file: "orders_OCT_2026-11-24.csv",
				linesRead: 66,
				linesAccepted: 54,
				linesRejected: 12,
				rejectsByReason: {
					missing_field: 1,
					bad_date: 2,
					bad_phone: 2,
					bad_quantity: 2,
					bad_payment: 1,
					unknown_product: 2,
					duplicate_line: 2,
					too_many_lines: 0,
				},
				orders: 21,
				units: 89,
				revenueEgp: 5356.5,
				firstOrderAt: "2026-11-24T09:47",
				lastOrderAt: "2026-11-24T22:10",
			},
		]);

		expect(summary.products).toHaveLength(45);
		expect(summary.products.slice(0, 5)).toEqual([
			{
				productCode: "NP-1041",
				name: "Laundry powder 2.5 kg",
				category: "Cleaning",
				units: 19,
				revenueEgp: 3591,
				unitsByStore: { DOK: 6, MAA: 8, NSR: 2, OCT: 3 },
			},
			{
				productCode: "NP-1009",
				name: "White eggs tray of 30",
				category: "Dairy",
				units: 10,
				revenueEgp: 2100,
				unitsByStore: { DOK: 4, MAA: 5, NSR: 1, OCT: 0 },
			},
			{
				productCode: "NP-1039",
				name: "Whole chicken 1.2 kg",
				category: "Meat and poultry",
				units: 10,
				revenueEgp: 1980,
				unitsByStore: { DOK: 1, MAA: 2, NSR: 4, OCT: 3 },
			},
			{
				productCode: "NP-1027",
				name: "Sunflower oil 1.5 L",
				category: "Pantry",
				units: 14,
				revenueEgp: 1890,
				unitsByStore: { DOK: 0, MAA: 3, NSR: 6, OCT: 5 },
			},
			{
				productCode: "NP-1031",
				name: "Instant coffee 100 g",
				category: "Pantry",
				units: 9,
				revenueEgp: 1485,
				unitsByStore: { DOK: 0, MAA: 4, NSR: 3, OCT: 2 },
			},
		]);

		expect(
			summary.products.reduce((sum, product) => sum + product.units, 0),
		).toBe(484);
		expect(
			summary.products.reduce(
				(sum, product) => sum + Math.round(product.revenueEgp * 100),
				0,
			),
		).toBe(3044375);
	});
});
