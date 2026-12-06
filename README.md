# MicoMerindades IA — PWA Micológica para Bercedo, El Cabrío y Espinosa (Coto BU-50008)

Aplicación Web Progresiva (**PWA**) offline-first para recolectores de setas en **Bercedo (Merindad de Montija)**, **Alto del Cabrío**, **Espinosa de los Monteros** y todo el **Coto Micológico BU-50008 (*La Engaña – Merindades Norte*, Burgos)**.

🌐 **App en vivo (GitHub Pages):** https://endikamr.github.io/mico-merindades-ia/

## Novedades v2

- **Rutas de Setas Ida y Vuelta por Tipo + Punto de Partida Libre:**
  - Filtra rutas **Ida y Vuelta** por tipo: **Perretxico (El Cabrío)**, **Boletus (Hayedo)**, **Níscalo (Pinar)**, **Familiar / Suave** y **Montaña / Exigente**.
  - Elige cualquier **dirección de salida** (geocodificada en tiempo real) o **tu ubicación GPS actual**: calcula tanto el acceso ida y vuelta por carretera como el recorrido a pie con retorno al punto de inicio, listo para abrir en **Google Maps Ida y Vuelta** o descargar en **GPX 1.1**.
  - **Constructor de Ruta Ida y Vuelta por tus Setales de Perretxico:** genera automáticamente un itinerario circular desde tu dirección/GPS pasando por tus marcadores privados de El Cabrío.
- **Integración Google Maps + Puente MCP (JSON-RPC 2.0):**
  - Cliente MCP HTTP configurable (`maps_geocode`, `maps_directions`, `maps_elevation`) con prueba de conexión `tools/list` y respaldo automático mediante **OpenStreetMap Nominatim**, **OSRM** y enlaces nativos de **Google Maps**.
- **Importador Privado de Marcadores de Google Maps (El Cabrío / Perretxicos):**
  - Importa en 1 clic tus marcadores guardados de **Google Takeout** (`Saved Places.json`, `.csv`), **Google My Maps** (`.kml`), **GPX** o enlaces/coordenadas pegadas directamente desde Google Maps, etiquetándolos como setales de **Perretxico (*Calocybe gambosa*)** 100 % privados en el dispositivo (nunca expuestos en el repositorio público).
- **Escáner de Visión con Gemini 4 (Google AI Studio):**
  - Soporte nativo para **`gemini-4-hydrogen`** (por defecto, rápido y con capa gratuita en AI Studio), **`gemini-4-neon`**, **`gemini-4-carbon`** y **`gemini-3.8-flash`**, además de ID personalizado.
  - Sube hasta **3 ángulos simultáneos** (sombrero, himenio y base del pie) para un análisis morfológico riguroso, con soporte de **múltiples claves de Google AI Studio** almacenadas únicamente en `localStorage` (rotación automática ante cuota) + **Clave de Campo Offline**.
- **Tiempo en Tiempo Real + Suelo + Radar de Lluvia:**
  - Estaciones en vivo en **Espinosa de los Monteros (762 m)**, **Bercedo (735 m)** y **Alto del Cabrío (750 m)** vía **Open-Meteo** con refresco automático cada 10 minutos.
  - Incluye **temperatura y humedad del suelo (6 cm)**, punto de rocío, presión atmosférica, **previsión hora a hora (12h)**, lluvia acumulada 14 días, **horario legal diurno Orto→Ocaso (Decreto 31/2017)** y capa interactiva de **Radar de Lluvia en Vivo (RainViewer)** sobre el mapa topográfico.

## Aviso de seguridad

Esta herramienta tiene fines informativos y de apoyo en campo. **Nunca consumas una seta silvestre sin verificación presencial por un micólogo experto.** En caso de sospecha de intoxicación en España, llama al Servicio de Información Toxicológica (**91 562 04 20**) o al **112**.
