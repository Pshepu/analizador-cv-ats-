# /mvp
Aquí va el código fuente listo para desplegar en capa gratuita.

## Decisión: Idea 1 — Optimizador de CV/ATS (ver `/investigacion/oportunidades.md`)
Recomendada para construir primero por velocidad técnica y menor fricción de lanzamiento:
- Solo texto (no requiere parseo de PDF como la Idea 2, ni generación de PDF como la Idea 4).
- Flujo de 1 sola pantalla: 2 textareas (CV + aviso de trabajo) → botón → resultado.
- Sirve como pieza de portafolio con historia personal real (egresado buscando trabajo que construyó su propia herramienta).
- Se construye en React (Next.js) — alineado con el objetivo de aprender React con las tecnologías más pedidas para junior en Chile.

Stack: Next.js (React) + Vercel (free tier) + Gemini API (free tier) + Zod. (Nota: las menciones a Flow/MercadoPago/Umami son del enfoque de monetización anterior, ya descartado — ver `CLAUDE.md` raíz.)

Candidatas siguientes (self-service): 2. Resumidor de PDF, 3. Generador de posts LinkedIn, 4. Cotizador genérico.
Candidatas de venta asistida (si se retoma ese modelo): A. Clínicas, B. Corredores.

Aún no hay código.
