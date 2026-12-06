# MicoMerindades IA — PWA Micológica para Bercedo y Espinosa (Coto BU-50008)

Aplicación Web Progresiva (**PWA**) offline-first diseñada específicamente para recolectores de setas en **Bercedo (Merindad de Montija)**, **Espinosa de los Monteros** y todo el **Coto Micológico BU-50008 (*La Engaña – Merindades Norte*, Burgos)**.

🌐 **App en vivo (GitHub Pages):** https://endikamr.github.io/mico-merindades-ia/

## Funcionalidades principales

- **Índice Micológico y Pluviometría Real (14 días):** Consulta en directo vía Open-Meteo (con caché offline) para las estaciones de **Espinosa de los Monteros (762 m)** y **Bercedo (735 m)**, lluvia acumulada de 14 días, noches de helada, previsión a 5 días y estimación de fructificación por hábitat (*Hayedo, Robledal, Pinar y Pradera*).
- **Escáner IA Dual (Online + 100% Offline):**
  - **Modo Campo Offline:** Analizador cromático local de fotografía en `<canvas>` + clave dicotómica ponderada de especies de BU-50008 con alertas automáticas de confusión tóxica/mortal.
  - **Modo Visión IA (Gemini Vision BYOK opcional):** Permite configurar localmente tu propia clave API de Google Gemini en `localStorage` para analizar fotos con contexto micológico de Las Merindades.
- **Catálogo de 18 especies emblemáticas de Las Merindades:** Fichas detalladas con láminas botánicas, nombres locales (*onddo, perretxico, ziza hori, urretxa…*), calendario mensual, tamaño mínimo legal en Castilla y León y advertencias sobre especies mortales (*Amanita phalloides, Galerina marginata*) y tóxicas (*Rubroboletus satanas, Entoloma sinuatum, Amanita muscaria*).
- **Mapa Topográfico Interactivo BU-50008 y Setales GPS Privados:**
  - Los **11 aparcamientos oficiales** del Coto BU-50008 convertidos desde las coordenadas oficiales ETRS89 Huso 30 (*Alto el Caballo, La Cubilla, La Naviciada, Cerneja, Pico del Ángel, Fuente el Soto, Monte La Cueva, La Engaña, Manga Ganadera, Pinar Dosante y Parque Eólico*).
  - **Mis Setales Privados:** Registro GPS guardado exclusivamente en tu dispositivo con contador legal de cesta del día (límite recreativo **4 kg/día** general · **2 kg/día** *Calocybe gambosa*), exportación **GPX 1.1** y copia de seguridad **JSON**.
  - **Regreso seguro al coche:** Guarda la posición de tu vehículo al aparcar y calcula distancia y rumbo cardinal para volver seguro con niebla.
- **Coto BU-50008 — Cartera Offline de Permiso y Normativa:** Guarda tu número y vigencia de permiso para consultarlo sin cobertura, tabla de tarifas oficial, directorio telefónico de puntos de venta en Bercedo y Espinosa, checklist pre-salida y resumen del **Decreto 31/2017** de Castilla y León.
- **Instalable y Modo Monte (OLED):** Manifiesto PWA completo, Service Worker offline-first y modo de alto contraste oscuro para uso en el monte.

## Aviso de seguridad

Esta herramienta tiene fines informativos y de apoyo en campo. **Nunca consumas una seta silvestre sin verificación presencial por un micólogo experto.** En caso de sospecha de intoxicación en España, llama al Servicio de Información Toxicológica (**91 562 04 20**) o al **112**.
