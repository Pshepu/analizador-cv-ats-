import { NextResponse } from "next/server";
import { AnalyzeRequestSchema } from "@/lib/validation/schemas";
import { analyzeCv } from "@/lib/ai/analyze-cv";
import { puedeAnalizar } from "@/lib/rate-limit/rate-limiter";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const validation = AnalyzeRequestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Datos Invalidos",
          details: validation.error.format(),
        },
        {
          status: 400,
        }
      );
    }

    const ip = request.headers.get("x-forwarded-for") ?? "desconocida";

if (!puedeAnalizar(ip)) {
  return NextResponse.json(
    { error: "Demasiadas solicitudes. Intenta de nuevo más tarde." },
    { status: 429 }
  );
}

    const result = await analyzeCv(validation.data.cvPdfBase64, validation.data.oferta);

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error("Error al procesar la solicitud POST en /api/analyze:", err);
    const mensaje = err instanceof Error ? err.message : "Error desconocido";
    return NextResponse.json(
      { error: `No se pudo analizar el CV: ${mensaje}` },
      { status: 500 }
    );
  }
}