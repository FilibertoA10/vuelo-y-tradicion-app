-- Migración para bases de datos que YA existen (con datos).
-- Si creas la base desde cero con init.sql, NO necesitas ejecutar esto.
-- Uso:  mysql -u root -p vuelo_y_tradicion < database/migracion_registro.sql
ALTER TABLE artisans
  ADD COLUMN is_approved BOOLEAN NOT NULL DEFAULT TRUE AFTER profile_image_url;
-- Los talleres que ya existen quedan aprobados (DEFAULT TRUE).
