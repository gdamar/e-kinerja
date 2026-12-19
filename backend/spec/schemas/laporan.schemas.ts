import { z } from 'zod';

export const pdfDispositionSchema = z.object({
  disposition: z.enum(['inline', 'attachment']).default('inline'),
});

export type PdfDispositionInput = z.infer<typeof pdfDispositionSchema>;
