# Calculadora de Rentabilidad

Aplicación Astro instalable como PWA y empaquetable como app Android con Capacitor. Calcula el costo real de un producto, su precio mínimo, margen, punto de equilibrio y si realmente es rentable.

## Características

- **Ingredientes y materiales por unidad**: cantidad, unidad y costo unitario.
- **Mano de obra**: horas trabajadas y tarifa por hora.
- **Otros costos del lote**: arriendo, servicios, publicidad, imprevistos, etc.
- **Comisiones por canal de venta**: calcula ingreso bruto, ingreso neto y rentabilidad real.
- **Métricas avanzadas**: costo total, costo unitario, ganancia total/unitaria, margen neto, retorno sobre costo, punto de equilibrio y precio mínimo sugerido.
- **Recetas guardadas localmente**: guardar, cargar, eliminar, exportar e importar.
- **Resumen responsive**: en escritorio queda fijo al lado del formulario; en móvil aparece después de los cálculos para mantener el orden de uso.
- **Modo claro y oscuro**: cambia automáticamente según el sistema o manualmente.
- **PWA instalable**: funciona offline después de la primera carga.
- **Recomendaciones con comisiones**: banner configurable desde `/admin` con recetas, enlaces a productos y videos de YouTube (Turso + Vercel).
- **Android nativo**: proyecto Capacitor listo para generar APK/AAB.

## Requisitos

- Node.js 20 o superior.
- Para generar la app Android: Android Studio, JDK y Android SDK.

## Instalación y uso

```bash
npm install
npm run dev
```

Abre `http://localhost:4321`.

Para generar la versión estática:

```bash
npm run build
npm run preview
```

La app queda en `dist/`.

## Configurar Bre-B, Ko-fi, WhatsApp y redes sociales

Edita `src/config/support.ts`:

```ts
breb: {
  key: '3147508365',
  holder: 'Tu nombre'
},
kofi: {
  url: 'https://ko-fi.com/TU_USUARIO'
},
whatsapp: {
  phone: '+573147508365',
  message: 'Hola, vi tu Calculadora de Rentabilidad.'
},
socials: {
  linkedin: 'https://www.linkedin.com/in/TU_USUARIO/',
  instagram: 'https://www.instagram.com/TU_USUARIO/',
  facebook: 'https://www.facebook.com/TU_PAGINA/',
  x: 'https://x.com/TU_USUARIO',
  youtube: 'https://www.youtube.com/@TU_CANAL',
  blog: 'https://tublog.com'
}
```

- **Bre-B**: la llave puede ser celular, correo, documento o TagAval.
- **Ko-fi**: usa tu URL pública de Ko-fi.
- **WhatsApp**: usa formato internacional con `+` o solo números. Para Colombia, un celular `314...` debe ir como `+57314...`.
- **Redes sociales**: cada icono aparece solo si su URL empieza con `http://` o `https://`. Los campos vacíos no se muestran.

Si un campo de apoyo queda vacío, su botón aparecerá deshabilitado.

## Recomendaciones con comisiones (banner + admin)

La app puede mostrar un banner con recetas para recomendar productos y ganar comisiones. Se configura desde un panel secreto en `/admin` y se guarda en Turso.

Endpoints serverless en Vercel:

- `GET /api/banner` público: devuelve el banner y los items activos.
- `GET|POST /api/admin` protegido por `ADMIN_KEY`: gestiona banner, recomendaciones y enlaces.

Variables de entorno en Vercel:

- `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN` (recomendado), o
- `TURSO_ORG` + `TURSO_PLATFORM_TOKEN` (más `TURSO_DATABASE_NAME` y `TURSO_GROUP` opcionales) para crear la base de datos automáticamente en la primera llamada a `/api/banner`.
- `ADMIN_KEY`: clave secreta del panel `/admin`.

Flujo:

1. Crea la base de datos en Turso o configura las variables de Platform API.
2. Agrega las variables en Vercel → Settings → Environment Variables.
3. Abre `https://tu-app.vercel.app/admin` e ingresa la `ADMIN_KEY`.
4. La primera llamada crea las tablas `banner_settings`, `recommendations` y `recommendation_links` si no existen.

En el panel puedes definir título/subtítulo del banner, activar o desactivar la sección, y por cada recomendación: título, descripción, receta/notas, nota de comisión, orden, visibilidad y enlaces (producto, YouTube u otro).

> Nota: `astro dev` no ejecuta las funciones de `/api`. Para probarlas localmente usa `vercel dev`, o despliega en Vercel.

Para la app Android/Capacitor, `/api/banner` no existe dentro del APK. Define `PUBLIC_API_BASE_URL=https://tu-dominio.vercel.app` al compilar/sincronizar para que la app lea el banner desde tu despliegue web:

```bash
PUBLIC_API_BASE_URL=https://tu-dominio.vercel.app npm run cap:android
```

