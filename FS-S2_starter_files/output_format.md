# Order File Processor: input rules and output format

From: Mariam Fathy - Head of Engineering, NilePantry

## The input folder

| File | What it is |
|------|------------|
| `products.csv` | Our catalogue. Columns: `product_code,name,category,unit,price_egp`. SKUs look like `NP-1001`. This file is clean. |
| `orders_<STORE>_<YYYY-MM-DD>.csv` | One file per dark store per day. The store code in the file name is the store for every line in that file: NSR (Nasr City), MAA (Maadi), DOK (Dokki), OCT (6th of October City). |

Order file columns (all 8 are required): `order_id, store_id, ordered_at, customer_area, customer_phone, product_code, quantity, payment_method`.
One line is one order line: one product in one order. An order usually has several lines with the same `order_id`.
No value contains a comma or a double quote, so you may split each line on commas.

## Known problems in the files

- The 6th of October City (OCT) system writes the same columns in a different order. Read columns by header name, never by position.
- The Dokki (DOK) file is saved from Excel: it starts with a UTF-8 BOM (an invisible character, U+FEFF, before the first header name), uses Windows line endings (CRLF) and has empty lines.
- Some values have extra spaces around them (mostly in OCT).
- Each store's system writes dates in its own format, and Dokki mixes 2 formats.
- Bad data in every file: impossible dates, empty values, wrong phone numbers, bad quantities, unknown payment methods, product codes that are not in the catalogue, and duplicate lines. One Maadi order has more lines than we allow.

## Cleaning, before any check

1. Remove the BOM if the file starts with one.
2. Split the text into lines on both LF and CRLF line endings.
3. Skip empty lines (nothing, or only spaces). They are not read, accepted or rejected, but they still count for line numbers.
4. Trim the spaces around every value (and around every header name).
5. If a line has fewer values than the header, the missing values are empty.

## Checks, in this order

The first check that fails gives the reason. Each rejected line gets exactly one reason.

| # | Reason code | The line is rejected when |
|---|-------------|---------------------------|
| 1 | `missing_field` | Any of the 8 columns is empty after trimming (this includes lines with too few values). |
| 2 | `bad_date` | `ordered_at` is not a real date and time in one of the 2 accepted formats below. |
| 3 | `bad_phone` | `customer_phone` is not an Egyptian mobile number: exactly 11 digits, starting with 010, 011, 012 or 015. No spaces, dashes or +20 country code. |
| 4 | `bad_quantity` | `quantity` is not a whole number from 1 to 20 written with digits only. So `-2`, `0`, `1.5`, `two` and `25` are all bad. |
| 5 | `bad_payment` | `payment_method` is not exactly `cash`, `card` or `wallet` (lowercase). |
| 6 | `unknown_product` | `product_code` is not in `products.csv` (exact match after trimming). |
| 7 | `duplicate_line` | An earlier **accepted** line in the same file has the same `order_id` and `product_code`, even if other values differ. Keep the first one, reject the later ones. |
| 8 | `too_many_lines` | The line passes every check above, but its order already has 30 accepted lines in this file. An order may have at most 30 lines, so the 31st and later lines are rejected. |

### Accepted date formats

All parts have leading zeros and use the 24-hour clock. Times are Cairo local time; do not convert time zones.

| Format | Pattern | Examples |
|--------|---------|----------|
| A | `YYYY-MM-DD HH:mm` or `YYYY-MM-DDTHH:mm`, with optional `:ss` | `2026-11-24 09:15`, `2026-11-24T09:15:00` |
| B | `DD/MM/YYYY HH:mm` (day first, always) | `24/11/2026 09:15` |

The values must be real: month 01 to 12, a day that exists in that month and year (2026 is not a leap year), hour 00 to 23, minute and second 00 to 59. Anything else is `bad_date`.
Be careful: JavaScript's `Date` quietly turns 31 November into 1 December. Your code must reject 31 November, not move it.
The normalised form of a valid date is `YYYY-MM-DDTHH:mm` (seconds dropped), for example `2026-11-24T09:15`.

## Calculations (accepted lines only)

| Field | How |
|-------|-----|
| `units` | Sum of `quantity`. |
| `revenueEgp` | Sum of `quantity x price_egp` (price from `products.csv`), rounded to 2 decimals. Tip: work in piastres (1 EGP = 100 piastres, whole numbers) and divide by 100 at the end. Adding decimals such as 8.75 + 49.25 in floating point can give results like 58.00000000000001. |
| `orders` | Number of different `order_id` values. |
| `firstOrderAt`, `lastOrderAt` | Earliest and latest normalised `ordered_at`. |

