import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../common/crypto/crypto.util';

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_FULL_NAME?.trim() || 'GATHER Platform Admin';

  if (!email || !password) {
    console.error(
      'ERROR: ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required.',
    );
    console.error(
      'Example: ADMIN_EMAIL=admin@gather.example ADMIN_PASSWORD="..." npm --workspace=@gather/api run admin:bootstrap',
    );
    process.exit(1);
  }

  if (password.length < 12) {
    console.error('ERROR: ADMIN_PASSWORD must be at least 12 characters long.');
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const passwordHash = await hashPassword(password);
    const admin = await prisma.user.upsert({
      where: { email },
      update: {
        fullName,
        passwordHash,
        isPlatformAdmin: true,
        emailVerified: true,
        emailVerifiedAt: new Date(),
      },
      create: {
        email,
        fullName,
        passwordHash,
        isPlatformAdmin: true,
        emailVerified: true,
        emailVerifiedAt: new Date(),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        isPlatformAdmin: true,
      },
    });

    console.log(
      JSON.stringify({
        status: 'ok',
        message: 'Platform administrator account bootstrapped.',
        admin,
      }),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Bootstrap failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
