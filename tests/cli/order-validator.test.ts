import { Catalogue } from "../../src/cli/catalogue";
import { readCsv } from "../../src/cli/csv";
import {
  isValidEgyptianPhone,
  OrderValidator,
  parsePaymentMethod,
  parseQuantity,
} from "../../src/cli/order-validator";
import type {
  CsvRow,
  OrderLine,
  Reject,
  RejectReason,
} from "../../src/cli/types";

const VALID_FIELDS: Record<string, string> = {
  order_id: "NP-TST-1",
  store_id: "TST",
  ordered_at: "24/11/2026 09:15",
  customer_area: "Maadi",
  customer_phone: "01012345678",
  product_code: "NP-1001",
  quantity: "2",
  payment_method: "cash",
};

function makeRow(
  overrides: Record<string, string> = {},
  line = 2
): CsvRow {
  return {
    line,
    fields: { ...VALID_FIELDS, ...overrides },
  };
}

function reasonOf(result: OrderLine | Reject): RejectReason | undefined {
  return "reason" in result ? result.reason : undefined;
}

function emptyReasonCounts(): Record<RejectReason, number> {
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

const PRIORITY_CASES: Array<
  [string, Record<string, string>, RejectReason]
> = [
  [
    "missing_field before bad_date",
    { ordered_at: "N/A", quantity: "" },
    "missing_field",
  ],
  [
    "bad_date before bad_quantity",
    { ordered_at: "31/11/2026 09:15", quantity: "-2" },
    "bad_date",
  ],
  [
    "bad_phone before bad_quantity",
    { customer_phone: "010-1234-5678", quantity: "-2" },
    "bad_phone",
  ],
  [
    "bad_quantity before bad_payment",
    { quantity: "0", payment_method: "Cash" },
    "bad_quantity",
  ],
  [
    "bad_payment before unknown_product",
    { payment_method: "Cash", product_code: "NP-9999" },
    "bad_payment",
  ],
];

const REAL_FILE_EXPECTATIONS: Array<{
  storeId: string;
  fileName: string;
  read: number;
  accepted: number;
  rejected: number;
  reasons: Record<RejectReason, number>;
}> = [
  {
    storeId: "DOK",
    fileName: "orders_DOK_2026-11-24.csv",
    read: 84,
    accepted: 67,
    rejected: 17,
    reasons: {
      missing_field: 3,
      bad_date: 3,
      bad_phone: 2,
      bad_quantity: 2,
      bad_payment: 1,
      unknown_product: 2,
      duplicate_line: 4,
      too_many_lines: 0,
    },
  },
  {
    storeId: "MAA",
    fileName: "orders_MAA_2026-11-24.csv",
    read: 117,
    accepted: 99,
    rejected: 18,
    reasons: {
      missing_field: 3,
      bad_date: 2,
      bad_phone: 2,
      bad_quantity: 2,
      bad_payment: 1,
      unknown_product: 3,
      duplicate_line: 3,
      too_many_lines: 2,
    },
  },
  {
    storeId: "NSR",
    fileName: "orders_NSR_2026-11-24.csv",
    read: 98,
    accepted: 83,
    rejected: 15,
    reasons: {
      missing_field: 2,
      bad_date: 4,
      bad_phone: 2,
      bad_quantity: 2,
      bad_payment: 1,
      unknown_product: 2,
      duplicate_line: 2,
      too_many_lines: 0,
    },
  },
  {
    storeId: "OCT",
    fileName: "orders_OCT_2026-11-24.csv",
    read: 66,
    accepted: 54,
    rejected: 12,
    reasons: {
      missing_field: 1,
      bad_date: 2,
      bad_phone: 2,
      bad_quantity: 2,
      bad_payment: 1,
      unknown_product: 2,
      duplicate_line: 2,
      too_many_lines: 0,
    },
  },
];

describe("isValidEgyptianPhone", () => {
  it.each(["01012345678", "01112345678", "01212345678", "01512345678"])(
    "accepts valid Egyptian mobile %s",
    (phone) => {
      expect(isValidEgyptianPhone(phone)).toBe(true);
    }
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
    }
  );
});

describe("parsePaymentMethod", () => {
  it.each(["cash", "card", "wallet"] as const)(
    "accepts payment method %s",
    (method) => {
      expect(parsePaymentMethod(method)).toBe(method);
    }
  );

  it.each(["Cash", "CASH", " cash", "bank", ""])(
    "rejects invalid payment method %s",
    (value) => {
      expect(parsePaymentMethod(value)).toBeNull();
    }
  );
});

