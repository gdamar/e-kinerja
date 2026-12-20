const { date, day, decimal } = require('./helpers');

module.exports = {
  cuti: [
    {
      id: 'ef7fbec9-bf85-4a1a-abe4-878139303e86',
      idPetugas: 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5',
      jenisCuti: 'Tahunan',
      tglMulai: day('2026-12-09'),
      tglSelesai: day('2026-12-09'),
      alasan:
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat. Vestibulum at vestibulum tellus, volutpat tempor sem.',
      lampiranUrl: null,
      statusApproval: 'Menunggu',
      approvedBy: '282ff1f3-1ac1-4733-ae65-a55b0e9d803c',
      catatanOperator: null,
      createdAt: date('2026-12-08T06:17:16.852Z'),
      updatedAt: date('2026-12-08T06:20:19.402Z'),
    },
    {
      id: '203fd321-475b-4dda-ae83-2fcc583f8107',
      idPetugas: 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5',
      jenisCuti: 'Tahunan',
      tglMulai: day('2026-12-06'),
      tglSelesai: day('2026-12-10'),
      alasan:
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat. Vestibulum at vestibulum tellus, volutpat tempor sem.',
      lampiranUrl: null,
      statusApproval: 'Disetujui',
      approvedBy: '282ff1f3-1ac1-4733-ae65-a55b0e9d803c',
      catatanOperator: null,
      createdAt: date('2026-12-05T11:48:26.338Z'),
      updatedAt: date('2026-12-05T11:49:29.346Z'),
    },
  ],
  penilaian: [
    {
      id: '6129b22d-1447-4ade-8120-ba122dfc8fb9',
      idPetugas: 'dbe41507-53d4-470c-8dd1-6deca0fe73cc',
      idOperator: '282ff1f3-1ac1-4733-ae65-a55b0e9d803c',
      periodeBulan: 6,
      periodeTahun: 2025,
      skorDisplinKehadiran: decimal('100.00'),
      skorTanggungJawab: decimal('96.00'),
      skorKepatuhan: decimal('100.00'),
      catatan:
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat. Vestibulum at vestibulum tellus, volutpat tempor sem. Nullam ultricies rutrum lorem ac dapibus. Morbi nunc risus, consectetur facilisis vehicula varius, convallis non orci. Sed non ligula et arcu consectetur lacinia. Donec nec massa urna. Nunc tellus velit, tristique et tellus consequat, blandit euismod metus. Fusce non porttitor urna. Nunc sed urna vulputate, sollicitudin dolor non, posuere metus.',
      createdAt: date('2026-09-10T02:13:33.769Z'),
    },
    {
      id: 'c575077e-6738-4513-9dec-33f5ccfc4ec9',
      idPetugas: 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5',
      idOperator: '282ff1f3-1ac1-4733-ae65-a55b0e9d803c',
      periodeBulan: 6,
      periodeTahun: 2024,
      skorDisplinKehadiran: decimal('50.00'),
      skorTanggungJawab: decimal('80.00'),
      skorKepatuhan: decimal('90.00'),
      catatan:
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat. Vestibulum at vestibulum tellus, volutpat tempor sem. Nullam ultricies rutrum lorem ac dapibus. Morbi nunc risus, consectetur facilisis vehicula varius, convallis non orci. Sed non ligula et arcu consectetur lacinia. Donec nec massa urna. Nunc tellus velit, tristique et tellus consequat, blandit euismod metus. Fusce non porttitor urna. Nunc sed urna vulputate, sollicitudin dolor non, posuere metus.',
      createdAt: date('2026-09-10T02:04:42.138Z'),
    },
  ],
  penilaianBanding: [
    {
      id: 'b5588ef6-6715-4d74-944a-f53f6bb00c40',
      idPenilaian: '6129b22d-1447-4ade-8120-ba122dfc8fb9',
      catatanPetugas:
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat. ',
      catatanOperator:
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat.',
      lampiranUrl:
        'https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/penilaian-lampiran/6129b22d-1447-4ade-8120-ba122dfc8fb9/1795489147516-2026-01-26_09-54.png',
      status: 'Disetujui',
      createdAt: date('2026-11-24T02:59:08.709Z'),
      reviewedAt: date('2026-11-24T03:03:28.987Z'),
    },
    {
      id: 'd620a095-bbe6-4aa8-95da-d2f7fbfd2509',
      idPenilaian: 'c575077e-6738-4513-9dec-33f5ccfc4ec9',
      catatanPetugas:
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat. Vestibulum at vestibulum tellus, volutpat tempor sem.',
      catatanOperator: null,
      lampiranUrl: null,
      status: 'Menunggu',
      createdAt: date('2026-12-10T14:21:46.714Z'),
      reviewedAt: null,
    },
  ],
};
