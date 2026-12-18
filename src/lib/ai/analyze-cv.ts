import { z } from "zod";
import { genAI } from "./gemini-client";
import { AnalyzeResponseSchema } from "@/lib/validation/schemas";

// Gemini a veces devuelve 503 "UNAVAILABLE" por sobrecarga momentánea del modelo,
// y casi siempre funciona al reintentar unos segundos después. En vez de mostrarle
// ese error al usuario, reintentamos un par de veces antes de rendirnos.
async function generarConReintento(
  contents: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>,
  maxIntentos = 4
) {
  for (let intento = 1; intento <= maxIntentos; intento++) {
    try {
      return await genAI.models.generateContent({
        model: process.env.GEMINI_MODEL!,
        contents,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(AnalyzeResponseSchema),
          temperature: 0.4,
        },
      });
    } catch (err) {
      const esSobrecarga =
        err instanceof Error && /UNAVAILABLE|"code":\s*503/.test(err.message);

      if (!esSobrecarga || intento === maxIntentos) {
        throw err;
      }

      await new Promise((resolve) => setTimeout(resolve, 1500 * intento));
    }
  }

  throw new Error("No se pudo contactar a Gemini tras varios intentos.");
}

export async function analyzeCv(cvPdfBase64: string, oferta: string) {
  const promptText = `Eres un reclutador técnico experto en el mercado TI chileno. El CV del candidato viene adjunto como un archivo PDF. Compáralo con la siguiente oferta de trabajo y entrega un análisis honesto.

Oferta de trabajo:
"""
${oferta}
"""

Analiza el contenido del PDF adjunto contra esta oferta y responde con:
- resultado: un puntaje de 0 a 100 que refleje qué tan bien calza el CV con los requisitos de la oferta.
- keywordsFaltantes: tecnologías o palabras clave que pide la oferta y que NO aparecen en el CV.
- bulletsReescritos: exactamente 3 logros o experiencias del CV reescritos con más impacto (verbos de acción, resultados medibles cuando sea posible), cada uno con su versión "original" (tal como aparece en el CV) y su versión "reescrito".
- posiblesPreguntas: 3 a 5 preguntas técnicas de entrevista que un reclutador probablemente haría dado el cruce entre este CV y esta oferta.`;

  const contents = [
    { text: promptText },
    { inlineData: { mimeType: "application/pdf", data: cvPdfBase64 } },
  ];

  const response = await generarConReintento(contents);

  if (!response.text) {
    throw new Error("Gemini no devolvió contenido de texto en la respuesta.");
  }

  const parsed = JSON.parse(response.text);
  return AnalyzeResponseSchema.parse(parsed); // revienta si Gemini no cumplió el contrato
}