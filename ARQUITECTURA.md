# Arquitectura — Analizador de CV vs Oferta (ATS Simulator)
Plan de referencia para que tú escribas el código en VS Code. No contiene implementación, solo la estructura y las decisiones de diseño.

## Estructura de carpetas propuesta
```
mvp/
  src/
    app/
      page.tsx                 → UI principal (inputs + resultado)
      layout.tsx
      globals.css
      api/
        analyze/
          route.ts              → POST: recibe {cv, jobPosting}, llama a Gemini, devuelve análisis
    components/
      CvInput.tsx                → textarea de CV
      JobInput.tsx                → textarea de oferta laboral
      ResultPanel.tsx             → muestra puntaje + brechas + bullets reescritos + preguntas
      ScoreGauge.tsx               → visual del puntaje 0-100
      DemoButton.tsx               → carga el caso de ejemplo precargado
    lib/
      ai/
        gemini-client.ts           → instancia del cliente de Gemini (lee GEMINI_API_KEY)
        analyze-cv.ts              → arma el prompt, define el responseSchema de structured output, llama a Gemini, valida con Zod
      validation/
        schemas.ts                 → z.object para el input (cv, jobPosting) y para el output de Gemini
      rate-limit/
        rate-limiter.ts            → ver sección "Rate limiting" abajo
      demo-data.ts                 → CV + oferta de ejemplo reales (caso precargado)
    types/
      analysis.ts                  → tipos TS derivados de los schemas Zod (z.infer)
  .env.example
```

## Flujo de datos
1. `page.tsx` (client component) mantiene el estado de los dos textareas.
2. Al enviar, hace `POST /api/analyze` con `{cv, jobPosting}`.
3. `route.ts` valida el body con el schema Zod de entrada → si falla, 400 con mensaje claro.
4. `analyze-cv.ts` arma el prompt y llama a Gemini **usando salida estructurada nativa** (`config: { responseMimeType: "application/json", responseJsonSchema: ... } }`), no pidiendo JSON en texto libre. Ojo: el campo correcto en la versión actual del SDK (`@google/genai`) es `responseJsonSchema`, no `responseSchema` (ese nombre es de la API vieja/Vertex AI — la doc pública todavía lo muestra desactualizado en algunos ejemplos). Ventaja práctica: con Zod v4 puedes convertir tu propio schema con `z.toJSONSchema(AnalyzeResponseSchema)` y pasarlo directo como `responseJsonSchema` — no hace falta reescribir el schema a mano en JSON Schema.
5. Se vuelve a validar esa respuesta con el mismo schema Zod del lado del servidor (nunca confiar ciegamente en la salida del modelo) antes de devolverla al cliente.
6. `ResultPanel.tsx` renderiza el resultado ya tipado.

## Input del CV: PDF subido, no texto pegado (decisión revisada)
La primera versión de este plan asumía CV pegado como texto plano, justo para evitar la complejidad de parsear PDFs. Se revisó esa decisión: extraer texto de un PDF a mano (ej. `pdfjs-dist` en el navegador) reproduce el mismo defecto que tienen los ATS reales — un CV con columnas o diseño queda desordenado y perjudica injustamente a quien lo escribió bien. En vez de eso:

- El usuario sube el PDF de su CV (`<input type="file" accept="application/pdf">`), no lo pega como texto.
- El navegador codifica el archivo a base64 y lo manda al backend.
- El backend NO extrae texto por su cuenta: manda el PDF completo a Gemini como parte `inlineData` (`mimeType: "application/pdf"`, `data: <base64>`) junto al prompt de texto, en el mismo `contents` de `generateContent`. Gemini lee el documento con su layout real (comprensión multimodal de documentos), evitando el problema de parseo.
- La oferta de trabajo se mantiene como texto plano (se pega o escribe, no es un PDF).
- Límite de Gemini para este método: 50 MB / 1000 páginas por PDF — muy por encima de cualquier CV real.
- **Límite real a vigilar**: Vercel limita a ~4.5 MB el body de una función serverless. Un PDF base64 pesa ~33% más que el archivo original, así que un CV de más de ~3 MB puede fallar en producción aunque funcione en local (en `next dev` este límite no existe, por eso nunca se detecta probando localmente). Mitigación aplicada: el frontend rechaza archivos >3 MB antes de subir, dejando margen para el overhead de base64 + el texto de la oferta dentro del límite de 4.5 MB.

## Shape del resultado (lo que debe cumplir el schema Zod de salida)
- `score`: número 0-100 (compatibilidad CV ↔ oferta)
- `missingKeywords`: lista de strings (tecnologías/palabras clave que faltan)
- `rewrittenBullets`: lista de 3 objetos `{ original, rewritten }` con impacto medible
- `likelyInterviewQuestions`: lista de preguntas técnicas probables según la oferta

## Rate limiting — decisión importante a tomar
Dos caminos, con un trade-off real que conviene entender antes de elegir:
- **En memoria (`Map` simple)**: gratis y cero configuración, pero en Vercel cada invocación de una función serverless puede correr en una instancia distinta → el contador **no persiste de forma confiable** entre requests. Sirve para desarrollo local, no para producción real.
- **Upstash Redis (free tier)**: sí persiste entre invocaciones serverless, tiene un plan gratuito generoso, y es el estándar de facto para rate limiting en apps Next.js sobre Vercel. Requiere crear una cuenta gratis en Upstash y dos variables de entorno.

Para el modo demo (sin pagos, portafolio) probablemente ni siquiera necesites rate limiting agresivo — pero vale la pena implementarlo igual porque **es exactamente el tipo de detalle que luce bien en una entrevista técnica** (mostrar que pensaste en abuso de API/costos).

## Modo demo
`demo-data.ts` debe tener un CV y una oferta de trabajo **reales y verosímiles del mercado TI chileno** (no un `lorem ipsum`), para que cualquier reclutador que abra el link vea un resultado con sentido en un clic, sin tener que pegar nada.

## Variables de entorno necesarias (`.env.example`)
```
GEMINI_API_KEY=...                   # obligatoria — aistudio.google.com/apikey (gratis, sin tarjeta)
UPSTASH_REDIS_REST_URL=              # opcional, solo si implementas rate limiting en producción
UPSTASH_REDIS_REST_TOKEN=            # opcional, idem
```
