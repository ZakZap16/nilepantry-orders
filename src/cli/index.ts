import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { Catalogue } from "./catalogue";
import { readCsv } from "./csv";
import { OrderValidator } from "./order-validator";
import { SummaryBuilder } from "./summary-builder";
import { REJECT_REASONS } from "./types";
import type { Reject } from "./types";

interface CliOptions {
	inputDir: string;
	outDir: string;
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

function parseArgs(args: readonly string[]): CliOptions {
	let inputDir = "data";
	let outDir = "out";

	for (let index = 0; index < args.length; index += 1) {
		const arg = args[index];

		if (arg === "--input" || arg === "--out") {
			const value = args[index + 1];

			if (value === undefined || value.startsWith("--")) {
				throw new Error(`Missing value for ${arg}`);
			}

			if (arg === "--input") {
				inputDir = value;
			} else {
				outDir = value;
			}

			index += 1;
			continue;
		}

		if (arg.startsWith("--input=")) {
			inputDir = arg.slice("--input=".length);
			if (inputDir === "") {
				throw new Error("Missing value for --input");
			}
			continue;
		}

		if (arg.startsWith("--out=")) {
			outDir = arg.slice("--out=".length);
			if (outDir === "") {
				throw new Error("Missing value for --out");
			}
			continue;
		}

		throw new Error(`Unknown argument: ${arg}`);
	}

	return { inputDir, outDir };
}

async function assertInputDirectory(inputDir: string): Promise<void> {
	try {
		const info = await stat(inputDir);

		if (!info.isDirectory()) {
			throw new Error(`Input path is not a folder: ${inputDir}`);
		}
	} catch (error: unknown) {
		if (error instanceof Error && "code" in error && error.code === "ENOENT") {
			throw new Error(`Input folder not found: ${inputDir}`);
		}

		throw error;
	}
}

async function discoverOrderFiles(inputDir: string): Promise<string[]> {
	await assertInputDirectory(inputDir);

	const entries = await readdir(inputDir, { withFileTypes: true });
	const hasProductsCsv = entries.some(
		(entry) => entry.isFile() && entry.name === "products.csv",
	);

	if (!hasProductsCsv) {
		throw new Error(`Missing products.csv in ${inputDir}`);
	}

	const orderFiles = entries
		.filter(
			(entry) =>
				entry.isFile() &&
				entry.name.startsWith("orders_") &&
				entry.name.endsWith(".csv"),
		)
		.map((entry) => entry.name)
		.sort(compareStrings);

	if (orderFiles.length === 0) {
		throw new Error(`No order files found in ${inputDir}`);
	}

	return orderFiles;
}

function storeIdFromFileName(fileName: string): string {
	const match = /^orders_(.+)_\d{4}-\d{2}-\d{2}\.csv$/.exec(fileName);

	if (match === null) {
		throw new Error(`Invalid order file name: ${fileName}`);
	}

	return match[1];
}

function csvEscape(value: string): string {
	if (/[",\r\n]/.test(value)) {
		return `"${value.replace(/"/g, '""')}"`;
	}

	return value;
}

function serializeRejects(rejects: readonly Reject[]): string {
	const lines = ["file,line,order_id,product_code,reason"];

	for (const reject of rejects) {
		lines.push(
			[
				reject.file,
				String(reject.line),
				reject.orderId,
				reject.productCode,
				reject.reason,
			]
				.map(csvEscape)
				.join(","),
		);
	}

	return `${lines.join("\n")}\n`;
}

function displayOutputPath(outDir: string, fileName: string): string {
	const normalizedDir = outDir.replace(/\\/g, "/").replace(/\/+$/, "");
	return `${normalizedDir}/${fileName}`;
}

async function run(): Promise<void> {
	const startedAt = Date.now();
	const options = parseArgs(process.argv.slice(2));
	const orderFiles = await discoverOrderFiles(options.inputDir);
	const catalogue = await Catalogue.load(
		join(options.inputDir, "products.csv"),
	);
	const builder = new SummaryBuilder(catalogue);

	const processedFiles = await Promise.all(
		orderFiles.map(async (file) => {
			const rows = await readCsv(join(options.inputDir, file));
			const storeId = storeIdFromFileName(file);
			const validator = new OrderValidator(catalogue, file, storeId);
			const results = rows.map((row) => validator.validate(row));

			return { file, storeId, results };
		}),
	);

	const rejects: Reject[] = [];

	for (const entry of processedFiles) {
		for (const result of entry.results) {
			if ("reason" in result) {
				rejects.push(result);
			}
		}

		builder.addFile(entry.file, entry.storeId, entry.results);
	}

	rejects.sort(
		(left, right) =>
			compareStrings(left.file, right.file) || left.line - right.line,
	);

	const summary = builder.build();
	const elapsedMs = Date.now() - startedAt;

	await mkdir(options.outDir, { recursive: true });

	await Promise.all([
		writeFile(
			join(options.outDir, "summary.json"),
			`${JSON.stringify(summary, null, 2)}\n`,
			"utf8",
		),
		writeFile(
			join(options.outDir, "rejects.csv"),
			serializeRejects(rejects),
			"utf8",
		),
	]);

	console.log("NilePantry order file processor");
	console.log(
		`Read ${orderFiles.length} order files and ${catalogue.size} products in ${elapsedMs} ms`,
	);

	for (const store of summary.stores) {
		console.log(
			`${store.storeId}  read ${store.linesRead}  accepted ${store.linesAccepted}  rejected ${store.linesRejected}`,
		);
	}

	console.log(
		`Rejected by reason: ${REJECT_REASONS.map(
			(reason) => `${reason} ${summary.rejectsByReason[reason]}`,
		).join(", ")}`,
	);

	console.log(
		`Wrote ${displayOutputPath(options.outDir, "summary.json")} and ${displayOutputPath(
			options.outDir,
			"rejects.csv",
		)}`,
	);
}

run().catch((error: unknown) => {
	const message = error instanceof Error ? error.message : String(error);
	console.error(`Error: ${message}`);
	process.exitCode = 1;
});
