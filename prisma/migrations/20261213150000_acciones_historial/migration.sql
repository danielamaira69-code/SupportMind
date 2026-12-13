-- Nuevas acciones del historial: editar, borrado lógico y valoración.
-- Prisma genera exactamente este SQL al añadir valores a un enum.
ALTER TYPE "HistoryAction" ADD VALUE 'EDITED';
ALTER TYPE "HistoryAction" ADD VALUE 'DELETED';
ALTER TYPE "HistoryAction" ADD VALUE 'SATISFACTION_RATED';
