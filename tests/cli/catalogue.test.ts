import { Catalogue } from "../../src/cli/catalogue";
describe("Catalogue", () => {
	let catalogue: Catalogue;

	beforeAll(async () => {
		catalogue = await Catalogue.load("data/products.csv");
	});

	it("loads all 45 products", () => {
		expect(catalogue.size).toBe(45);
	});

	it("checks product codes with has", () => {
		expect(catalogue.has("NP-1001")).toBe(true);
		expect(catalogue.has("NP-1041")).toBe(true);
		expect(catalogue.has("NP-0001")).toBe(false);
	});

	it.each([
		["NP-1001", 4200],
		["NP-1002", 4450],
		["NP-1003", 875],
		["NP-1008", 4925],
		["NP-1041", 18900],
	])("converts %s price to %i piastres", (code, expected) => {
		expect(catalogue.priceOf(code)).toBe(expected);
	});

	it("throws for unknown product price lookup", () => {
		expect(() => catalogue.priceOf("NP-9999")).toThrow(
			"Unknown product code: NP-9999",
		);
	});
});