Si la variable queda vacía, la app intenta `/api/banner` relativo y la sección permanece oculta cuando la API no responde.

## Instalar como PWA en Android

1. Publica el proyecto en un hosting HTTPS, por ejemplo Vercel.
2. Abre la URL en Chrome Android.
3. Usa el menú de Chrome → **Instalar app** o **Agregar a pantalla de inicio**.
4. La app se abrirá en pantalla completa y podrá funcionar offline.

En desarrollo local también puedes probar la instalación desde `http://localhost:4321`.

## Actualizaciones de la PWA

La app detecta nuevas versiones del service worker y muestra un aviso con el botón **Actualizar**. En Android, la PWA instalada recarga con los nuevos cambios cuando el usuario acepta la actualización.

Para publicar una actualización:

1. Sube `APP_VERSION` en `src/config/app.ts`.
2. Sube el sufijo de `CACHE_NAME` en `public/sw.js` si quieres forzar limpieza completa de caché.
3. Ejecuta `npm run build` y despliega `dist/`.
4. Los usuarios con la PWA instalada verán el aviso **Nueva versión disponible** la próxima vez que abran la app o cuando vuelva a estar visible.

Si cambian el nombre o el icono del manifest, Android/Chrome puede tardar en refrescar el acceso directo. En ese caso el usuario puede eliminar la PWA instalada y volver a instalarla desde el navegador; el service worker ya trae la versión nueva.

La app Android generada con Capacitor no se actualiza sola: para publicar cambios hay que volver a ejecutar `npm run cap:android`, generar un nuevo APK/AAB y distribuirlo.

## Generar la app Android con Capacitor

El proyecto incluye `capacitor.config.json` y la carpeta `android/`.

```bash
npm run android
```

Esto ejecuta `astro build`, sincroniza `dist/` con Capacitor y abre Android Studio.

También puedes sincronizar manualmente:

```bash
npm run cap:android
npx cap open android
```

Dentro de Android Studio:

1. Espera a que termine el Gradle sync.
2. Para probar en un dispositivo o emulador: **Run**.
3. Para generar APK/AAB: **Build → Generate Signed App Bundle / APK**.

Para compilar un APK debug desde terminal dentro de `android/`:

```bash
cd android
gradlew.bat assembleDebug
```

El APK quedará en `android/app/build/outputs/apk/debug/`.

## Actualizar iconos y splash Android

Los archivos fuente están en `assets/`:

```bash
npm run icons
npm run assets:android
```

`npm run icons` regenera los PNG de PWA y assets con `scripts/generate_icons.py`.

## Estructura del proyecto

```text
src/
  pages/index.astro          # Página principal
  pages/admin.astro          # Panel admin secreto (/admin)
  layouts/BaseLayout.astro   # HTML base, tema y PWA
  styles/global.css          # Diseño responsive claro/oscuro
  scripts/calculator.ts      # Lógica de cálculo y recetas
  scripts/recommendations.ts # Banner público desde /api/banner
  scripts/admin.ts           # Panel admin (/api/admin)
  scripts/theme.ts           # Tema claro/oscuro
  scripts/pwa.ts             # Service Worker e instalación
  config/support.ts          # Llave Bre-B, Ko-fi y WhatsApp
api/
  banner.js                  # GET público del banner (Vercel Function)
  admin.js                   # GET/POST protegido por ADMIN_KEY
lib/server/
  turso.js                   # Cliente Turso, schema y auto-creación opcional
  http.js                    # Respuestas JSON y validación ADMIN_KEY
  queries.js                 # Consultas compartidas del banner
db/
  schema.sql                 # Esquema SQL de referencia del banner
public/
  manifest.webmanifest       # Configuración PWA
  sw.js                      # Service Worker offline
  icons/                     # Iconos PWA
assets/                      # Icono y splash para Android
android/                     # Proyecto nativo Capacitor
capacitor.config.json        # Configuración Android
vercel.json                  # Headers para PWA en Vercel
```

## Privacidad

Las recetas y los datos del formulario de la calculadora se guardan en `localStorage` del dispositivo. El banner de recomendaciones usa Turso solo para el contenido público que configuras en `/admin`; no almacena datos personales de los usuarios ni las recetas locales de cada persona.

## Despliegue en Vercel

Vercel detecta Astro automáticamente y también compila las funciones de `/api`. Configura:

- **Framework preset**: Astro
- **Build command**: `npm run build`
- **Output directory**: `dist`

Agrega las variables de entorno (`TURSO_*` y `ADMIN_KEY`) en Vercel antes del primer despliegue o antes de abrir `/admin`.

`vercel.json` ya incluye headers para `sw.js`, `manifest.webmanifest`, iconos, `/admin` (`noindex`) y `/api/*` (`no-store`).
