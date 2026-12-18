# Comandos — Analizador de CV vs Oferta
Todos corridos desde dentro de `D:\plan personal\mvp` salvo que se diga lo contrario. Usa PowerShell.

## Fase 0 — Crear el proyecto
`mvp/` ya tiene `README.md` y `ARQUITECTURA.md` — `create-next-app` puede quejarse de que la carpeta no está vacía. Dos opciones:

**Opción A (recomendada): crear en subcarpeta temporal y mover el contenido**
```powershell
cd "D:\plan personal"
npx create-next-app@latest mvp-temp --typescript --tailwind --app --eslint --src-dir --import-alias "@/*"
```
Luego mueve todo el contenido de `mvp-temp` dentro de `mvp` (conservando `README.md` y `ARQUITECTURA.md`) y borra `mvp-temp`.

**Opción B: mover los .md fuera, generar en el sitio, devolverlos**
```powershell
cd "D:\plan personal\mvp"
Move-Item README.md, ARQUITECTURA.md ..\
npx create-next-app@latest . --typescript --tailwind --app --eslint --src-dir --import-alias "@/*"
Move-Item ..\README.md, ..\ARQUITECTURA.md .
```

Durante el `create-next-app` te preguntará por ESLint (sí), Tailwind (sí), `src/` (sí), App Router (sí), import alias (`@/*`, Enter para aceptar el default si lo ofrece).

## Instalar dependencias del proyecto
```powershell
npm install zod @google/genai
```

## Variables de entorno
Crea `D:\plan personal\mvp\.env.local` (nunca lo subas a git — `create-next-app` ya agrega `.env*.local` al `.gitignore` por defecto, verifícalo):
```
GEMINI_API_KEY=tu-clave-aqui
```
Consigue la clave gratis (sin tarjeta) en [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → inicia sesión con tu cuenta Google → "Create API key".

## Correr en desarrollo
```powershell
npm run dev
```
Abre `http://localhost:3000`.

## Chequear tipos y lint
```powershell
npx tsc --noEmit
npm run lint
```

## Build de producción (probarlo localmente antes de desplegar)
```powershell
npm run build
npm run start
```

## Git — repo propio para este proyecto (Fase 8)
Este proyecto debería vivir en su propio repo de GitHub (es tu pieza de portafolio, no tu carpeta de investigación). Desde `D:\plan personal\mvp`:
```powershell
git init
git add .
git commit -m "Initial commit: Analizador de CV vs Oferta"
```
Luego crea el repo vacío en GitHub (desde la web o con `gh repo create`) y:
```powershell
git remote add origin https://github.com/TU-USUARIO/NOMBRE-REPO.git
git branch -M main
git push -u origin main
```

## Deploy en Vercel (gratis)
```powershell
npm install -g vercel
vercel login
vercel
```
O, más simple: conecta el repo de GitHub directamente desde [vercel.com](https://vercel.com) → "Add New Project". En cualquiera de los dos casos, agrega `GEMINI_API_KEY` en Vercel → Settings → Environment Variables (no se copia sola desde tu `.env.local`).

## Instalar Upstash (solo si llegas a la Fase 6 y quieres rate limiting real en producción)
```powershell
npm install @upstash/redis @upstash/ratelimit
```
Y agregar en `.env.local` y en Vercel:
```
UPSTASH_REDIS_REST_URL=...
UPSTASH_REDIS_REST_TOKEN=...
```
(se obtienen gratis creando una base de datos en [console.upstash.com](https://console.upstash.com))
