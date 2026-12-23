import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);

  const account = await prisma.account.upsert({
    where: { slug: 'demo' },
    update: {},
    create: {
      name: 'Demo Account',
      slug: 'demo',
    },
  });

  await prisma.user.upsert({
    where: { email: 'demo@chillybilly.local' },
    update: {
      passwordHash,
      accountId: account.id,
      role: 'OWNER',
    },
    create: {
      accountId: account.id,
      email: 'demo@chillybilly.local',
      name: 'Demo Owner',
      passwordHash,
      role: 'OWNER',
    },
  });

  let taxRate = await prisma.taxRate.findFirst({
    where: { accountId: account.id, name: 'US Sales Tax' },
  });
  if (!taxRate) {
    taxRate = await prisma.taxRate.create({
      data: {
        accountId: account.id,
        name: 'US Sales Tax',
        percentage: 8.25,
        inclusive: false,
      },
    });
  }

  await prisma.account.update({
    where: { id: account.id },
    data: { defaultTaxRateId: taxRate.id },
  });

  const existingCoupon = await prisma.coupon.findUnique({
    where: {
      accountId_code: {
        accountId: account.id,
        code: 'WELCOME10',
      },
    },
  });
  if (!existingCoupon) {
    await prisma.coupon.create({
      data: {
        accountId: account.id,
        code: 'WELCOME10',
        type: 'PERCENT',
        percentOff: 10,
        maxRedemptions: 1000,
      },
    });
  }

  const existingProduct = await prisma.product.findFirst({
    where: {
      accountId: account.id,
      name: 'Starter Plan',
    },
  });

  if (!existingProduct) {
    await prisma.product.create({
      data: {
        accountId: account.id,
        name: 'Starter Plan',
        description: 'MVP starter subscription for B2B SaaS',
        prices: {
          create: [
            {
              nickname: 'Monthly',
              currency: 'usd',
              unitAmountCents: 2900,
              pricingModel: 'FLAT_RATE',
              billingInterval: 'MONTH',
            },
            {
              nickname: 'Yearly',
              currency: 'usd',
              unitAmountCents: 29000,
              pricingModel: 'FLAT_RATE',
              billingInterval: 'YEAR',
            },
            {
              nickname: 'Usage',
              currency: 'usd',
              unitAmountCents: 5,
              pricingModel: 'USAGE_BASED',
              billingInterval: 'MONTH',
            },
          ],
        },
      },
    });
  }

  const growth = await prisma.product.findFirst({
    where: { accountId: account.id, name: 'Growth Plan' },
  });
  if (!growth) {
    await prisma.product.create({
      data: {
        accountId: account.id,
        name: 'Growth Plan',
        description: 'Higher tier for scaling teams',
        prices: {
          create: [
            {
              nickname: 'Monthly',
              currency: 'usd',
              unitAmountCents: 7900,
              pricingModel: 'FLAT_RATE',
              billingInterval: 'MONTH',
            },
          ],
        },
      },
    });
  }

  console.log(`Seeded account: ${account.id} (${account.slug})`);
  console.log('Login: demo@chillybilly.local / password123');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
