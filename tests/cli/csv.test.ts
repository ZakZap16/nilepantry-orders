import { parseCsv } from "../../src/cli/csv";

describe("parseCsv()", () => {
	it("removes a leading UTF-8 BOM from the first header", () => {
		const rows = parseCsv("\uFEFFid,name\n1,Milk");
		expect(rows).toEqual([{ line: 2, fields: { id: "1", name: "Milk" } }]);
		expect(Object.keys(rows[0].fields)[0]).toBe("id");
	});

	it("supports CRLF and LF line endings", () => {
		const lf = parseCsv("id,name\n1,Milk\n2,Bread");
		const crlf = parseCsv("id,name\r\n1,Milk\r\n2,Bread");
		expect(crlf).toEqual(lf);
	});

	it("skips empty and whitespace-only lines but keeps original line numbers", () => {
		const rows = parseCsv("id,name\n1,Milk\n\n   \n2,Bread\n");

		expect(rows).toEqual([
			{ line: 2, fields: { id: "1", name: "Milk" } },
			{ line: 5, fields: { id: "2", name: "Bread" } },
		]);
	});

	it("trims spaces around headers and values", () => {
		const rows = parseCsv(" id , name \n  1  ,  Milk  ");

		expect(rows).toEqual([{ line: 2, fields: { id: "1", name: "Milk" } }]);
	});

	it("reads columns by header name when column order changes", () => {
		const rows = parseCsv("name,id\nMilk,1");

		expect(rows[0].fields).toEqual({ name: "Milk", id: "1" });
		expect(rows[0].fields.id).toBe("1");
	});

	it("fills missing trailing values with empty strings", () => {
		const rows = parseCsv("a,b,c\n1,2");

		expect(rows).toEqual([{ line: 2, fields: { a: "1", b: "2", c: "" } }]);
	});

	it("ignores values beyond the header count", () => {
		const rows = parseCsv("a,b\n1,2,extra");

		expect(rows).toEqual([{ line: 2, fields: { a: "1", b: "2" } }]);
	});

	it("returns no rows for empty or blank input", () => {
		expect(parseCsv("")).toEqual([]);
		expect(parseCsv("\uFEFF\r\n  \r\n")).toEqual([]);
	});
});
