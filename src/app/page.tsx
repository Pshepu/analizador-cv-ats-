"use client";

import { useState } from "react";
import type { AnalyzeResponse } from "@/lib/validation/schemas";
import { DEMO_OFERTA } from "@/lib/demo-data";
import ScoreGauge from "@/components/ScoreGauge";

export default function Home() {
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [oferta, setOferta] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analisis, setAnalisis] = useState<AnalyzeResponse | null>(null);

  const estaVacio = !cvFile || oferta.trim() === "";

const handleCargarDemo = async () => {
  setError(null);

  try {
    const response = await fetch("/demo-cv.pdf");
    if (!response.ok) {
      throw new Error("No se encontró el archivo demo-cv.pdf en /public");
    }

    const blob = await response.blob();
    const file = new File([blob], "demo-cv.pdf", {
      type: "application/pdf",
    });


    setCvFile(file); 
    setOferta(DEMO_OFERTA);
  } catch {
    setError("No se pudo cargar el CV de demostración.");
  }
};


  const handleAnalizar = async () => {
    setLoading(true);
    setError(null);
    setAnalisis(null);

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string; // "data:application/pdf;base64,JVBERi0..."
          resolve(result.split(",")[1]); // nos quedamos solo con la parte base64
        };
        reader.onerror = reject;
        reader.readAsDataURL(cvFile!);
      });

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ cvPdfBase64: base64, oferta }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Error desconocido");
        return;
      }

      setAnalisis(data);
    } catch {
      setError("Error al comunicarse con el servidor");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center overflow-hidden p-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-32 h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,#f2c94c40_0%,transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-accent/90"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[-10rem] top-[30rem] h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,#f2c94c22_0%,transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-[linear-gradient(to_top,#f2c94c40_0%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-accent/50"
      />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-4">
        <h1 className="text-4xl font-bold">Analizador de CV y Oferta</h1>

        <p className="max-w-md text-center text-xs text-white/50">
          Tu CV se envía directo a la IA para el análisis y no se almacena en
          este servidor. Al usar el tier gratuito de la API, el proveedor
          puede usar el contenido para mejorar sus modelos.
        </p>

        <input
          type="file"
          accept="application/pdf"
          className="w-full rounded-md border border-white/20 bg-white/5 p-2 text-white file:mr-3 file:rounded file:border-0 file:bg-accent file:px-3 file:py-1 file:text-sm file:font-medium file:text-accent-foreground"
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null;
            if (file && file.size > 3 * 1024 * 1024) {
              setError("El PDF no puede pesar más de 3 MB.");
              return;
            }
            setError(null);
            setCvFile(file);
          }}
        />
        <p className="w-full text-xs text-white/40">
          Solo archivos PDF, máximo 3 MB.
        </p>
        {cvFile && (
          <p className="w-full text-sm text-white/60">
            Archivo cargado: {cvFile.name}
          </p>
        )}

        <textarea
          rows={6}
          className="w-full rounded-md border border-white/20 bg-white/5 p-2 text-white placeholder:text-white/40"
          placeholder="Pegue la oferta de trabajo aquí..."
          value={oferta}
          onChange={(e) => setOferta(e.target.value)}
        />

        <button
          className="rounded bg-accent px-4 py-2 font-bold text-accent-foreground hover:bg-accent/90 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40 cursor-pointer"
          onClick={handleAnalizar}
          disabled={estaVacio || loading}
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent-foreground/30 border-t-accent-foreground" />
              Analizando...
            </span>
          ) : (
            "Analizar"
          )}
        </button>

        <button
          type="button"
          className="rounded border border-white/25 px-4 py-2 font-semibold text-white hover:bg-white/10 cursor-pointer"
          onClick={handleCargarDemo}
          disabled={loading}
        >
          Ver demo
        </button>

        {error && <div className="text-danger">{error}</div>}

        {!analisis && !loading && !error && (
          <p className="mt-4 text-center text-sm text-white/60">
            Sube tu CV en PDF y pega una oferta de trabajo para ver tu análisis — o aprieta &quot;Ver demo&quot; para probar con un ejemplo.
          </p>
        )}

        {analisis && (
          <section className="mt-4 w-full flex flex-col gap-4 border border-white/15 bg-white/5 rounded-md p-4">
            <div className="flex flex-col items-center gap-2">
              <h2 className="text-2xl font-bold">Resultado del Análisis</h2>
              <ScoreGauge score={analisis.resultado} />
            </div>

            <div>
              <h3 className="font-semibold mb-2">Palabras clave faltantes</h3>
              <ul className="list-disc pl-5 space-y-1">
                {analisis.keywordsFaltantes.map((keyword, index) => (
                  <li key={index}>{keyword}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Viñetas mejoradas</h3>
              <div className="space-y-2">
                {analisis.bulletsReescritos.map((item, index) => (
                  <div
                    key={index}
                    className="rounded border border-white/10 p-2 text-sm"
                  >
                    <p className="text-white/40 line-through">
                      {item.original}
                    </p>
                    <p className="mt-1 font-medium">{item.reescrito}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">
                Posibles preguntas de entrevista
              </h3>
              <ul className="list-disc pl-5 space-y-1">
                {analisis.posiblesPreguntas.map((pregunta, index) => (
                  <li key={index}>{pregunta}</li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}