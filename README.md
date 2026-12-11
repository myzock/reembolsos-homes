# Homes y feriados · Sector Reembolsos

Webapp para que las supervisoras armen la planilla semanal de home office y feriados del sector, y la compartan como imagen o Excel.

## Qué hace
- Genera los homes de la semana o del mes: homes fijos, rotativos con rotación justa según el historial, puestos en la oficina, mínimo de presenciales y máximo de homes por día.
- Feriados nacionales (hasta 2027) y días de reunión general, en los que no hay homes.
- Licencias y vacaciones, pedidos de cambio con aprobación y registro de cambios por supervisora.
- Vista clara con colores o planilla original. Descarga como imagen (PNG) o Excel.
- Historial: cada semana se guarda y se bloquea sola cuando termina el viernes. Resumen mensual por persona.

## Estado
Prototipo en un solo archivo (`index.html`, sin dependencias de build). Si se abre fuera de Claude, guarda los datos en el navegador (localStorage), así que cada computadora tiene su propia copia.

## Próximos pasos
- Publicar en Vercel.
- Base de datos compartida y login para las dos supervisoras.
- Leer los feriados de datos.gob.ar desde el servidor.
