-- Armazena a capacidade nominal do tanque em litros.
-- NULL mantém compatibilidade com veículos cadastrados anteriormente.

ALTER TABLE "Vehicle"
ADD COLUMN "tankCapacity" DECIMAL(7, 2);
