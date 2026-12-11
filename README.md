# Homes y feriados · Sector Reembolsos

Webapp para que las supervisoras armen la planilla semanal de home office y feriados del sector, y la compartan como imagen o Excel.

## Qué hace
- Genera los homes de la semana o del mes: homes fijos, rotativos con rotación justa según el historial, puestos en la oficina, mínimo de presenciales y máximo de homes por día.
- Feriados nacionales (hasta 2027) y días de reunión general, en los que no hay homes.
- Licencias y vacaciones, pedidos de cambio con aprobación y registro de cambios por supervisora.
- Vista clara con colores o planilla original. Descarga como imagen (PNG) o Excel.
- Historial: cada semana se guarda y se bloquea sola cuando termina el viernes. Resumen mensual por persona.

## Cómo funciona
- `index.html`: toda la app, sin paso de build.
- `api/state.js`: función de Vercel que lee y guarda los datos en Vercel Blob (privado). Guarda una copia por cada guardado y conserva las últimas 30 como respaldo.
- `api/auth.js`: ingreso con PIN de 4 números. Cada supervisora crea el suyo la primera vez, sin clave. Para reemplazar un PIN que ya existe (si se olvida) hace falta la clave del sector (`CLAVE_SUPERVISORAS`). Después de 8 intentos fallidos se bloquea 15 minutos. Los PIN se guardan cifrados (scrypt) en `auth/pins.json` del Blob.
- La sesión dura 30 días y se firma con `SESSION_SECRET`.
- Se puede instalar como app (PWA) en iOS, Android y Chrome de escritorio: `manifest.webmanifest`, `sw.js` e `icons/`.
- Si se abre el archivo suelto (sin la API), guarda los datos en el navegador.

- `api/feriados.js`: feriados nacionales desde datos.gob.ar (con respaldo en ArgentinaDatos). La app los suma sola una vez por año.
- Guardado automático. Si dos supervisoras editan a la vez, el servidor rechaza el guardado que llegue con datos viejos y la app carga la versión más nueva.
