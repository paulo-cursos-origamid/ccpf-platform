-- Adiciona o estado temporário de inativação para contas.
-- O novo valor preserva os registros e o histórico financeiro existentes.
ALTER TYPE "AccountStatus" ADD VALUE 'INACTIVE';
