const { Prisma } = require('@prisma/client');

const date = (value) => new Date(value);
const day = (value) => new Date(`${value}T00:00:00.000Z`);
const decimal = (value) => new Prisma.Decimal(value);

module.exports = { date, day, decimal };