## Privacy

Customer phone numbers are personal data. Use them only for the `bad_phone` check. Never write them to `summary.json`, `rejects.csv` or the console.

## Output 1: `out/summary.json`

Pretty-printed with a 2-space indent. The values below only show the shape.

```json
{
  "generatedAt": "2026-11-25T06:00:00.000Z",
  "inputFiles": ["orders_DOK_2026-11-24.csv", "orders_MAA_2026-11-24.csv", "orders_NSR_2026-11-24.csv", "orders_OCT_2026-11-24.csv"],
  "totals": {
    "linesRead": 0, "linesAccepted": 0, "linesRejected": 0,
    "orders": 0, "units": 0, "revenueEgp": 0
  },
  "rejectsByReason": {
    "missing_field": 0, "bad_date": 0, "bad_phone": 0, "bad_quantity": 0,
    "bad_payment": 0, "unknown_product": 0, "duplicate_line": 0, "too_many_lines": 0
  },
  "stores": [
    {
      "storeId": "DOK",
      "file": "orders_DOK_2026-11-24.csv",
      "linesRead": 0, "linesAccepted": 0, "linesRejected": 0,
      "rejectsByReason": {
        "missing_field": 0, "bad_date": 0, "bad_phone": 0, "bad_quantity": 0,
        "bad_payment": 0, "unknown_product": 0, "duplicate_line": 0, "too_many_lines": 0
      },
      "orders": 0, "units": 0, "revenueEgp": 0,
      "firstOrderAt": "2026-11-24T08:00",
      "lastOrderAt": "2026-11-24T23:00"
    }
  ],
  "products": [
    {
      "productCode": "NP-1037",
      "name": "Chicken breast 1 kg",
      "category": "Meat and poultry",
      "units": 0,
      "revenueEgp": 0,
      "unitsByStore": { "DOK": 0, "MAA": 0, "NSR": 0, "OCT": 0 }
    }
  ]
}
```

Rules:
- `generatedAt` is the time of the run (ISO 8601, UTC). Tests should not compare it.
- `inputFiles` sorted A to Z.
- `linesRead` counts non-empty data lines (not the header). `linesAccepted + linesRejected = linesRead`.
- All 8 reason codes are always present, with 0 when there are none.
- `stores` sorted by `storeId` A to Z.
- `products` lists only products with at least 1 accepted unit, sorted by `revenueEgp` from high to low, then by `productCode` A to Z. `unitsByStore` has every store, with 0 when the store sold none.
- `revenueEgp` is a JSON number with at most 2 decimals, for example `7855.25`.

## Output 2: `out/rejects.csv`

Header: `file,line,order_id,product_code,reason`

- One row per rejected line.
- `line` is the line number in the input file: the header is line 1 and empty lines are counted, so it matches the line number you see in a text editor.
- `order_id` and `product_code` are trimmed; leave them empty when the value is missing.
- Sorted by `file` A to Z, then by `line`.

Example (made-up file, not real results):

```
file,line,order_id,product_code,reason
orders_TST_2026-11-01.csv,7,NP-TST-10012,NP-1001,bad_quantity
orders_TST_2026-11-01.csv,15,,NP-1015,missing_field
orders_TST_2026-11-01.csv,22,NP-TST-10019,NP-9999,unknown_product
```

## Command, console report and exit codes

```
npm run orders                                   (uses --input data --out out)
node dist/cli/index.js --input data --out out
```

After a run, print a short report like this (made-up numbers):

```
NilePantry order file processor
Read 4 order files and 45 products in 38 ms
DOK  read 50  accepted 45  rejected 5
MAA  read 60  accepted 52  rejected 8
NSR  read 55  accepted 50  rejected 5
OCT  read 40  accepted 37  rejected 3
Rejected by reason: missing_field 3, bad_date 4, bad_phone 3, bad_quantity 3, bad_payment 2, unknown_product 3, duplicate_line 2, too_many_lines 1
Wrote out/summary.json and out/rejects.csv
```

- Create the output folder if it does not exist.
- Exit code 0 when the run finishes. Rejected lines are normal, not an error.
- Exit code 1 with a clear one-line message (no stack trace) when the input folder does not exist, has no `orders_*.csv` files, or has no `products.csv`.
