# LUC-IA · Campus Management — Parcial 3

App móvil en **Ionic + React + Capacitor + Supabase + Leaflet** para reportar puntos del campus que necesitan atención (sendero bloqueado, zona inundada, luminaria dañada…). Cada reporte guarda la **ubicación**, una **lectura del acelerómetro** y el **clima** del punto (Open-Meteo), y recibe un **tiempo estimado de corrección**.

![Pantallas](docs/capturas-1.png)
![Pantallas](docs/capturas-2.png)
![Pantallas](docs/capturas-3.png)

---

## Para el profesor: cómo probar todo

**Demo en vivo:** https://luc-ia-campus.netlify.app (ábrela en el celular para usar el GPS y el acelerómetro reales).

La app tiene dos tipos de usuario. Para probarlos, crea una cuenta de cada uno desde **Regístrate**:

| Rol | Cómo crear la cuenta | Qué puede hacer |
|---|---|---|
| **Estudiante** | Regístrate → *Estudiante* → nombre, correo y contraseña | Ver el mapa, Ubicarme, crear reportes y seguir su estado |
| **Personal de mantenimiento** | Regístrate → *Personal* → en **Código de personal** escribe **`LUCIA-STAFF-2026`** | Todo lo anterior **+** cambiar el estado: *Iniciar atención → Marcar resuelto → Reabrir* |

- El correo no necesita ser real (no se envía confirmación).
- El código se valida **en el servidor** (trigger de Supabase): si se escribe mal, la cuenta se crea como estudiante.
- Para ver el **tiempo real**, abre las dos cuentas en ventanas distintas (una en incógnito): cuando el personal cambia el estado de un reporte, la otra ventana se actualiza sola.

**Recorrido sugerido:** Estudiante → *Ubicarme* (clima y elevación) → *Nuevo reporte* (3 pasos) → *Guardar* → tocar el marcador → Personal → *Iniciar atención* → *Marcar resuelto* → volver a la ventana del estudiante y ver el cambio.

---

## Cómo cumple cada requisito

| Requisito del parcial | Dónde está |
|---|---|
| **1.** Login y registro con Supabase | `context/AuthContext.tsx`, `pages/Login.tsx`, `pages/Register.tsx` |
| **1.** Mapa con Leaflet tras ingresar | `components/CampusMap.tsx` (react-leaflet), `pages/MapPage.tsx` |
| **1.** Cargar reportes de Supabase con un marcador por cada uno | `context/ReportsContext.tsx` → `cargar()` + marcadores por categoría |
| **1.** Tocar marcador → categoría, descripción, fecha y temperatura | `components/ReportDetail.tsx` (hoja inferior) |
| **1.** "Ubicarme": ubicación, centrar mapa y marcador temporal | `context/LocationContext.tsx` → `ubicarme()`, marcador pulsante en el mapa |
| **2.1** Capturar ubicación con las coordenadas de "Ubicarme" | `pages/NewReport.tsx`, paso 1 |
| **2.2** Capturar movimiento 3 s, x/y/z en vivo, guardar última muestra válida y detener | `hooks/useMotionCapture.ts`, paso 2 |
| **2.3** Categoría (Obstáculo, Infraestructura, Otro) y descripción | `config/catalog.ts`, paso 3 |
| **3.** Open-Meteo: temperatura °C y humedad % (`current.temperature_2m`, `current.relative_humidity_2m`) | `services/openMeteo.ts` → `fetchClima()` |
| **3.** Elevación con `/v1/elevation`, mostrada en el detalle | `services/openMeteo.ts` → `fetchElevacion()`, `ReportDetail.tsx` |
| **3.** Volver a tocar "Ubicarme" vuelve a consultar | `ubicarme()` llama siempre a `cargarClima()` |
| **4.** Tabla `reportes` con todos los campos pedidos | `supabase/schema.sql` |
| **4.** Guardar SOLO con datos completos | Botón deshabilitado + lista "Falta para guardar" en `NewReport.tsx` |
| **4.** Confirmación y marcador nuevo al guardar | Aviso "Reporte guardado…" y el mapa se centra en el nuevo marcador |
| **4.** Al reabrir la app se cargan de nuevo desde Supabase | Sesión persistente + `cargar()` al iniciar |
| **4.** Mensaje y reintentar si se niega la ubicación, falla el clima o el guardado | Avisos con botón **Reintentar** en mapa y formulario |
| **5.** Diseño propio, distinto al de Ionic | `theme/global.css` (paleta café pastel, tipografía Fraunces + Manrope) |

### Extras
- **Dos roles:** *Estudiante* (reporta y sigue sus reportes) y *Personal de mantenimiento* (además cambia el estado: Pendiente → En proceso → Resuelto). El rol de personal requiere un **código** que se valida en Supabase (trigger SQL), no en la app.
- **Tiempo estimado de corrección**, recalculado en vivo:
  `tiempo = base del tipo de daño × severidad × clima × carga de trabajo`
  - Severidad: alta ×0,5 (se atiende antes) · media ×1 · baja ×1,5
  - Clima: +25 % si la humedad es ≥ 85 % y el daño es exterior
  - Carga: +10 % por cada caso abierto de la misma categoría a partir del tercero (máx. +50 %)
  - Cada reporte muestra una **cuenta regresiva** y se marca **Atrasado** si se pasa la fecha límite.
