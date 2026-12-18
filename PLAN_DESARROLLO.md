# Plan de desarrollo — Analizador de CV vs Oferta
Paso a paso, en orden. No avances a la fase siguiente sin que la anterior funcione de verdad (aunque sea con datos falsos) — así siempre tienes algo que mostrar y nunca estás "a medio construir" por mucho tiempo.

Confirmado: sí, **React** (vía Next.js) es el framework. Stack completo abajo.

## Stack confirmado
- **Next.js (App Router)** — el framework, usa React por debajo
- **React** — componentes y estado de la UI
- **TypeScript estricto** — tipado
- **Tailwind CSS** — estilos
- **Zod** — validación de datos (entrada del usuario y salida de Gemini)
- **@google/genai** — cliente oficial para llamar a Gemini
- Ver comandos exactos en `COMANDOS.md`

---

## Fase 0 — Preparación del proyecto
- [ ] Crear el proyecto con `create-next-app` (ver `COMANDOS.md`)
- [ ] Verificar que `tsconfig.json` tiene `"strict": true`
- [ ] Instalar `zod` y `@google/genai`
- [ ] Crear `.env.local` con tu `GEMINI_API_KEY`
- [ ] Correr `npm run dev` y confirmar que ves la página por defecto de Next.js en `localhost:3000`

**Qué aprendes:** cómo arranca un proyecto Next.js, dónde vive la configuración.

---

## Fase 1 — Esqueleto de la UI (sin IA todavía)
- [ ] En `page.tsx`: 2 `<textarea>` (CV / oferta laboral) + 1 botón "Analizar"
- [ ] Estado local con `useState` para ambos textos
- [ ] El botón se deshabilita si algún campo está vacío
- [ ] Por ahora, al apretar el botón solo haz `console.log` de los dos textos

**Qué aprendes:** componentes controlados, `useState`, manejo de eventos `onChange`, props.

---

## Fase 2 — Definir los contratos de datos (Zod)
- [ ] En `lib/validation/schemas.ts`: un schema Zod para la **request** (`cv`, `jobPosting`, ambos string con un largo mínimo razonable)
- [ ] Un schema Zod para la **response** de Gemini: `score` (número 0-100), `missingKeywords` (array de strings), `rewrittenBullets` (array de `{ original, rewritten }`), `likelyInterviewQuestions` (array de strings)
- [ ] Exportar los tipos TypeScript de ambos con `z.infer<typeof Schema>`

**Qué aprendes:** por qué TypeScript solo (tipos en tiempo de compilación) no alcanza para validar datos que vienen de fuera (el usuario, o la respuesta de una API) — eso lo hace Zod en tiempo de ejecución.

---

## Fase 3 — API route con datos simulados (mock)
- [ ] Crear `app/api/analyze/route.ts`
- [ ] El `POST` valida el body con el schema de request de la Fase 2 — si falla, responde 400 con el error de Zod
- [ ] Por ahora, en vez de llamar a Claude, devuelve un objeto hardcodeado que cumpla el schema de response
- [ ] Conectar el botón del frontend a este endpoint con `fetch`, mostrar el resultado (aunque sea el mock) en pantalla
- [ ] Agregar un estado de "cargando" mientras se espera la respuesta

**Qué aprendes:** API routes del App Router, `fetch` desde el cliente, manejo de estados de carga/error — y de paso, todo el flujo end-to-end ya funciona antes de meter IA real a la ecuación (más fácil de debuggear).

---

