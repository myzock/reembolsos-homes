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
- Ingreso con una clave compartida por las supervisoras: variable de entorno `CLAVE_SUPERVISORAS` en Vercel. Para cambiarla, editá la variable y volvé a desplegar.
- Si se abre el archivo suelto (sin la API), guarda los datos en el navegador.

## Pendiente
- Leer los feriados de datos.gob.ar desde el servidor.
