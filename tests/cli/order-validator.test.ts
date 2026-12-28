import {
	isValidEgyptianPhone,
	parsePaymentMethod,
	parseQuantity,
} from "../../src/cli/order-validator";

describe("isValidEgyptianPhone", () => {
	it.each(["01012345678", "01112345678", "01212345678", "01512345678"])(
		"accepts valid Egyptian mobile %s",
		(phone) => {
			expect(isValidEgyptianPhone(phone)).toBe(true);
		},
	);

	it.each([
		"01312345678",
		"01412345678",
		"01612345678",
		"0101234567",
		"010123456789",
		"+201012345678",
		"010-1234-5678",
		"010 1234 5678",
		"0101234abcd",
		"",
	])("rejects invalid phone %s", (phone) => {
		expect(isValidEgyptianPhone(phone)).toBe(false);
	});
});

describe("parseQuantity", () => {
	it.each([
		["1", 1],
		["7", 7],
		["20", 20],
	])("parses valid quantity %s as %i", (value, expected) => {
		expect(parseQuantity(value)).toBe(expected);
	});

	it.each(["0", "-2", "21", "25", "1.5", "two", "", " 2"])(
		"rejects invalid quantity %s",
		(value) => {
			expect(parseQuantity(value)).toBeNull();
		},
	);
});

describe("parsePaymentMethod", () => {
	it.each(["cash", "card", "wallet"] as const)(
		"accepts payment method %s",
		(method) => {
			expect(parsePaymentMethod(method)).toBe(method);
		},
	);

	it.each(["Cash", "CASH", " cash", "bank", ""])(
		"rejects invalid payment method %s",
		(value) => {
			expect(parsePaymentMethod(value)).toBeNull();
		},
	);
});
