# Expected results for the 24 November 2026 files

Our finance team checked these numbers by hand. When your tool follows the rules in output_format.md, `summary.json` must show exactly these values (except `generatedAt`), and `rejects.csv` must have one row per rejected line.

## Lines, orders and sales per store

| Store | File | Lines read | Accepted | Rejected | Orders | Units | Revenue EGP | First order | Last order |
|---|---|---|---|---|---|---|---|---|---|
| DOK (Dokki) | orders_DOK_2026-11-24.csv | 84 | 67 | 17 | 30 | 121 | 7855.00 | 2026-11-24T09:02 | 2026-11-24T22:08 |
| MAA (Maadi) | orders_MAA_2026-11-24.csv | 117 | 99 | 18 | 24 | 151 | 9804.25 | 2026-11-24T08:00 | 2026-11-24T23:43 |
| NSR (Nasr City) | orders_NSR_2026-11-24.csv | 98 | 83 | 15 | 32 | 123 | 7428.00 | 2026-11-24T08:21 | 2026-11-24T23:25 |
| OCT (6th of October City) | orders_OCT_2026-11-24.csv | 66 | 54 | 12 | 21 | 89 | 5356.50 | 2026-11-24T09:47 | 2026-11-24T22:10 |
| **All** | 4 files | 365 | 303 | 62 | 107 | 484 | 30443.75 | - | - |

## Rejected lines by reason

| Store | missing_field | bad_date | bad_phone | bad_quantity | bad_payment | unknown_product | duplicate_line | too_many_lines | Total |
|---|---|---|---|---|---|---|---|---|---|
| DOK | 3 | 3 | 2 | 2 | 1 | 2 | 4 | 0 | 17 |
| MAA | 3 | 2 | 2 | 2 | 1 | 3 | 3 | 2 | 18 |
| NSR | 2 | 4 | 2 | 2 | 1 | 2 | 2 | 0 | 15 |
| OCT | 1 | 2 | 2 | 2 | 1 | 2 | 2 | 0 | 12 |
| **All** | 9 | 11 | 8 | 8 | 4 | 9 | 11 | 2 | 62 |

Products with at least one accepted unit: 45 of 45 in the catalogue.

## Top 5 products by revenue (all stores)

| Rank | Product code | Name | Units | Revenue EGP | Units by store (DOK, MAA, NSR, OCT) |
|---|---|---|---|---|---|
| 1 | NP-1041 | Laundry powder 2.5 kg | 19 | 3591.00 | 6, 8, 2, 3 |
| 2 | NP-1009 | White eggs tray of 30 | 10 | 2100.00 | 4, 5, 1, 0 |
| 3 | NP-1039 | Whole chicken 1.2 kg | 10 | 1980.00 | 1, 2, 4, 3 |
| 4 | NP-1027 | Sunflower oil 1.5 L | 14 | 1890.00 | 0, 3, 6, 5 |
| 5 | NP-1031 | Instant coffee 100 g | 9 | 1485.00 | 0, 4, 3, 2 |
