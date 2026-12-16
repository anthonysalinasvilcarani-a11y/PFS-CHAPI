# PFS Chapi 30 KTPA – Control del Estudio de Prefactibilidad

Aplicación web (React + Vite + TypeScript) para controlar la PFS del Proyecto Chapi 30 KTPA (Quilla Resources).
Un solo **editor** modifica los datos; gerencia y áreas **solo consultan** (no necesitan iniciar sesión).

## Módulos
| Módulo | Contenido |
|---|---|
| **Resumen** | Avance ponderado vs planificado, metros perforados, costo ejecutado, riesgos y RFIs abiertos; curva S, metros por zona y avance por especialidad |
| **Entregables** | Código `CHP-WBS-Disciplina-Tipo-Correlativo-Rev` (validado), especialidad, fechas, % avance, peso, estado |
| **Perforaciones y muestras** | Zona, sondaje, DDH/RC, metros plan/ejecutados, muestras enviadas/con resultado, laboratorio |
| **Costos · Control CAPEX** | Presupuesto base CHP-1311-PM-REG-001 Rv00 por centro de costo y partida (PFS; FS plegada), plan y real mes a mes, curva S, gasto mensual y registro del real de cada mes |
| **Riesgos, RFIs y minutas** | Tipo, descripción, responsable, fechas, nivel, estado, referencia de minuta; marca de vencidos |
| **Ajustes** | Periodo de la PFS (curva S) y carga/borrado de datos de ejemplo |

Cada tabla permite alta, edición, eliminación, búsqueda, filtros, orden por columna, y **exportar/importar Excel (.xlsx) y CSV** (con plantilla descargable y vista previa de errores antes de importar).

