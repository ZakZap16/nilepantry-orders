import { readCsv } from "./csv";
import type { Product } from "./types";

export class Catalogue {
	private readonly products: Map<string, Product>;

	private constructor(products: Map<string, Product>) {
		this.products = products;
	}

	static async load(filePath: string): Promise<Catalogue> {
		const rows = await readCsv(filePath);
		const products = new Map<string, Product>();

		for (const row of rows) {
			const productCode = row.fields.product_code ?? "";
			const pricePiastres = parsePriceToPiastres(row.fields.price_egp ?? "");

			products.set(productCode, {
				productCode,
				name: row.fields.name ?? "",
				category: row.fields.category ?? "",
				unit: row.fields.unit ?? "",
				pricePiastres,
			});
		}

		return new Catalogue(products);
	}
	get size(): number {
		return this.products.size;
	}

	has(code: string): boolean {
		return this.products.has(code);
	}

	productOf(code: string): Product {
		const product = this.products.get(code);
		if (product === undefined) {
			throw new Error(`Unknown product code: ${code}`);
		}
		return product;
	}
	priceOf(code: string): number {
		return this.productOf(code).pricePiastres;
	}
}

function parsePriceToPiastres(value: string): number {
	const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
	if (match === null) {
		throw new Error(`invalid product price: ${value}`);
	}
	const whole = Number(match[1]);
	const fraction = (match[2] ?? "").padEnd(2, "0");
	const piastres = whole * 100 + Number(fraction);
	return piastres;
}