- **Tiempo real:** si otra persona crea o resuelve un reporte, el mapa se actualiza solo.

---

## Correr el proyecto en local

**Opción A, con el backend del autor (más rápido):** crea el `.env` con estos valores (la *publishable key* es pública por diseño; la seguridad la dan las políticas RLS):

```
VITE_SUPABASE_URL=https://wylqwsthzflpgedrbfeq.supabase.co
VITE_SUPABASE_KEY=sb_publishable_FkVj1Nb7mD5121C6FIIbRQ_eFU3WVnz
VITE_DEMO_MODE=true
```

y sigue en el **Paso 3**. **Opción B, con tu propio Supabase:** sigue desde el **Paso 1**.

## Paso 1 · Supabase (10 min)

1. https://supabase.com → **New project**.
2. **SQL Editor → New query** → pega todo `supabase/schema.sql` → **Run**. Crea las tablas `perfiles` y `reportes`, las políticas RLS, los permisos de la API, el trigger del rol y activa Realtime.
3. **Authentication → Sign In / Providers → Email**: desactiva **Confirm email** (para poder entrar apenas te registras).
4. **Project Settings → API Keys**: copia la **Project URL** y la **Publishable key** (`sb_publishable_...`). **Nunca** uses la secret key.

Código de personal de mantenimiento: **`LUCIA-STAFF-2026`** (se cambia en `schema.sql`, función `handle_new_user`).

## Paso 2 · `.env`

Copia `.env.example` como `.env` (junto a `package.json`):

```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_KEY=sb_publishable_xxxxxxxx
VITE_DEMO_MODE=true
```

`VITE_DEMO_MODE=true` simula el acelerómetro **solo si el dispositivo no tiene uno** (PC). En el celular usa el sensor real. Para entregar, déjalo en `false`.

## Paso 3 · Probar en el PC

```bash
npm install
npm run dev
```

## Paso 4 · Probar en el celular (Netlify)

1. `.env` con `VITE_DEMO_MODE=false` → `npm run build`.
2. Arrastra la carpeta **`dist`** a https://app.netlify.com/drop, reclama el sitio y hazlo público.
3. Abre el link en **Chrome del celular** y acepta los permisos de ubicación y movimiento.

---

## Checklist de pruebas

- [ ] Registro como **estudiante** y como **personal** (con el código).
- [ ] El mapa carga los reportes guardados (un marcador por reporte, color por categoría).
- [ ] **Ubicarme** centra el mapa, muestra el punto temporal y la tarjeta con °C, % y elevación.
- [ ] Volver a tocar **Ubicarme** consulta otra vez el clima.
- [ ] **Nuevo reporte**: paso 1 con las coordenadas; paso 2 muestra x, y, z cambiando 3 s y guarda la última muestra; paso 3 categoría + tipo + severidad + descripción.
- [ ] El botón Guardar solo se habilita con todo completo.
- [ ] Al guardar: mensaje de confirmación, el mapa se centra en el marcador nuevo.
- [ ] Tocar un marcador: categoría, descripción, fecha, temperatura, humedad, elevación, acelerómetro y tiempo de corrección.
- [ ] Cerrar y volver a abrir la app: los reportes siguen ahí (vienen de Supabase).
- [ ] Negar el permiso de ubicación → mensaje + **Reintentar**.
- [ ] Sin internet al consultar el clima o al guardar → mensaje + **Reintentar**.
- [ ] Como personal: **Iniciar atención** → **Marcar resuelto**; en otra sesión el cambio aparece en vivo.

## Decisiones tomadas

- **Elevación:** el enunciado pide mostrarla en el detalle pero no está en la lista de campos; se agregó la columna extra `elevacion_m` para que el detalle de cada marcador la muestre siempre.
- **Campos extra** (`tipo`, `severidad`, `horas_estimadas`, `fecha_limite`, `estado`, `resuelto_at`, `autor_nombre`) son para los roles y la estimación de tiempo; los campos obligatorios del enunciado están todos.
- **Mapa base:** OpenStreetMap (sin clave) con un filtro cálido para combinar con la paleta.

## Estructura

```
src/
├── config/      catalog.ts (categorías, tipos de daño, severidades, estados)
├── context/     AuthContext, LocationContext (Ubicarme + clima), ReportsContext (CRUD + realtime)
├── hooks/       useMotionCapture (acelerómetro 3 s), useNow
├── services/    openMeteo.ts (clima y elevación)
├── utils/       sla.ts (estimación del tiempo de corrección)
├── components/  CampusMap, ReportDetail, EtaBar, Badges, Brand, Toast
├── pages/       Login, Register, Tabs, MapPage, NewReport, Reports, Profile
└── theme/       global.css
supabase/schema.sql
```