## Fase 4 — Integrar Gemini de verdad
- [ ] Antes de escribir código: entra a [aistudio.google.com](https://aistudio.google.com) y copia el nombre exacto del modelo disponible en tu cuenta (los nombres cambian seguido, no asumas uno viejo de un tutorial)
- [ ] `lib/ai/gemini-client.ts`: `import { GoogleGenAI } from "@google/genai"` e instanciar el cliente con tu `GEMINI_API_KEY`
- [ ] `lib/ai/analyze-cv.ts`: armar el prompt y llamar con `config: { responseMimeType: "application/json", responseJsonSchema: z.toJSONSchema(AnalyzeResponseSchema) }` — ojo con el nombre del campo: es `responseJsonSchema`, no `responseSchema` (ese es el nombre viejo, varios tutoriales/la propia doc pública todavía confunden los dos). Como ya tienes Zod v4, `z.toJSONSchema(...)` te convierte tu schema existente sin reescribirlo a mano.
- [ ] Leer la respuesta con `JSON.parse(response.text)` y **volver a validarla con el mismo Zod schema** (`AnalyzeResponseSchema.parse(...)`) antes de devolverla — nunca confíes ciegamente en la salida de un modelo
- [ ] Reemplazar el mock de la Fase 3 por esta llamada real

**Qué aprendes:** salida estructurada (structured output) de la API de Gemini (la forma correcta de pedir JSON, no "pídele JSON en el prompt y cruza los dedos"), prompt engineering básico, y que reusar un mismo schema Zod para validar entrada, salida y generar el JSON Schema que le mandas al modelo es mucho más robusto que mantener 2-3 definiciones sueltas y desincronizadas.

---

## Fase 4.5 — Cambio de alcance: CV como PDF subido, no texto pegado
Decisión tomada después de la Fase 4: en vez de pegar el CV como texto, el usuario sube el PDF y se lo mandamos completo a Gemini (comprensión multimodal de documentos), para no reproducir el defecto de los ATS reales que desordenan CVs con diseño de columnas. Ver el detalle técnico en `ARQUITECTURA.md`.
- [ ] `page.tsx`: reemplazar el textarea del CV por `<input type="file" accept="application/pdf">`, guardar el `File` en estado
- [ ] Validar en el frontend el tamaño del archivo antes de subir (ej. rechazar >4 MB) — Vercel limita el body a ~4.5 MB en producción
- [ ] Leer el archivo como base64 en el navegador (`FileReader`) antes de mandarlo al backend
- [ ] `schemas.ts`: cambiar el campo `cv` (string de texto) por algo como `cvPdfBase64` (string base64)
- [ ] `analyze-cv.ts`: construir `contents` como un array con una parte `{ text: prompt }` y una parte `{ inlineData: { mimeType: "application/pdf", data: cvPdfBase64 } }`
- [ ] Probar con un PDF real (puede ser tu propio CV) de principio a fin

**Qué aprendes:** manejo de archivos en el navegador (`File`, `FileReader`), envío de contenido binario codificado en una API JSON, y las diferencias de límites entre lo que permite un proveedor de IA (Gemini: 50 MB) y lo que permite tu plataforma de hosting (Vercel: ~4.5 MB) — dos límites distintos que hay que conocer por separado.

---

## Fase 5 — Modo demo
Con el cambio de la Fase 4.5 (CV como PDF), el modo demo ya no puede ser "precargar dos textareas" — el CV ahora es un archivo. El camino más simple:
- [ ] Guarda un PDF de ejemplo real (puede ser una versión tuya) en `public/demo-cv.pdf`
- [ ] `lib/demo-data.ts`: solo la oferta de ejemplo como texto (un aviso típico de GetOnBrd/LinkedIn para "desarrollador junior full stack" en Chile)
- [ ] Botón "Ver demo": hace `fetch('/demo-cv.pdf')`, convierte la respuesta a `Blob` y luego a `File` (`new File([blob], "demo-cv.pdf", { type: "application/pdf" })`), lo guarda en el mismo estado que usa la subida normal, y precarga el texto de la oferta — reutiliza exactamente el mismo flujo de envío que ya armaste, sin lógica especial
- [ ] Probar que un desconocido que abre el link puede ver un resultado con sentido en 1 clic

**Qué aprendes:** pensar en la experiencia de alguien que nunca usó tu herramienta (un reclutador).

---

## Fase 6 — Manejo de errores y rate limiting
- [ ] `try/catch` en el route.ts: si Gemini falla (timeout, rate limit de la propia API de Gemini, etc.), responde con un mensaje claro, no un 500 genérico
- [ ] `lib/rate-limit/rate-limiter.ts`: empieza con una versión simple en memoria (`Map`) para desarrollo local
- [ ] Anota en el código (comentario corto) que esa versión no sirve en producción en Vercel (serverless, no persiste entre invocaciones) y que el siguiente paso sería Upstash Redis — no hace falta implementarlo ya si esto es solo portafolio/demo

**Qué aprendes:** resiliencia frente a una API externa, por qué el entorno serverless cambia las reglas de cosas tan básicas como un contador en memoria.

---

## Fase 7 — Pulido visual (Tailwind)
- [ ] Loading state visual (spinner o skeleton) mientras se espera la respuesta
- [ ] `ScoreGauge.tsx`: un componente visual para el puntaje 0-100 (ej. un círculo de progreso)
- [ ] Responsive: que se vea bien en el celular
- [ ] Un estado vacío/placeholder antes de la primera consulta (no solo pantalla en blanco)

**Qué aprendes:** utility classes de Tailwind, diseño responsive, estados de UI (vacío/cargando/error/con datos) — son 4 estados distintos que toda pantalla real necesita.

---

## Fase 8 — Deploy
- [ ] Repositorio propio en GitHub para este proyecto (separado de `plan personal`, que es tu carpeta de trabajo, no el repo del portafolio)
- [ ] Deploy en Vercel (conectando el repo de GitHub)
- [ ] Configurar `GEMINI_API_KEY` como variable de entorno en Vercel (nunca subirla al repo)
- [ ] Probar el modo demo ya en producción, con el link público

**Qué aprendes:** CI/CD básico, diferencia entre variables de entorno locales (`.env.local`) y de producción.

---

## Fase 9 — Portafolio
- [ ] README del repo con: qué hace, por qué lo construiste, decisiones técnicas interesantes (ej. "elegí tool use en vez de pedir JSON en texto porque..."), link a la demo
- [ ] Opcional: GIF corto mostrando el flujo
- [ ] Agregar el link en tu CV/LinkedIn

---

## Regla general mientras avanzas
Si te atascas en una fase, vuelve a esta sesión con la fase específica y qué intentaste — no hace falta que yo te escriba el archivo completo, mejor dime el error o el concepto que no te cuadra y lo vemos juntos.
