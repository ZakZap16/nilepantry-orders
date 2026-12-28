import { parseOrderDate } from "../../src/cli/dates";

describe("parseOrderDate", () => {
	it("accepts format A with a space and normalizes it", () => {
		expect(parseOrderDate("2026-11-24 09:15")).toBe("2026-11-24T09:15");
	});

	it("accepts format A with a T separator", () => {
		expect(parseOrderDate("2026-11-24T09:15")).toBe("2026-11-24T09:15");
	});

	it("accepts format A with optional seconds and drops seconds", () => {
		expect(parseOrderDate("2026-11-24T09:15:59")).toBe("2026-11-24T09:15");
		expect(parseOrderDate("2026-11-24 09:15:00")).toBe("2026-11-24T09:15");
	});

	it("accepts format B with day first", () => {
		expect(parseOrderDate("24/11/2026 09:15")).toBe("2026-11-24T09:15");
	});

	it("accepts a real leap day", () => {
		expect(parseOrderDate("29/02/2024 23:59")).toBe("2024-02-29T23:59");
	});

	it.each([
		"2026-02-29 09:15",
		"29/02/2026 09:15",
		"31/11/2026 09:15",
		"31/04/2026 09:15",
		"00/11/2026 09:15",
		"2026-00-10 09:15",
		"2026-13-01 09:15",
	])("rejects impossible calendar date %s", (value) => {
		expect(parseOrderDate(value)).toBeNull();
	});

	it.each([
		"2026-11-24 24:00",
		"2026-11-24 09:60",
		"2026-11-24T09:15:60",
		"24/11/2026 23:60",
	])("rejects invalid time %s", (value) => {
		expect(parseOrderDate(value)).toBeNull();
	});

	it.each([
		"2026-1-24 09:15",
		"24-11-2026 09:15",
		"24/11/2026 09:15:00",
		"N/A",
		"",
	])("rejects unsupported format %s", (value) => {
		expect(parseOrderDate(value)).toBeNull();
	});
});
