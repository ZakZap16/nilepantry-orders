import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Summary } from "../../src/cli/types";

const REPO_ROOT = join(__dirname, "..", "..");
const CLI_PATH = join(REPO_ROOT, "dist", "cli", "index.js");
const FIXTURE_INPUT = join(REPO_ROOT, "tests", "cli", "fixtures");

const DOK_FILE = "orders_DOK_2026-11-24.csv";
const OCT_FILE = "orders_OCT_2026-11-24.csv";

function runCli(args: readonly string[]) {
	return spawnSync(process.execPath, [CLI_PATH, ...args], {
		cwd: REPO_ROOT,
		encoding: "utf8",
	});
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

function displayPath(path: string): string {
	return path.replace(/\\/g, "/").replace(/\/+$/, "");
}

beforeAll(() => {
	const tscPath = join(REPO_ROOT, "node_modules", "typescript", "bin", "tsc");
	const build = spawnSync(process.execPath, [tscPath, "-p", REPO_ROOT], {
		cwd: REPO_ROOT,
		encoding: "utf8",
	});

	if (build.status !== 0) {
		throw new Error(
			`TypeScript build failed:\n${build.stdout}\n${build.stderr}`,
		);
	}
}, 30000);

describe("CLI end to end", () => {
	let tempRoot: string;

	beforeEach(async () => {
		tempRoot = await mkdtemp(join(tmpdir(), "nilepantry-e2e-"));
	});

	afterEach(async () => {
		await rm(tempRoot, { recursive: true, force: true });
	});

	it("processes fixture files and writes exact outputs without phones", async () => {
		const outDir = join(tempRoot, "nested", "out");
		const result = runCli(["--input", FIXTURE_INPUT, "--out", outDir]);

		expect(result.status).toBe(0);
		expect(result.stderr).toBe("");

		const lines = result.stdout.trimEnd().split(/\r?\n/);
		expect(lines[0]).toBe("NilePantry order file processor");
		expect(lines[1]).toMatch(/^Read 2 order files and 4 products in \d+ ms$/);
		expect(lines.slice(2, 4)).toEqual([
			"DOK  read 9  accepted 2  rejected 7",
			"OCT  read 6  accepted 4  rejected 2",
		]);
		expect(lines[4]).toBe(
			"Rejected by reason: missing_field 2, bad_date 1, bad_phone 1, bad_quantity 1, bad_payment 1, unknown_product 1, duplicate_line 2, too_many_lines 0",
		);
		expect(lines[5]).toBe(
			`Wrote ${displayPath(outDir)}/summary.json and ${displayPath(
				outDir,
			)}/rejects.csv`,
		);

		const summaryRaw = await readFile(join(outDir, "summary.json"), "utf8");
		const summary = JSON.parse(summaryRaw) as Summary;

		expect(summary.generatedAt).toMatch(
			/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
		);
		expect(summaryRaw).toBe(`${JSON.stringify(summary, null, 2)}\n`);

		const { generatedAt: _generatedAt, ...rest } = summary;
		expect(rest).toEqual({
			inputFiles: [DOK_FILE, OCT_FILE],
			totals: {
				linesRead: 15,
				linesAccepted: 6,
				linesRejected: 9,
				orders: 4,
				units: 11,
				revenueEgp: 478.25,
			},
			rejectsByReason: {
				...zeroReasons(),
				missing_field: 2,
				bad_date: 1,
				bad_phone: 1,
				bad_quantity: 1,
				bad_payment: 1,
				unknown_product: 1,
				duplicate_line: 2,
			},
			stores: [
				{
					storeId: "DOK",
					file: DOK_FILE,
					linesRead: 9,
					linesAccepted: 2,
					linesRejected: 7,
					rejectsByReason: {
						...zeroReasons(),
						missing_field: 1,
						bad_date: 1,
						bad_phone: 1,
						bad_quantity: 1,
						bad_payment: 1,
						unknown_product: 1,
						duplicate_line: 1,
					},
					orders: 1,
					units: 3,
					revenueEgp: 92.75,
					firstOrderAt: "2026-11-24T09:00",
					lastOrderAt: "2026-11-24T09:15",
				},
				{
					storeId: "OCT",
					file: OCT_FILE,
					linesRead: 6,
					linesAccepted: 4,
					linesRejected: 2,
					rejectsByReason: {
						...zeroReasons(),
						missing_field: 1,
						duplicate_line: 1,
					},
					orders: 3,
					units: 8,
					revenueEgp: 385.5,
					firstOrderAt: "2026-11-24T10:00",
					lastOrderAt: "2026-11-24T12:00",
				},
			],
			products: [
				{
					productCode: "NP-1009",
					name: "White eggs tray of 30",
					category: "Dairy",
					units: 1,
					revenueEgp: 210,
					unitsByStore: { DOK: 0, OCT: 1 },
				},
				{
					productCode: "NP-1001",
					name: "Full-cream milk 1 L",
					category: "Dairy",
					units: 3,
					revenueEgp: 126,
					unitsByStore: { DOK: 2, OCT: 1 },
				},
				{
					productCode: "NP-1008",
					name: "Labneh 250 g",
					category: "Dairy",
					units: 2,
					revenueEgp: 98.5,
					unitsByStore: { DOK: 0, OCT: 2 },
				},
				{
					productCode: "NP-1003",
					name: "Plain yoghurt 105 g",
					category: "Dairy",
					units: 5,
					revenueEgp: 43.75,
					unitsByStore: { DOK: 1, OCT: 4 },
				},
			],
		});

		const rejectsRaw = await readFile(join(outDir, "rejects.csv"), "utf8");
		expect(rejectsRaw).toBe(
			[
				"file,line,order_id,product_code,reason",
				"orders_DOK_2026-11-24.csv,4,NP-DOK-1,NP-1001,duplicate_line",
				"orders_DOK_2026-11-24.csv,5,NP-DOK-2,NP-1003,missing_field",
				"orders_DOK_2026-11-24.csv,6,NP-DOK-3,NP-1001,bad_date",
				"orders_DOK_2026-11-24.csv,7,NP-DOK-4,NP-1003,bad_phone",
				"orders_DOK_2026-11-24.csv,8,NP-DOK-5,NP-1001,bad_quantity",
				"orders_DOK_2026-11-24.csv,9,NP-DOK-6,NP-1003,bad_payment",
				"orders_DOK_2026-11-24.csv,10,NP-DOK-7,NP-9999,unknown_product",
				"orders_OCT_2026-11-24.csv,6,NP-OCT-2,NP-1001,duplicate_line",
				"orders_OCT_2026-11-24.csv,7,NP-OCT-3,,missing_field",
				"",
			].join("\n"),
		);

		const outputText = [
			result.stdout,
			result.stderr,
			summaryRaw,
			rejectsRaw,
		].join("\n");

		expect(outputText).not.toContain("01012345678");
		expect(outputText).not.toContain("010-1234-5678");
	});

	it("exits 1 with one-line error when input folder is missing", () => {
		const missingDir = join(tempRoot, "missing");
		const result = runCli([
			"--input",
			missingDir,
			"--out",
			join(tempRoot, "out"),
		]);

		expect(result.status).toBe(1);
		expect(result.stdout).toBe("");
		expect(result.stderr.trim()).toBe(
			`Error: Input folder not found: ${missingDir}`,
		);
		expect(result.stderr).not.toContain("    at ");
	});

	it("exits 1 with one-line error when products.csv is missing", async () => {
		const inputDir = join(tempRoot, "input");
		await mkdir(inputDir, { recursive: true });
		await writeFile(join(inputDir, DOK_FILE), "x", "utf8");

		const result = runCli([
			"--input",
			inputDir,
			"--out",
			join(tempRoot, "out"),
		]);

		expect(result.status).toBe(1);
		expect(result.stdout).toBe("");
		expect(result.stderr.trim()).toBe(
			`Error: Missing products.csv in ${inputDir}`,
		);
		expect(result.stderr).not.toContain("    at ");
	});

	it("exits 1 with one-line error when no order files exist", async () => {
		const inputDir = join(tempRoot, "input");
		await mkdir(inputDir, { recursive: true });
		await writeFile(join(inputDir, "products.csv"), "x", "utf8");

		const result = runCli([
			"--input",
			inputDir,
			"--out",
			join(tempRoot, "out"),
		]);

		expect(result.status).toBe(1);
		expect(result.stdout).toBe("");
		expect(result.stderr.trim()).toBe(
			`Error: No order files found in ${inputDir}`,
		);
		expect(result.stderr).not.toContain("    at ");
	});
});
