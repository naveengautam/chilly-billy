import { BillingInterval } from '@prisma/client';

export function addBillingPeriod(
  start: Date,
  interval: BillingInterval,
  intervalCount = 1,
): Date {
  const end = new Date(start);

  switch (interval) {
    case BillingInterval.DAY:
      end.setUTCDate(end.getUTCDate() + intervalCount);
      break;
    case BillingInterval.WEEK:
      end.setUTCDate(end.getUTCDate() + 7 * intervalCount);
      break;
    case BillingInterval.MONTH:
      end.setUTCMonth(end.getUTCMonth() + intervalCount);
      break;
    case BillingInterval.YEAR:
      end.setUTCFullYear(end.getUTCFullYear() + intervalCount);
      break;
    default:
      end.setUTCMonth(end.getUTCMonth() + intervalCount);
  }

  return end;
}

export function formatMoney(cents: number, currency = 'usd'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}
