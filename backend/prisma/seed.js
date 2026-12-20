const fs = require('node:fs/promises');
const path = require('node:path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const allowedTables = new Set([
  'roles',
  'master_petugas',
  'cuti',
  'laporan_header',
  'tugas_header',
  'tugas_log',
  'laporan_item',
  'laporan_template_config',
  'penilaian',
  'penilaian_banding',
  'tugas_petugas',
]);

async function main() {
  const dumpPath = path.resolve(
    __dirname,
    '../database/migrations/supabase-data-backup.sql',
  );
  const dump = await fs.readFile(dumpPath, 'utf8');
  const statements = dump
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('INSERT INTO public.'));

  if (statements.length === 0) {
    throw new Error(`No INSERT statements found in ${dumpPath}`);
  }

  for (const statement of statements) {
    const match = /^INSERT INTO public\.([a-z_]+) \(/.exec(statement);
    if (!match || !allowedTables.has(match[1]) || !statement.endsWith(';')) {
      throw new Error(`Unexpected INSERT statement in ${dumpPath}`);
    }
  }

  const insertedRows = await prisma.$transaction(async (transaction) => {
    let rows = 0;
    for (const statement of statements) {
      rows += await transaction.$executeRawUnsafe(
        `${statement.slice(0, -1)} ON CONFLICT DO NOTHING`,
      );
    }

    await transaction.$queryRawUnsafe(`
      SELECT setval(
        pg_get_serial_sequence('public.roles', 'id')::regclass,
        COALESCE(MAX(id), 1),
        MAX(id) IS NOT NULL
      )
      FROM public.roles
    `);

    return rows;
  });

  console.info(
    `Processed ${statements.length} backup statements; inserted ${insertedRows} rows.`,
  );
}

main()
  .catch((error) => {
    console.error('Prisma seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
