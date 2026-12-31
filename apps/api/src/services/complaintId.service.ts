import { Prisma } from '@prisma/client';
import crypto from 'node:crypto';

/**
 * Generates a permanent, concurrency-safe district complaint ID inside an active Prisma transaction.
 * Format: NS-<DISTRICT_CODE>-<YEAR>-<6_DIGIT_SEQ> e.g. NS-GKP-2026-000001
 */
export async function generateDistrictComplaintNumber(
  tx: Prisma.TransactionClient,
  districtId: string,
  districtCode: string,
  year = new Date().getUTCFullYear()
): Promise<string> {
  const id = crypto.randomUUID();
  const rows = await tx.$queryRaw<Array<{ last_value: number }>>`
    INSERT INTO complaint_sequences (id, district_id, year, last_value, updated_at)
    VALUES (${id}, ${districtId}, ${year}, 1, NOW())
    ON CONFLICT (district_id, year)
    DO UPDATE SET
      last_value = complaint_sequences.last_value + 1,
      updated_at = NOW()
    RETURNING last_value
  `;

  const seq = rows[0]?.last_value ?? 1;
  return `NS-${districtCode.toUpperCase()}-${year}-${String(seq).padStart(6, '0')}`;
}
