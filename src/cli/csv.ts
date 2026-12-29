import { readFile } from "node:fs/promises";
import type { CsvRow } from "./types";

export function parseCsv(text: string): CsvRow[] {
	const withoutBom = text.startsWith("\uFEFF") ? text.slice(1) : text;
	const lines = withoutBom.split(/\r?\n/);

	let headerIndex = -1;
	for (let index = 0; index < lines.length; index += 1) {
		if (lines[index].trim() !== "") {
			headerIndex = index;
			break;
		}
	}
	if (headerIndex === -1) {
		return [];
	}

	const headers = lines[headerIndex].split(",").map((header) => header.trim());
	const rows: CsvRow[] = [];

	for (let index = headerIndex + 1; index < lines.length; index += 1) {
		const line = lines[index];
		if (line.trim() === "") {
			continue;
		}

		const values = line.split(",").map((value) => value.trim());
		const fields: Record<string, string> = {};

		for (let column = 0; column < headers.length; column += 1) {
			fields[headers[column]] = values[column] ?? "";
		}
		rows.push({ line: index + 1, fields });
	}
	return rows;
}

export async function readCsv(filePath: string): Promise<CsvRow[]> {
	const text = await readFile(filePath, "utf8");
	return parseCsv(text);
}
