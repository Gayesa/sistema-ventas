-- Idempotent migration: per-product IVA configuration on productos
ALTER TABLE productos
  ADD COLUMN IF NOT EXISTS aplica_iva BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS porcentaje_iva NUMERIC(5, 2) NOT NULL DEFAULT 0;