## Modos de datos
- **Modo local (por defecto):** si no hay credenciales de Supabase, los datos se guardan en el navegador (localStorage) y se cargan datos de ejemplo. El editor entra con un PIN (`VITE_LOCAL_EDITOR_PIN`, por defecto `1234`). Sirve para probar; **no** comparte datos con nadie.
- **Modo Supabase (producción):** con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` definidos, todos leen la misma base y solo el editor puede escribir (reglas RLS).

## Puesta en marcha
```bash
npm install
cp .env.example .env     # opcional: configurar Supabase o el PIN local
npm run dev              # http://localhost:5173
```
Otros comandos: `npm test` (pruebas), `npm run build` (compilación a `dist/`).

## Configurar Supabase
1. Crear un proyecto gratuito en supabase.com.
2. En **SQL Editor**, ejecutar `supabase/schema.sql` completo.
3. En **Authentication → Users → Add user**, crear el usuario del editor (correo + contraseña).
4. En **Authentication → Sign In / Providers**, desactivar *Allow new users to sign up*.
5. En el SQL Editor, autorizar al editor:
   ```sql
   insert into public.editores (email) values ('tu-correo@empresa.com');
   ```
6. Copiar **Project URL** y **anon public key** (Settings → API) a `.env`.
7. Iniciar sesión en la app (Acceso editor) y, si se desea, cargar los datos de ejemplo desde **Ajustes**.

## Despliegue
Sitio estático: `npm run build` y publicar `dist/` en Vercel o Netlify, definiendo las variables `VITE_SUPABASE_*` en el panel del servicio.
Configurar la reescritura de rutas a `index.html` (SPA): en Netlify, `public/_redirects` ya incluye `/* /index.html 200`; en Vercel, `vercel.json` incluido.

## Datos de ejemplo
Todas las filas de ejemplo tienen `es_ejemplo = true`, el prefijo **[EJEMPLO]** y la etiqueta morada **EJEMPLO** en las tablas; el Resumen muestra un aviso mientras existan. Se borran desde **Ajustes → Borrar datos de ejemplo** sin tocar los datos reales.

## Cálculos
- **Avance ponderado** = Σ(% avance × peso) / Σ peso.
- **Curva S planificada:** cada entregable avanza linealmente entre su inicio y su fin planificado.
- **Curva S real:** se conoce solo el % actual; para fechas pasadas se supone avance lineal desde el inicio hasta hoy (o hasta el fin real).
- **Costos:** presupuesto = suma del plan mensual; real acumulado = suma de los meses registrados; saldo = presupuesto − real. Solo la etapa PFS entra en los indicadores.

### Entregables por etapa
La pestaña **Entregables** tiene dos vistas: **PFS** (en curso, con código Quilla CHP-…) y **Estudio Conceptual** (43 entregables de HLC Chile, listado GI41301005-000-99-LD-001 Rev. 0, con el código del emisor). Solo los entregables PFS entran en el avance ponderado del Resumen. Para cargar el Estudio Conceptual en Supabase, ejecuta una vez `supabase/migracion_entregables_conceptual.sql`.

### Registrar el gasto real del mes
1. Entra como editor → **Costos → ＋ Registrar gasto del mes**.
2. Elige el mes (por defecto, el primer mes cerrado sin real), escribe el real de cada partida (vacío = 0) o usa **Copiar plan del mes**, y guarda.
3. El aviso amarillo indica los meses cerrados que faltan registrar.

El **cuadro resumen por etapa** (PEA, Conceptual, PFS, FS, Detail y Total) replica las filas 1–7 de la hoja PPTO con sus mismas fórmulas, incluidas sus omisiones (PFS sin "Otros" en Total y años; Total por año con +V2 en lugar de +V23). Las celdas donde la fórmula del Excel no suma todas las partidas llevan un asterisco y, al pasar el cursor, muestran la suma completa.

Si tu base ya tenía PFS y FS cargados, ejecuta `supabase/migracion_costos_etapas.sql` para agregar PEA, Conceptual y Detail.

Para cargar el presupuesto en Supabase, ejecuta una vez `supabase/migracion_costos_capex.sql` en el SQL Editor (borra los datos de ejemplo y carga las 33 partidas; se puede volver a ejecutar sin duplicar ni borrar el real registrado).

## Estructura
```
src/config/catalogos.ts        catálogos (especialidades, zonas, estados…)
src/types/models.ts            modelo de datos
src/data/                      adaptadores local y Supabase, datos de ejemplo
src/lib/                       cálculos, validación, Excel/CSV, formato
src/components/ModuloPage.tsx  tabla genérica (CRUD, filtros, import/export, vista móvil)
src/modules/<módulo>/          definición de campos + página de cada módulo
supabase/schema.sql            tablas, restricciones y seguridad RLS
```
Para agregar o cambiar una columna: editar `types/models.ts`, la `definicion.ts` del módulo y `supabase/schema.sql`.

## Módulo Cronograma (Macro PFS Schedule)

Gantt por área y responsable con barras, hitos (★), % de avance, línea de **hoy** y flechas de dependencia.
Incluye el cuadro **Estado por área** y la lista de **Próximos hitos** (también en el Resumen).

**Instalación en Supabase (una sola vez):** SQL Editor → New query → pegar todo `supabase/migracion_cronograma.sql` → **Run**.
Crea las tablas `cronograma` y `estado_areas` con los mismos permisos que el resto (todos leen, solo el editor escribe)
y carga las 46 actividades/hitos y 8 notas de la lámina. Se puede ejecutar de nuevo sin duplicar datos.

**Columnas para Excel/CSV:** Código, Actividad, Área, Responsable, Barra o hito, Tipo, Inicio, Fin / fecha del hito,
% Avance, Orden en el área y **Depende de** (códigos de las predecesoras separados por coma, p. ej. `GEO-03, CSX-02`).

Si cambias `src/data/cronogramaInicial.ts`, regenera el SQL con `node scripts/generar-sql-cronograma.mjs`.

## Perforaciones (en vivo)

La pestaña **Perforaciones** y su parte del **Resumen** ya no se digitan: leen en vivo el
*MPC Surface Drilling Report* (https://dashboard-gerencial-ten.vercel.app/). Se actualiza al abrir la página y cada 10 minutos.

- Solo se consideran **Geometalúrgicos** e **Hidrogeológicos (piezómetros)**. Los sondajes de **recursos** los controla
  Geología y se descartan (también de las máquinas).
- El control es **por zona y tipo**: no se muestra un % global único.
- **% de avance = metros perforados ÷ programados** de cada zona y tipo (sin re-perforaciones), con **tope de 100 %**:
  lo que llega a 100 % se marca **Completado**. Los metros no se muestran: ese detalle está en el dashboard de perforación.
- Se muestran las cantidades de sondajes **terminados** y **en ejecución**.
- **Excepción temporal:** Pampa Negra · Geomet va por **número de sondajes** (terminados ÷ programados) porque el
  dashboard aún no registra todos sus sondajes. Se quita borrando su entrada en `AVANCE_POR_NUMERO`
  (`src/lib/perforacionEnVivo.ts`).
- **Piezómetros**: avance de **perforación** (metros) y de **instalación** (piezómetros "Completado" ÷ programados,
  porque el dashboard solo marca Completado al terminar la instalación).

- Ese dashboard no permite lectura directa desde otro sitio, así que la app la pide a `/api/perforacion`,
  que `vercel.json` redirige a `…/api/dashboard?periodo=30d` (en desarrollo lo hace `vite.config.ts`).
- Si la fuente no responde, se muestran los últimos datos guardados en el navegador.
- La tabla antigua `perforaciones` de Supabase (por sondaje) ya no se usa.
