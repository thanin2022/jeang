import { Prisma } from '@cashflow/database';

// แปลง Prisma.Decimal → number — เตือนว่า precision หายถ้าค่ามากกว่า 9e15
export function decimalToNumber(d: Prisma.Decimal | null | undefined): number {
  if (d === null || d === undefined) return 0;
  return d.toNumber();
}

export function sumDecimal(values: (Prisma.Decimal | null)[]): number {
  return values.reduce<number>(
    (sum, v) => sum + (v === null ? 0 : v.toNumber()),
    0,
  );
}
