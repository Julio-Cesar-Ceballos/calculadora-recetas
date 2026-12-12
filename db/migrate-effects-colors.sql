-- Migración para agregar efectos y colores a banner_settings
-- Ejecutar con: turso db shell calculadora-rentabilidad < db/migrate-effects-colors.sql

-- Agregar columnas de efectos (si no existen)
ALTER TABLE banner_settings ADD COLUMN effect_illumination INTEGER NOT NULL DEFAULT 0;
ALTER TABLE banner_settings ADD COLUMN effect_flicker INTEGER NOT NULL DEFAULT 0;
ALTER TABLE banner_settings ADD COLUMN effect_pulsate INTEGER NOT NULL DEFAULT 0;

-- Agregar columnas de colores (si no existen)
ALTER TABLE banner_settings ADD COLUMN light_primary TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN light_accent TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN light_bg TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN light_text TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN dark_primary TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN dark_accent TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN dark_bg TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN dark_text TEXT DEFAULT '';

-- Agregar columna de color de gradiente (si no existe)
ALTER TABLE banner_settings ADD COLUMN gradient_color TEXT DEFAULT '';
