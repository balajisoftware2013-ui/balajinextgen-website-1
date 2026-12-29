CREATE TABLE IF NOT EXISTS gst_subscription_invoice (
 invoice_no TEXT PRIMARY KEY, account_id TEXT NOT NULL, provider_payment_id TEXT NOT NULL UNIQUE,
 order_id TEXT NOT NULL UNIQUE, plan TEXT NOT NULL CHECK(plan IN ('monthly','quarterly','yearly','launch')),
 amount_paise INTEGER NOT NULL CHECK(amount_paise > 0), paid_at TEXT NOT NULL,
 valid_until TEXT NOT NULL, customer_name TEXT NOT NULL, customer_email TEXT NOT NULL,
 tax_paise INTEGER NOT NULL CHECK(tax_paise >= 0)
);
CREATE INDEX IF NOT EXISTS gst_invoice_account ON gst_subscription_invoice(account_id,paid_at);