describe("OrderValidator", () => {
  let catalogue: Catalogue;

  beforeAll(async () => {
    catalogue = await Catalogue.load("data/products.csv");
  });

  function createValidator(
    file = "orders_TST_2026-11-01.csv",
    storeId = "TST"
  ): OrderValidator {
    return new OrderValidator(catalogue, file, storeId);
  }

  it("accepts a valid line and returns normalized values without phone", () => {
    const result = createValidator().validate(makeRow());

    expect(result).toEqual({
      file: "orders_TST_2026-11-01.csv",
      line: 2,
      orderId: "NP-TST-1",
      storeId: "TST",
      orderedAt: "2026-11-24T09:15",
      customerArea: "Maadi",
      productCode: "NP-1001",
      quantity: 2,
      paymentMethod: "cash",
    });
    expect(JSON.stringify(result)).not.toContain("01012345678");
  });

  it("uses store code from the file, not the store_id column", () => {
    const result = createValidator(
      "orders_NSR_2026-11-24.csv",
      "NSR"
    ).validate(makeRow({ store_id: "WRONG" }));

    expect(result).toMatchObject({ storeId: "NSR" });
  });

  it.each([
    "order_id",
    "store_id",
    "ordered_at",
    "customer_area",
    "customer_phone",
    "product_code",
    "quantity",
    "payment_method",
  ])("rejects empty %s as missing_field", (field) => {
    const result = createValidator().validate(makeRow({ [field]: "" }));
    expect(reasonOf(result)).toBe("missing_field");
  });

  it.each([
    [
      "impossible date",
      { ordered_at: "31/11/2026 09:15" },
      "bad_date",
    ],
    [
      "invalid phone",
      { customer_phone: "010-1234-5678" },
      "bad_phone",
    ],
    [
      "wrong-case payment",
      { payment_method: "Cash" },
      "bad_payment",
    ],
    [
      "unknown product",
      { product_code: "NP-9999" },
      "unknown_product",
    ],
  ] as Array<[string, Record<string, string>, RejectReason]>)(
    "rejects %s with expected reason",
    (_label, overrides, expectedReason) => {
      const result = createValidator().validate(makeRow(overrides));
      expect(reasonOf(result)).toBe(expectedReason);
    }
  );

  it.each(["0", "-2", "1.5", "two", "21"])(
    "rejects invalid quantity %s as bad_quantity",
    (quantity) => {
      const result = createValidator().validate(makeRow({ quantity }));
      expect(reasonOf(result)).toBe("bad_quantity");
    }
  );

  it.each(PRIORITY_CASES)("applies %s", (_label, overrides, expected) => {
    const result = createValidator().validate(makeRow(overrides));
    expect(reasonOf(result)).toBe(expected);
  });

  it("rejects later duplicate order and product even when date differs", () => {
    const validator = createValidator();

    expect(reasonOf(validator.validate(makeRow()))).toBeUndefined();

    const duplicate = validator.validate(
      makeRow({ ordered_at: "2026-11-24T10:00" }, 3)
    );

    expect(duplicate).toEqual({
      file: "orders_TST_2026-11-01.csv",
      line: 3,
      orderId: "NP-TST-1",
      productCode: "NP-1001",
      reason: "duplicate_line",
    });
  });

  it("does not reserve duplicate state for a rejected line", () => {
    const validator = createValidator();

    const rejected = validator.validate(
      makeRow({ ordered_at: "31/11/2026 09:15" })
    );
    expect(reasonOf(rejected)).toBe("bad_date");

    const accepted = validator.validate(makeRow({}, 3));
    expect(reasonOf(accepted)).toBeUndefined();
  });

  it("allows 30 accepted lines per order and rejects the 31st", () => {
    const validator = createValidator();

    for (let index = 0; index < 30; index += 1) {
      const result = validator.validate(
        makeRow({ product_code: `NP-${1001 + index}` }, index + 2)
      );
      expect(reasonOf(result)).toBeUndefined();
    }

    const rejected = validator.validate(
      makeRow({ product_code: "NP-1031" }, 32)
    );
    expect(reasonOf(rejected)).toBe("too_many_lines");
  });

  it("checks duplicate_line before too_many_lines", () => {
    const validator = createValidator();

    for (let index = 0; index < 30; index += 1) {
      validator.validate(
        makeRow({ product_code: `NP-${1001 + index}` }, index + 2)
      );
    }

    const duplicate = validator.validate(
      makeRow({ product_code: "NP-1001" }, 32)
    );
    expect(reasonOf(duplicate)).toBe("duplicate_line");
  });

  it("keeps duplicate and line-count state separate per validator instance", () => {
    const firstFile = createValidator("orders_DOK_2026-11-24.csv", "DOK");
    const secondFile = createValidator("orders_MAA_2026-11-24.csv", "MAA");

    for (let index = 0; index < 30; index += 1) {
      firstFile.validate(
        makeRow({ product_code: `NP-${1001 + index}` }, index + 2)
      );
    }

    expect(
      reasonOf(firstFile.validate(makeRow({ product_code: "NP-1031" }, 32)))
    ).toBe("too_many_lines");

    expect(reasonOf(secondFile.validate(makeRow()))).toBeUndefined();
  });

  it("returns reject metadata and never includes phone", () => {
    const result = createValidator().validate(
      makeRow({ customer_phone: "0109999888" }, 9)
    );

    expect(result).toEqual({
      file: "orders_TST_2026-11-01.csv",
      line: 9,
      orderId: "NP-TST-1",
      productCode: "NP-1001",
      reason: "bad_phone",
    });
    expect(JSON.stringify(result)).not.toContain("0109999888");
  });

  it("matches exact expected rejection counts on all four real files", async () => {
    for (const expected of REAL_FILE_EXPECTATIONS) {
      const rows = await readCsv(`data/${expected.fileName}`);
      const validator = new OrderValidator(
        catalogue,
        expected.fileName,
        expected.storeId
      );
      const results = rows.map((row) => validator.validate(row));
      const rejects = results.filter(
        (result): result is Reject => "reason" in result
      );
      const counts = emptyReasonCounts();

      for (const reject of rejects) {
        counts[reject.reason] += 1;
      }

      expect({
        storeId: expected.storeId,
        read: results.length,
        accepted: results.length - rejects.length,
        rejected: rejects.length,
        reasons: counts,
      }).toEqual({
        storeId: expected.storeId,
        read: expected.read,
        accepted: expected.accepted,
        rejected: expected.rejected,
        reasons: expected.reasons,
      });
    }
  });
});
