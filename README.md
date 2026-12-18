# Analizador de CV y Oferta

Simulador de reclutador técnico / ATS: subes tu CV en PDF y pegas una oferta de trabajo, y la IA (Gemini) te entrega un análisis honesto de qué tan bien calzan — puntaje de compatibilidad, palabras clave que te faltan, bullets de tu CV reescritos para destacar más, y posibles preguntas de entrevista basadas en los gaps detectados.

**[Ver demo en vivo →](https://analizador-cv-ats-azure.vercel.app/)**

## Por qué lo construí

Estoy por egresar de Ingeniería en Informática y, como cualquiera buscando su primer trabajo en TI, me topé con el problema de siempre: no saber si mi CV realmente calza con una oferta, o si un ATS lo está descartando antes de que lo vea una persona. En vez de solo quejarme del problema, construí la herramienta que me hubiera gustado tener — y de paso, un proyecto de portafolio real con un caso de uso que entiendo de primera mano.

## Decisiones técnicas que vale la pena mencionar

- **El CV se manda como PDF, no como texto pegado.** La alternativa obvia es extraer el texto del PDF en el navegador y mandarlo como string. El problema: esa extracción reproduce el mismo defecto de los ATS reales — un CV con columnas o diseño no estándar sale desordenado. En vez de eso, el PDF completo se manda a Gemini como contenido multimodal (`inlineData`), dejando que el modelo "lea" el documento como lo haría una persona.
- **Salida estructurada real, no "pídele JSON y cruza los dedos".** La respuesta de Gemini se fuerza a un schema exacto (`responseMimeType: "application/json"` + `responseJsonSchema`), generado directamente desde el mismo schema de Zod que valida la entrada — un solo schema, no tres definiciones sueltas que se desincronizan con el tiempo.
- **Nunca confiar ciegamente en la IA.** Aunque Gemini devuelve "JSON garantizado" por el schema, la respuesta se vuelve a validar con `AnalyzeResponseSchema.parse(...)` del lado del servidor antes de devolverla al cliente.
- **Límites de dos sistemas distintos, no uno.** Gemini acepta PDFs de hasta 50 MB, pero Vercel limita a ~4.5 MB el body de una función serverless — y un PDF en base64 pesa ~33% más que el original. El límite real que importa es el más bajo de los dos.

## Stack

Next.js (App Router) · React · TypeScript estricto · Tailwind CSS · Gemini API (`@google/genai`) · Zod

## Privacidad

El PDF no se guarda en ningún servidor propio: viaja del navegador al backend y de ahí a la API de Gemini, sin pasar por una base de datos ni almacenamiento. Al usar el tier gratuito de Gemini, el proveedor puede usar el contenido para mejorar sus modelos (no así en el tier pagado) — está declarado en la misma app.
