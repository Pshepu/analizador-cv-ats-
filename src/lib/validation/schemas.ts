import {z} from 'zod';

export const AnalyzeRequestSchema = z.object({
    cvPdfBase64: z.string().min(100, { message: "El archivo PDF no es válido" }),
    oferta: z.string()
    .trim()
    .min(30, {message: "La oferta no puede estar vacía"})
});

export const AnalyzeResponseSchema = z.object({
    resultado: z
    .number()
    .min(0, {message: "El resultado no puede ser menor a 0"})
    .max(100, {message: "El resultado no puede ser mayor a 100"}),
    keywordsFaltantes: z
    .array(z.string()),
    bulletsReescritos: z
    .array(z.object({
        original: z.string().trim(),
        reescrito: z.string().trim()
    })),
    posiblesPreguntas: z
    .array(z.string()),
});

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;
export type AnalyzeResponse = z.infer<typeof AnalyzeResponseSchema>;