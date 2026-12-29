# NilePantry Orders --- Sprint 1

NilePantry Orders is a static order-tracking website for NilePantry, an online grocery delivery business serving Cairo and Giza from four dark stores: Nasr City (NSR), Maadi (MAA), Dokki (DOK), and 6th of October City (OCT).

## Live website

[View the deployed order status page](https://zakzap16.github.io/nilepantry-orders/)

## Project objectives

- Illustrate the proposed network architecture and communication protocols.
- Explore DNS, TCP, TLS, HTTP and HTTPS using curl and Wireshark.
- Explore REST API methods and response codes using Postman.
- Build an accessible, responsive order status page using HTML and CSS.

## Repository structure

```text
nilepantry-orders/
├── README.md
├── .github/workflows/
│   └── deploy-pages.yml
├── FS-S1_starter_files/
│   ├── architecture_notes.md
│   ├── brand_notes.md
│   ├── order_NP-MAA-29874.json
│   └── order_status_wireframe.txt
├── web/
│   └── order-status/
│       ├── index.html
│       └── styles.css
├── postman/
│   └── nilepantry-api-exploration.postman_collection.json
├── network/
│   ├── landscape-diagram.png
│   ├── curl/
│   └── wireshark/
└── docs/
    └── landscape_report.pdf
```

## Running locally

Clone the repository:

```bash
git clone https://github.com/ZakZap16/nilepantry-orders.git
cd nilepantry-orders
```

Open `web/order-status/index.html` in a web browser.

No dependencies, installation or build step are required.

## Order status page

The page displays order `NP-MAA-29874` using the supplied order data, including:

- Order status and estimated arrival.
- Delivery progress and timestamps.
- Ordered products and payment summary.
- Store, customer and rider information.
- Customer support form.

The page uses semantic HTML, accessible form labels, keyboard focus indicators, a skip link and mobile-first responsive CSS.

Responsive layouts were checked at 360px, 768px and 1280px.

The page is a static prototype. The support form is not connected to a backend.

## Network architecture and testing

The proposed architecture diagram is located in `network/landscape-diagram.png`. It labels the protocol and port on each flow, maps the flows to the TCP/IP layers (Application, Transport, Internet and Link), and marks where TLS starts (client device) and ends (CDN edge and API load balancer).

The `network/curl/` directory contains evidence of DNS lookup, request timing, GET, HEAD, POST, not-found responses and plain HTTP requests.

The `network/wireshark/` directory contains:

- `https-to-api.pcapng`
- `plain-http.pcapng`

The captures demonstrate DNS resolution, TCP connection establishment, TLS negotiation and the difference between encrypted HTTPS and unencrypted HTTP traffic. The plain HTTP capture contains the readable `GET / HTTP/1.1` request to port 80 only; the readable HTTP response is shown in the curl plain-HTTP output.

The NilePantry `.example` hostnames represent proposed infrastructure rather than publicly deployed services.

## Postman API exploration

Import `postman/nilepantry-api-exploration.postman_collection.json` into Postman.

DummyJSON was used as a substitute because JSONPlaceholder was not reachable during testing.

Set the collection variable `baseUrl` to:

```text
https://dummyjson.com
```

The collection explores GET, POST, PUT, PATCH and DELETE requests, including a not-found response. Requests include response assertions.

DummyJSON simulates write operations; changes are not permanently stored. These requests demonstrate REST concepts rather than a deployed NilePantry backend.

## Validation and accessibility

Check Result

---

W3C Nu HTML Checker Zero errors
Lighthouse Performance 100/100
Lighthouse Accessibility 100/100
Lighthouse Best Practices 96/100
Lighthouse SEO 100/100

Lighthouse was run against the deployed website using mobile testing. The accessibility score exceeds the required minimum of 90.

## Deployment

The static website is published through GitHub Pages using a GitHub Actions workflow.

## Project report

The accompanying eight-page Sprint 1 report documents the network landscape, curl and Wireshark evidence, REST API exploration, architecture questions, responsive layouts and validation results.

## AI-use disclosure

AI assistance was used for project guidance, drafting and refining documentation, reviewing HTML and CSS code, and assisting with the GitHub Pages deployment workflow. The project also includes manually collected testing evidence, browser screenshots and validation results.

# Sprint 2 --- Order File Processor

Sprint 2 adds a strict TypeScript command-line tool that processes NilePantry order CSV files. It cleans and validates each order line, rejects bad lines with one reason, aggregates accepted sales, and writes `out/summary.json` and `out/rejects.csv`.

The Sprint 1 static page and GitHub Pages workflow are unchanged.

## Sprint 2 structure

```text
src/cli/
├── types.ts
├── csv.ts
├── dates.ts
├── catalogue.ts
├── order-validator.ts
├── summary-builder.ts
└── index.ts
tests/cli/
├── csv.test.ts
├── dates.test.ts
├── catalogue.test.ts
├── order-validator.test.ts
├── summary-builder.test.ts
├── end-to-end.test.ts
└── fixtures/
    ├── products.csv
    ├── orders_DOK_2026-11-24.csv
    └── orders_OCT_2026-11-24.csv
data/
├── products.csv
├── orders_DOK_2026-11-24.csv
├── orders_MAA_2026-11-24.csv
├── orders_NSR_2026-11-24.csv
└── orders_OCT_2026-11-24.csv
out/
├── summary.json
└── rejects.csv
```

## Sprint 2 commands

Install dependencies and build:

```powershell
npm install
npm run build
```

Run with the default input and output folders (`--input data --out out`):

```powershell
npm run orders
```

Run directly with custom folders:

```powershell
node dist/cli/index.js --input data --out out
node dist/cli/index.js --input path\to\input --out path\to\output
```

The CLI also accepts `--input=path` and `--out=path`.

Run tests and coverage:

```powershell
npm test
npx jest --coverage
```

Exit codes:
- `0` when processing finishes. Rejected lines are normal output, not a failed run.
- `1` with a one-line error and no stack trace when the input folder is missing, `products.csv` is missing, or no `orders_*.csv` files exist.

## Input and output

Input files:
- `products.csv`: `product_code,name,category,unit,price_egp`.
- `orders_<STORE>_<YYYY-MM-DD>.csv`: `order_id,store_id,ordered_at,customer_area,customer_phone,product_code,quantity,payment_method`.

The store code for every line comes from the order file name, not from the row `store_id`.

The tool cleans input before validation:
- Removes a UTF-8 BOM.
- Splits lines on LF and CRLF.
- Skips blank or whitespace-only lines while keeping physical line numbers.
- Trims header names and values.
- Reads columns by header name, so reordered columns work.
- Treats missing trailing values as empty strings.

Validation checks run in this fixed order, and the first failure gives the only reason:

1. `missing_field`
2. `bad_date`
3. `bad_phone`
4. `bad_quantity`
5. `bad_payment`
6. `unknown_product`
7. `duplicate_line`
8. `too_many_lines`

Accepted dates use Cairo local time and one of two strict formats:
- `YYYY-MM-DD HH:mm` or `YYYY-MM-DDTHH:mm`, with optional `:ss`.
- `DD/MM/YYYY HH:mm`.

Normalised dates use `YYYY-MM-DDTHH:mm`. Impossible dates such as 31 November are rejected rather than being rolled over by JavaScript `Date`.

Outputs:
- `out/summary.json`: pretty-printed with 2 spaces. Contains run metadata, totals, all 8 reject reason counts, store summaries, and products with at least one accepted unit.
- `out/rejects.csv`: columns `file,line,order_id,product_code,reason`, sorted by file A-Z then line number.

## Privacy

Customer phone numbers are used only for the `bad_phone` check. They are not part of accepted `OrderLine` or `Reject` output shapes and never appear in `summary.json`, `rejects.csv`, or the console report.

## Results for the 24 November 2026 files

The generated outputs match `FS-S2_starter_files/expected_counts.md` exactly, except for the dynamic `generatedAt` timestamp.

### Store totals

| Store | File | Lines read | Accepted | Rejected | Orders | Units | Revenue EGP | First order | Last order |
|---|---|---|---:|---:|---:|---:|---:|---:|---|---|
| DOK | orders_DOK_2026-11-24.csv | 84 | 67 | 17 | 30 | 121 | 7855.00 | 2026-11-24T09:02 | 2026-11-24T22:08 |
| MAA | orders_MAA_2026-11-24.csv | 117 | 99 | 18 | 24 | 151 | 9804.25 | 2026-11-24T08:00 | 2026-11-24T23:43 |
| NSR | orders_NSR_2026-11-24.csv | 98 | 83 | 15 | 32 | 123 | 7428.00 | 2026-11-24T08:21 | 2026-11-24T23:25 |
| OCT | orders_OCT_2026-11-24.csv | 66 | 54 | 12 | 21 | 89 | 5356.50 | 2026-11-24T09:47 | 2026-11-24T22:10 |
| **All** | **4 files** | **365** | **303** | **62** | **107** | **484** | **30443.75** | - | - |

### Rejected lines by reason

| Store | missing_field | bad_date | bad_phone | bad_quantity | bad_payment | unknown_product | duplicate_line | too_many_lines | Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| DOK | 3 | 3 | 2 | 2 | 1 | 2 | 4 | 0 | 17 |
| MAA | 3 | 2 | 2 | 2 | 1 | 3 | 3 | 2 | 18 |
| NSR | 2 | 4 | 2 | 2 | 1 | 2 | 2 | 0 | 15 |
| OCT | 1 | 2 | 2 | 2 | 1 | 2 | 2 | 0 | 12 |
| **All** | **9** | **11** | **8** | **8** | **4** | **9** | **11** | **2** | **62** |

Products with at least one accepted unit: **45 of 45**.

### Top 5 products by revenue

| Rank | Product code | Name | Units | Revenue EGP | Units by store (DOK, MAA, NSR, OCT) |
|---:|---|---|---:|---:|---|
| 1 | NP-1041 | Laundry powder 2.5 kg | 19 | 3591.00 | 6, 8, 2, 3 |
| 2 | NP-1009 | White eggs tray of 30 | 10 | 2100.00 | 4, 5, 1, 0 |
| 3 | NP-1039 | Whole chicken 1.2 kg | 10 | 1980.00 | 1, 2, 4, 3 |
| 4 | NP-1027 | Sunflower oil 1.5 L | 14 | 1890.00 | 0, 3, 6, 5 |
| 5 | NP-1031 | Instant coffee 100 g | 9 | 1485.00 | 0, 4, 3, 2 |

## Design decisions

- **No CSV or date libraries:** CSV reading and strict date validation are implemented locally to control BOM handling, line numbering, trimming, header-based reading, and calendar validation.
- **All money in integer piastres:** prices are parsed as whole piastres. Revenue is accumulated as integers and divided by 100 only when output is built, avoiding floating-point drift.
- **Per-file validator state:** each order file gets a fresh `OrderValidator`. Duplicate pairs and 30-line counters therefore never leak between stores.
- **Accepted lines only update state:** rejected lines do not reserve duplicate pairs and do not count toward the 30-line limit.
- **Header-name parsing:** reordered files such as the OCT export work without positional assumptions.
- **Async filesystem only:** production code uses `node:fs/promises`. Order files are read in parallel with `Promise.all`, with one validator per file.
- **Deterministic sorting:** files, stores, products, rejects, and console counts use explicit string comparison and numeric ordering, independent of machine locale.
- **Privacy by type shape:** phone numbers are validated but never stored in `OrderLine`, `Reject`, `Summary`, or report structures.
- **Test layers:** unit tests cover CSV cleaning, dates, catalogue parsing, validation priority, duplicate and 30-line rules, and summary aggregation. An end-to-end test spawns the built CLI against a 15-line fixture set and checks both successful output and the three exit-code-1 failure cases.

## Test coverage

Coverage command:

```powershell
npx jest --coverage
```

Result: **6 test suites passed, 111 tests passed**.

| File | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| All measured files | 99.12% | 86.90% | 100.00% | 99.09% |
| `catalogue.ts` | 95.83% | 50.00% | 100.00% | 95.83% |
| `csv.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `dates.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `order-validator.ts` | 100.00% | 94.73% | 100.00% | 100.00% |
| `summary-builder.ts` | 98.66% | 83.33% | 100.00% | 98.66% |
| `types.ts` | 100.00% | 100.00% | 100.00% | 100.00% |

Line coverage is **99.09%**, above the required minimum of 70%. `src/cli/index.ts` is exercised by the end-to-end test through a child process, so Jest does not include it in the in-process coverage table.

## Sprint 2 AI-use disclosure

AI assistance was used for implementation guidance, code review, test design, and documentation drafting. The project was built, tested, and verified locally, including the end-to-end CLI test, real input-file results, coverage run, privacy checks, and generated output inspection.
