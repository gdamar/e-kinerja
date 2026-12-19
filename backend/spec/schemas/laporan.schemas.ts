import { z } from 'zod';

// API-only query validation for GET /laporan/{laporanId}/pdf.
export const pdfDispositionSchema = z.object({
  disposition: z.enum(['inline', 'attachment']).default('inline'),
});

export type PdfDispositionInput = z.infer<typeof pdfDispositionSchema>;
