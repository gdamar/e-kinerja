const { PrismaClient } = require('@prisma/client');
const identity = require('./seeds/identity');
const leavePerformance = require('./seeds/leave-performance');
const reports = require('./seeds/reports');
const tasks = require('./seeds/tasks');

const prisma = new PrismaClient();

const seedData = {
  ...identity,
  ...leavePerformance,
  ...reports,
  ...tasks,
};

async function main() {
  const inserted = await prisma.$transaction(async (transaction) => {
    const counts = {};
    counts.roles = (
      await transaction.role.createMany({
        data: seedData.roles,
        skipDuplicates: true,
      })
    ).count;
    counts.masterPetugas = (
      await transaction.masterPetugas.createMany({
        data: seedData.masterPetugas,
        skipDuplicates: true,
      })
    ).count;
    counts.cuti = (
      await transaction.cuti.createMany({
        data: seedData.cuti,
        skipDuplicates: true,
      })
    ).count;
    counts.laporanHeader = (
      await transaction.laporanHeader.createMany({
        data: seedData.laporanHeader,
        skipDuplicates: true,
      })
    ).count;
    counts.tugasHeader = (
      await transaction.tugasHeader.createMany({
        data: seedData.tugasHeader,
        skipDuplicates: true,
      })
    ).count;
    counts.laporanTemplateConfig = (
      await transaction.laporanTemplateConfig.createMany({
        data: seedData.laporanTemplateConfig,
        skipDuplicates: true,
      })
    ).count;
    counts.penilaian = (
      await transaction.penilaian.createMany({
        data: seedData.penilaian,
        skipDuplicates: true,
      })
    ).count;
    counts.tugasLog = (
      await transaction.tugasLog.createMany({
        data: seedData.tugasLog,
        skipDuplicates: true,
      })
    ).count;
    counts.penilaianBanding = (
      await transaction.penilaianBanding.createMany({
        data: seedData.penilaianBanding,
        skipDuplicates: true,
      })
    ).count;
    counts.tugasPetugas = (
      await transaction.tugasPetugas.createMany({
        data: seedData.tugasPetugas,
        skipDuplicates: true,
      })
    ).count;
    counts.laporanItem = (
      await transaction.laporanItem.createMany({
        data: seedData.laporanItem,
        skipDuplicates: true,
      })
    ).count;

    await transaction.$queryRaw`
      SELECT setval(
        pg_get_serial_sequence('public.roles', 'id')::regclass,
        COALESCE(MAX(id), 1),
        MAX(id) IS NOT NULL
      )
      FROM public.roles
    `;

    return counts;
  });

  const insertedRows = Object.values(inserted).reduce(
    (total, count) => total + count,
    0,
  );
  console.info(`Seed complete: inserted ${insertedRows} rows.`);
  for (const [table, count] of Object.entries(inserted)) {
    console.info(`  ${table}: ${count}`);
  }
}

main()
  .catch((error) => {
    console.error('Prisma seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
