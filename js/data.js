/**
 * MicoMerindades IA — Base de conocimiento oficial, rutas ida y vuelta y micología
 * Área Regulada: Coto Micológico BU-50008 "La Engaña - Merindades Norte"
 * Municipios: Merindad de Montija (Bercedo / Alto del Cabrío), Espinosa de los Monteros,
 *             Merindad de Sotoscueva y Merindad de Valdeporres (Burgos).
 */

window.MICO_DATA = {
  coto: {
    code: 'BU-50008',
    name: 'La Engaña – Merindades Norte',
    portalUrl: 'https://micologiamerindadesnorte.es/',
    permisosUrl: 'https://micologiamerindadesnorte.es/permisos/',
    cylUrl: 'https://www.micologiacyl.es/areas/bu-50008',
    municipalities: [
      'Merindad de Montija (Bercedo / El Cabrío)',
      'Espinosa de los Monteros',
      'Merindad de Sotoscueva',
      'Merindad de Valdeporres'
    ],
    limits: {
      recreativoGeneralKg: 4,
      recreativoPerretxicoKg: 2,
      comercialGeneralKg: 20,
      comercialPerretxicoKg: 10
    },
    tariffs: [
      { tipo: 'Diario (Foráneo)', validez: '1 jornada', recreativo: '10 €', comercial: '—', donde: 'Online / Puntos locales' },
      { tipo: 'Dos Días (Foráneo)', validez: '2 días consecutivos', recreativo: '15 €', comercial: '—', donde: 'Online / Puntos locales' },
      { tipo: 'Temporada Empadronado', validez: 'Hasta 31 dic', recreativo: '10 €', comercial: '30 €', donde: 'Ayuntamiento' },
      { tipo: 'Temporada Vinculado', validez: 'Hasta 31 dic', recreativo: '30 €', comercial: '300 €', donde: 'Ayuntamiento' },
      { tipo: 'Temporada Foráneo', validez: 'Hasta 31 dic', recreativo: '60 €', comercial: '300 €', donde: 'Online (Rec.) / Ayto. (Com.)' }
    ],
    permitPoints: [
      {
        name: 'Ayuntamiento de Merindad de Montija',
        town: 'Bercedo',
        type: 'Ayuntamiento',
        address: 'Carretera Bilbao, 34 · 09569 Bercedo',
        phone: '947 740 736',
        lat: 43.0956,
        lon: -3.4426,
        note: 'Emisión de permisos de Empadronado, Vinculado y Comercial.'
      },
      {
        name: 'Ayuntamiento de Espinosa de los Monteros',
        town: 'Espinosa',
        type: 'Ayuntamiento',
        address: 'Plaza Sancho García, 1 · 09560 Espinosa de los Monteros',
        phone: '947 120 002',
        lat: 43.0771,
        lon: -3.5494,
        note: 'Emisión oficial para empadronados, vinculados y consultas del coto.'
      },
      {
        name: 'Estación de Servicio San Miguel',
        town: 'Bercedo',
        type: 'Punto de venta',
        address: 'Carretera CL-629, km 62 · 09569 Bercedo de Montija',
        phone: '947 140 015',
        lat: 43.0929,
        lon: -3.4495,
        note: 'Junto al acceso al Alto del Cabrío subiendo desde Bilbao/Balmaseda.'
      },
      {
        name: 'Bar-Panadería Bercedo',
        town: 'Bercedo',
        type: 'Punto de venta',
        address: 'Ctra. Laredo, nº 8 · Barrio La Estación, Bercedo',
        phone: '947 140 180',
        lat: 43.0968,
        lon: -3.4408,
        note: 'Permisos locales junto al barrio de La Estación.'
      },
      {
        name: 'El Bar de Bercedo / Bar Pereda',
        town: 'Bercedo',
        type: 'Punto de venta',
        address: 'Carretera Bilbao, 34 · 09569 Bercedo',
        phone: '947 740 736',
        lat: 43.0955,
        lon: -3.4429,
        note: 'En el centro de Bercedo, punto habitual de seteros.'
      },
      {
        name: 'Bar Restaurante El Crucero',
        town: 'Montija',
        type: 'Punto de venta',
        address: 'El Crucero de Montija, s/n · 09569 Loma de Montija',
        phone: '947 140 202',
        lat: 43.0637,
        lon: -3.4696,
        note: 'Cruce estratégico entre Bercedo, Villasante y Espinosa.'
      },
      {
        name: 'Bar Donde Juanjo',
        town: 'Espinosa',
        type: 'Punto de venta',
        address: 'Plaza Sancho García, 25 · 09560 Espinosa de los Monteros',
        phone: '947 143 736',
        lat: 43.0775,
        lon: -3.5488,
        note: 'En la plaza mayor de Espinosa de los Monteros.'
      },
      {
        name: 'La Estación de Espinosa',
        town: 'Espinosa',
        type: 'Punto de venta',
        address: 'Calle la Estación, 3 · 09560 Espinosa de los Monteros',
        phone: '630 887 243',
        lat: 43.0736,
        lon: -3.5515,
        note: 'Expedición de permisos junto a la estación.'
      },
      {
        name: 'Ayuntamiento de Merindad de Sotoscueva',
        town: 'Sotoscueva',
        type: 'Ayuntamiento',
        address: 'Félix Rodríguez de la Fuente, s/n · 09568 Cornejo',
        phone: '947 138 681',
        lat: 43.0358,
        lon: -3.6352,
        note: 'Gestión de montes de Sotoscueva y entorno Ojo Guareña.'
      },
      {
        name: 'Ayuntamiento de Merindad de Valdeporres',
        town: 'Valdeporres',
        type: 'Ayuntamiento',
        address: 'Plaza Valdeporres, nº 1 · 09574 Pedrosa de Valdeporres',
        phone: '947 130 010',
        lat: 43.0169,
        lon: -3.7385,
        note: 'Gestión del sector occidental: La Engaña y Pinar de Dosante.'
      }
    ],
    // Coordenadas oficiales convertidas desde ETRS89 Huso 30N (micologiamerindadesnorte.es)
    officialParkings: [
      {
        id: 'alto-caballo',
        name: 'Aparcamiento Alto el Caballo',
        municipality: 'Espinosa de los Monteros',
        lat: 43.12701,
        lon: -3.53611,
        utm: 'X: 456393 · Y: 4775059',
        elevation: '1.080 m',
        habitats: ['Hayedo', 'Robledal'],
        speciesHint: 'Boletus edulis, Cantharellus cibarius, Craterellus, Russula cyanoxantha'
      },
      {
        id: 'la-cubilla',
        name: 'Aparcamiento La Cubilla',
        municipality: 'Merindad de Montija (Bercedo)',
        lat: 43.10587,
        lon: -3.46428,
        utm: 'X: 462222 · Y: 4772676',
        elevation: '865 m',
        habitats: ['Hayedo', 'Robledal', 'Pradera'],
        speciesHint: 'Boletus edulis, Boletus aereus, Perretxico en bordes, Rebozuelo'
      },
      {
        id: 'la-naviciada',
        name: 'Aparcamiento La Naviciada',
        municipality: 'Merindad de Montija (Bercedo)',
        lat: 43.11614,
        lon: -3.43221,
        utm: 'X: 464838 · Y: 4773803',
        elevation: '920 m',
        habitats: ['Hayedo', 'Pinar'],
        speciesHint: 'Boletus edulis, Níscalo en repoblaciones, Lengua de vaca'
      },
      {
        id: 'cerneja',
        name: 'Segundo Paso Canadiense Cerneja',
        municipality: 'Merindad de Montija (Bercedo)',
        lat: 43.09911,
        lon: -3.51862,
        utm: 'X: 457796 · Y: 4771951',
        elevation: '955 m',
        habitats: ['Hayedo', 'Pradera'],
        speciesHint: 'Boletus edulis, Calocybe gambosa en primavera, Senderuela'
      },
      {
        id: 'pico-angel',
        name: 'Aparcamiento Pico del Ángel',
        municipality: 'Merindad de Sotoscueva',
        lat: 43.06653,
        lon: -3.65325,
        utm: 'X: 446812 · Y: 4768410',
        elevation: '940 m',
        habitats: ['Hayedo', 'Robledal'],
        speciesHint: 'Boletus edulis, Rebozuelo, Trompeta de los muertos'
      },
      {
        id: 'fuente-soto',
        name: 'Aparcamiento Fuente el Soto',
        municipality: 'Merindad de Sotoscueva',
        lat: 43.07781,
        lon: -3.64310,
        utm: 'X: 447648 · Y: 4769656',
        elevation: '990 m',
        habitats: ['Hayedo', 'Robledal'],
        speciesHint: 'Hongo calabaza, Carbonera, Lengua de vaca'
      },
      {
        id: 'monte-cueva',
        name: 'Acceso Monte La Cueva',
        municipality: 'Merindad de Sotoscueva',
        lat: 43.05577,
        lon: -3.64385,
        utm: 'X: 447568 · Y: 4767209',
        elevation: '830 m',
        habitats: ['Robledal', 'Pradera'],
        speciesHint: 'Boletus aereus, Amanita caesarea, Parasol'
      },
      {
        id: 'la-engana',
        name: 'Área Recreativa La Engaña',
        municipality: 'Merindad de Valdeporres',
        lat: 43.05612,
        lon: -3.73020,
        utm: 'X: 440537 · Y: 4767305',
        elevation: '790 m',
        habitats: ['Hayedo', 'Robledal', 'Pinar'],
        speciesHint: 'Boletus edulis, Rebozuelo, Níscalo en zonas de pino'
      },
      {
        id: 'manga-ganadera',
        name: 'Aparcamiento Manga Ganadera',
        municipality: 'Merindad de Valdeporres',
        lat: 43.07520,
        lon: -3.71456,
        utm: 'X: 441828 · Y: 4769413',
        elevation: '1.010 m',
        habitats: ['Hayedo', 'Pradera'],
        speciesHint: 'Boletus edulis, Calocybe gambosa en prados altos'
      },
      {
        id: 'pinar-dosante',
        name: 'Aparcamiento Pinar Dosante',
        municipality: 'Merindad de Valdeporres',
        lat: 43.02705,
        lon: -3.75573,
        utm: 'X: 438429 · Y: 4764096',
        elevation: '860 m',
        habitats: ['Pinar'],
        speciesHint: 'Lactarius deliciosus (Níscalo), Boletus pinophilus'
      },
      {
        id: 'parque-eolico',
        name: 'Aparcamiento Parque Eólico',
        municipality: 'Merindad de Valdeporres',
        lat: 43.05578,
        lon: -3.80899,
        utm: 'X: 434120 · Y: 4767327',
        elevation: '1.050 m',
        habitats: ['Pinar', 'Pradera'],
        speciesHint: 'Níscalo, Macrolepiota procera, Senderuela'
      }
    ],
    rules: [
      {
        title: 'Recipiente aireado obligatorio',
        detail: 'Transporta las setas en cesta rígida o semirrígida porosa (mimbre, castaño, caña) para permitir la caída de esporas. Prohibido usar bolsas de plástico o cubos cerrados.'
      },
      {
        title: 'Herramienta y corte respetuoso',
        detail: 'Solo se permite navaja, cuchillo o tijeras con hoja inferior a 11 cm. Prohibido llevar rastrillos, hoces, azadas o remover el mantillo y el musgo.'
      },
      {
        title: 'Tamaños mínimos legales (Decreto 31/2017 CyL)',
        detail: 'General: 4 cm de sombrero · Perretxico (Calocybe gambosa): 3 cm (recomendado 4 cm) · Senderuela y Helvella: 2 cm · Colmenillas y Coprinus: 4 cm de altura · Sparassis: 10 cm.'
      },
      {
        title: 'Cupos diarios en BU-50008',
        detail: 'Permiso Recreativo: máximo 4 kg/día sumando todas las especies, o 2 kg/día si se trata de perretxico. Permiso Comercial: 20 kg/día (10 kg/día de perretxico).'
      },
      {
        title: 'Horario diurno y seguridad cinegética',
        detail: 'Prohibido recolectar de noche (del ocaso al orto) y en montes donde exista una cacería colectiva autorizada o trabajos forestales con maquinaria.'
      },
      {
        title: 'Documentación y portillas',
        detail: 'Lleva siempre el DNI y el permiso BU-50008 vigente. Aparca en los estacionamientos señalizados sin obstruir pistas y deja cerradas todas las portillas ganaderas.'
      }
    ],
    checklist: [
      { id: 'dni', label: 'DNI / Documento de identidad' },
      { id: 'permiso', label: 'Permiso BU-50008 (impreso o guardado en la app)' },
      { id: 'cesta', label: 'Cesta de mimbre o recipiente aireado (nada de plástico)' },
      { id: 'navaja', label: 'Navaja setera (hoja < 11 cm) con cepillo' },
      { id: 'bateria', label: 'Móvil cargado + ubicación del coche guardada antes de entrar al hayedo' },
      { id: 'ropa', label: 'Capa impermeable y prenda de color visible (otoño / temporada de batidas)' }
    ]
  },

  // Estaciones meteorológicas en tiempo real (Open-Meteo + Suelo + Orto/Ocaso)
  weatherStations: {
    espinosa: {
      id: 'espinosa',
      name: 'Espinosa de los Monteros',
      lat: 43.0771,
      lon: -3.5494,
      elevation: 762,
      zoneNote: 'Acceso directo a Alto el Caballo, Cerneja, Lunada y Estacas de Trueba.'
    },
    bercedo: {
      id: 'bercedo',
      name: 'Bercedo (Merindad de Montija)',
      lat: 43.0956,
      lon: -3.4426,
      elevation: 735,
      zoneNote: 'Puerta oriental hacia La Cubilla, La Naviciada y Montes de Ordunte.'
    },
    cabrio: {
      id: 'cabrio',
      name: 'Alto del Cabrío (Zona Perretxico)',
      lat: 43.09111,
      lon: -3.43556,
      elevation: 750,
      zoneNote: 'Praderas calizas, espinos albares y lindes de robledal entre Bercedo y Villasana.'
    }
  },

  // Sector de referencia para setales de Perretxico (los marcadores exactos del usuario se importan en privado)
  perretxicoZones: [
    {
      id: 'zona-cabrio',
      name: 'Sector Perretxico · Alto del Cabrío',
      lat: 43.09111,
      lon: -3.43556,
      radiusM: 1250,
      description: 'Entorno de El Cabrío (750 m): campas húmedas, setos de espino albar y prados de montaña ideales para Calocybe gambosa en abril–junio.'
    },
    {
      id: 'zona-quintana-cerneja',
      name: 'Sector Perretxico · Quintana de los Prados – Cerneja',
      lat: 43.0845,
      lon: -3.5145,
      radiusM: 1100,
      description: 'Praderas de media montaña entre Quintana de los Prados y las subidas a Cerneja (800–960 m).'
    }
  ],

  // Rutas micológicas IDA Y VUELTA categorizadas por tipo
  routes: [
    {
      id: 'ruta-cabrio-perretxico',
      name: 'Praderas y Espinos de El Cabrío – Bercedo',
      types: ['perretxico', 'familiar'],
      typeLabel: 'Perretxico · Familiar',
      format: 'Ida y vuelta (circular suave)',
      difficulty: 'Fácil',
      distanceKm: 5.4,
      elevationGainM: 165,
      durationMin: 110,
      season: 'Abril – Junio (Primavera)',
      habitat: 'Pradera y lindes de espino',
      targetSpecies: ['Calocybe gambosa (Perretxico)', 'Marasmius oreades (Senderuela)'],
      startName: 'Alto del Cabrío / Bercedo (750 m)',
      trailhead: { lat: 43.09111, lon: -3.43556 },
      description: 'Recorrido de ida y vuelta por las campas calizas, linderos de espino albar y robledales abiertos del entorno de El Cabrío y Bercedo. Ideal para enlazar con tus propios marcadores privados de perretxico importados de Google Maps.',
      waypoints: [
        { name: 'Salida · Alto del Cabrío', lat: 43.09111, lon: -3.43556 },
        { name: 'Campas altas de Bercedo', lat: 43.0962, lon: -3.4438 },
        { name: 'Linde de espinos (retorno)', lat: 43.1008, lon: -3.4495 },
        { name: 'Vaguada prados orientales', lat: 43.0972, lon: -3.4328 },
        { name: 'Regreso · Alto del Cabrío', lat: 43.09111, lon: -3.43556 }
      ]
    },
    {
      id: 'ruta-alto-caballo-boletus',
      name: 'Hayedo de Alto el Caballo – Espinosa',
      types: ['boletus', 'montana'],
      typeLabel: 'Boletus · Montaña',
      format: 'Ida y vuelta',
      difficulty: 'Media',
      distanceKm: 7.8,
      elevationGainM: 310,
      durationMin: 165,
      season: 'Septiembre – Noviembre',
      habitat: 'Hayedo atlántico húmedo',
      targetSpecies: ['Boletus edulis', 'Cantharellus cibarius', 'Craterellus cornucopioides'],
      startName: 'Aparcamiento Alto el Caballo (1.080 m)',
      trailhead: { lat: 43.12701, lon: -3.53611 },
      description: 'Clásica ruta micológica de ida y vuelta por el corazón de los hayedos de Espinosa de los Monteros. Recorre laderas umbrías y vaguadas musgosas con retorno exacto al aparcamiento oficial BU-50008.',
      waypoints: [
        { name: 'P. Oficial Alto el Caballo', lat: 43.12701, lon: -3.53611 },
        { name: 'Umbría del hayedo norte', lat: 43.1332, lon: -3.5418 },
        { name: 'Collado y musgueras (punto de giro)', lat: 43.1394, lon: -3.5315 },
        { name: 'Senda de regreso por loma', lat: 43.1325, lon: -3.5295 },
        { name: 'Regreso · Alto el Caballo', lat: 43.12701, lon: -3.53611 }
      ]
    },
    {
      id: 'ruta-cubilla-hayedo',
      name: 'Hayedo y Robledal de La Cubilla – Bercedo',
      types: ['boletus', 'familiar'],
      typeLabel: 'Boletus · Familiar',
      format: 'Ida y vuelta (circular)',
      difficulty: 'Fácil / Media',
      distanceKm: 6.2,
      elevationGainM: 210,
      durationMin: 130,
      season: 'Agosto – Noviembre',
      habitat: 'Hayedo y robledal mixto',
      targetSpecies: ['Boletus edulis', 'Boletus aereus', 'Hydnum repandum', 'Cantharellus cibarius'],
      startName: 'Aparcamiento La Cubilla (865 m)',
      trailhead: { lat: 43.10587, lon: -3.46428 },
      description: 'Ruta cómoda de ida y vuelta desde el aparcamiento de La Cubilla (Merindad de Montija), combinando robledales templados al inicio y hayedos frescos en la cota alta.',
      waypoints: [
        { name: 'P. Oficial La Cubilla', lat: 43.10587, lon: -3.46428 },
        { name: 'Robledal de media ladera', lat: 43.1112, lon: -3.4695 },
        { name: 'Hayedo superior (punto de giro)', lat: 43.1168, lon: -3.4612 },
        { name: 'Pista forestal de retorno', lat: 43.1105, lon: -3.4578 },
        { name: 'Regreso · La Cubilla', lat: 43.10587, lon: -3.46428 }
      ]
    },
    {
      id: 'ruta-dosante-niscalo',
      name: 'Pinar de Dosante – Valdeporres',
      types: ['niscalo', 'familiar'],
      typeLabel: 'Níscalo · Familiar',
      format: 'Ida y vuelta',
      difficulty: 'Fácil',
      distanceKm: 5.8,
      elevationGainM: 140,
      durationMin: 115,
      season: 'Octubre – Diciembre',
      habitat: 'Pinar silvestre',
      targetSpecies: ['Lactarius deliciosus (Níscalo)', 'Boletus pinophilus'],
      startName: 'Aparcamiento Pinar Dosante (860 m)',
      trailhead: { lat: 43.02705, lon: -3.75573 },
      description: 'Senda muy agradecida y sin grandes pendientes por el Pinar de Dosante. Perfecta en otoño tardío tras las primeras noches frescas, con ida por loma soleada y vuelta por pista baja.',
      waypoints: [
        { name: 'P. Oficial Pinar Dosante', lat: 43.02705, lon: -3.75573 },
        { name: 'Claros de pino silvestre', lat: 43.0324, lon: -3.7632 },
        { name: 'Cortafuegos norte (punto de giro)', lat: 43.0372, lon: -3.7564 },
        { name: 'Regreso por vaguada del pinar', lat: 43.0315, lon: -3.7505 },
        { name: 'Regreso · Pinar Dosante', lat: 43.02705, lon: -3.75573 }
      ]
    },
    {
      id: 'ruta-cerneja-mixta',
      name: 'Cerneja y Campas de Quintana',
      types: ['perretxico', 'boletus'],
      typeLabel: 'Perretxico · Boletus',
      format: 'Ida y vuelta',
      difficulty: 'Media',
      distanceKm: 6.9,
      elevationGainM: 230,
      durationMin: 140,
      season: 'Primavera y Otoño',
      habitat: 'Pradera alta y hayedo',
      targetSpecies: ['Calocybe gambosa', 'Boletus edulis', 'Macrolepiota procera'],
      startName: 'Segundo Paso Canadiense Cerneja (955 m)',
      trailhead: { lat: 43.09911, lon: -3.51862 },
      description: 'Ruta versátil de doble temporada entre el paso canadiense de Cerneja y las praderas colindantes hacia Quintana de los Prados: perretxico y senderuela en primavera, boletus y parasol en otoño.',
      waypoints: [
        { name: 'P. Oficial Cerneja', lat: 43.09911, lon: -3.51862 },
        { name: 'Campas ganaderas altas', lat: 43.0928, lon: -3.5152 },
        { name: 'Linde bosque Quintana (punto de giro)', lat: 43.0858, lon: -3.5128 },
        { name: 'Retorno por borde del hayedo', lat: 43.0942, lon: -3.5245 },
        { name: 'Regreso · Cerneja', lat: 43.09911, lon: -3.51862 }
      ]
    },
    {
      id: 'ruta-naviciada-montana',
      name: 'Pinares y Hayedos de La Naviciada – Ordunte',
      types: ['niscalo', 'boletus', 'montana'],
      typeLabel: 'Níscalo · Montaña',
      format: 'Ida y vuelta',
      difficulty: 'Exigente',
      distanceKm: 8.6,
      elevationGainM: 360,
      durationMin: 185,
      season: 'Septiembre – Noviembre',
      habitat: 'Pinar de repoblación y hayedo',
      targetSpecies: ['Lactarius deliciosus', 'Boletus edulis', 'Hydnum repandum'],
      startName: 'Aparcamiento La Naviciada (920 m)',
      trailhead: { lat: 43.11614, lon: -3.43221 },
      description: 'Travesía de montaña de ida y vuelta sobre Bercedo hacia las estribaciones de Ordunte. Combina repoblaciones de pino para níscalo con hayedos húmedos en altura para boletus y lengua de vaca.',
      waypoints: [
        { name: 'P. Oficial La Naviciada', lat: 43.11614, lon: -3.43221 },
        { name: 'Pinar de repoblación', lat: 43.1225, lon: -3.4285 },
        { name: 'Cota alta Ordunte (punto de giro)', lat: 43.1292, lon: -3.4376 },
        { name: 'Bajada por hayedo oriental', lat: 43.1218, lon: -3.4412 },
        { name: 'Regreso · La Naviciada', lat: 43.11614, lon: -3.43221 }
      ]
    }
  ],

  // Especies emblemáticas del Coto BU-50008 (comestibles + tóxicas/mortales de confusión obligatoria)
  species: [
    {
      id: 'boletus-edulis',
      common: 'Boleto / Hongo calabaza',
      localName: 'Onddo zuri · Calabaza',
      scientific: 'Boletus edulis',
      edibility: 'excelente',
      edibilityLabel: 'Comestible excelente',
      image: './assets/img/boletus-edulis.webp',
      svgStyle: { cap: '#8c5328', capDark: '#5b3316', stipe: '#e8dcc4', gills: '#f2e8c9', shape: 'boletus' },
      habitats: ['Hayedo', 'Robledal', 'Pinar'],
      months: [8, 9, 10, 11],
      minSizeCm: 4,
      traits: { hymenium: 'poros', capColors: ['marron', 'ocre'], ring: 'no', volva: 'no', bruising: 'no' },
      summary: 'La joya otoñal de los hayedos de Espinosa, Alto el Caballo y La Cubilla. Sombrero pardo avellana con borde fino blanquecino y pie grueso con retícula blanca en la parte superior.',
      merindadesNote: 'Tras lluvias abundantes de septiembre u octubre seguidas de 10-14 días templados (12-18 °C), brota con fuerza en hayedos húmedos de 850 a 1.150 m.',
      identification: [
        'Tubos y poros blancos en ejemplares jóvenes, luego amarillo-verdosos; nunca azulean al corte.',
        'Pie ventrudo, blanquecino o avellana claro, con fina red (retícula) blanca en el tercio superior.',
        'Carne blanca, firme y compacta, inmutable al corte, de olor fúngico dulce y sabor a avellana.'
      ],
      confusions: [
        'Tylopilus felleus (no tóxico, extremadamente amargo; poros rosados al madurar y retícula oscura).',
        'Rubroboletus satanas (TÓXICO; sombrero blanquecino, poros rojos y carne que azulea).'
      ],
      culinary: 'Limpia con cepillo y paño húmedo (no sumergir en agua). Ideal a la plancha en láminas gruesas, en revuelto, carpaccio joven o deshidratado.'
    },
    {
      id: 'lactarius-deliciosus',
      common: 'Níscalo / Robellón',
      localName: 'Esnegorri · Níscalo',
      scientific: 'Lactarius deliciosus',
      edibility: 'excelente',
      edibilityLabel: 'Comestible excelente',
      image: './assets/img/lactarius-deliciosus.webp',
      svgStyle: { cap: '#d96b27', capDark: '#a64411', stipe: '#e28848', gills: '#ee893b', shape: 'funnel' },
      habitats: ['Pinar'],
      months: [9, 10, 11, 12],
      minSizeCm: 4,
      traits: { hymenium: 'laminas', capColors: ['naranja'], ring: 'no', volva: 'no', bruising: 'latex-naranja' },
      summary: 'Inconfundible por su sombrero naranja zanahoria con círculos concéntricos y látex color zanahoria vivo al corte. Rey de los pinares de Dosante, La Naviciada y Valdeporres.',
      merindadesNote: 'Abunda en pinares silvestres y de repoblación de 800 a 1.100 m, aguantando incluso las primeras noches frías de noviembre.',
      identification: [
        'Látex naranja zanahoria brillante al cortar las láminas o la carne; con las horas vira ligeramente a verdoso.',
        'Pie hueco en ejemplares adultos con hoyuelos (escrobículos) de color naranja más oscuro.',
        'Láminas apretadas, decurrentes y anaranjadas que se manchan de verde cardenillo al roce.'
      ],
      confusions: [
        'Lactarius torminosus (TÓXICO; crece bajo abedules, margen muy peludo y látex blanco picante).',
        'Lactarius chrysorrheus (TÓXICO; robledales, látex blanco que amarillea al instante).'
      ],
      culinary: 'A la brasa o sartén con ajo y perejil, en guisos de patatas o escabechados. Descarta ejemplares muy agusanados en el monte.'
    },
    {
      id: 'cantharellus-cibarius',
      common: 'Rebozuelo / Chantarela',
      localName: 'Ziza hori · Cabrilla',
      scientific: 'Cantharellus cibarius',
      edibility: 'excelente',
      edibilityLabel: 'Comestible excelente',
      image: './assets/img/cantharellus-cibarius.webp',
      svgStyle: { cap: '#e6a817', capDark: '#b87d0b', stipe: '#edc04c', gills: '#d99b18', shape: 'chanterelle' },
      habitats: ['Hayedo', 'Robledal'],
      months: [6, 7, 8, 9, 10, 11],
      minSizeCm: 4,
      traits: { hymenium: 'pliegues', capColors: ['amarillo', 'naranja'], ring: 'no', volva: 'no', bruising: 'no' },
      summary: 'Seta robusta de color amarillo yema de huevo con pliegues bifurcados (no láminas verdaderas) y aroma afrutado a albaricoque. Muy abundante en robledales y hayedos de Merindades.',
      merindadesNote: 'Suele adelantarse al boletus tras tormentas estivales en julio-agosto y continúa hasta noviembre en suelos ácidos de Montija y Sotoscueva.',
      identification: [
        'En vez de láminas finas posee pliegues gruesos, obtusos, bifurcados y muy decurrentes por el pie.',
        'Carne fibrosa, blanca amarillenta, raramente atacada por larvas.',
        'Aroma suave y agradable a melocotón o albaricoque.'
      ],
      confusions: [
        'Omphalotus olearius (MUY TÓXICA; crece en ramilletes sobre madera/tocones, color naranja rojizo intenso y láminas verdaderas muy finas).',
        'Hygrophoropsis aurantiaca (falso rebozuelo, sin valor, láminas naranjas muy apretadas en madera).'
      ],
      culinary: 'Salteados con mantequilla o aceite de oliva suave, en revueltos, arroces melosos o acompañando pescados.'
    },
    {
      id: 'calocybe-gambosa',
      common: 'Perretxico / Seta de San Jorge',
      localName: 'Perretxico · Ziza zuri',
      scientific: 'Calocybe gambosa',
      edibility: 'excelente',
      edibilityLabel: 'Comestible excelente',
      image: './assets/img/calocybe-gambosa.webp',
      svgStyle: { cap: '#ece5d3', capDark: '#c9be9e', stipe: '#f5f1e6', gills: '#f2ead9', shape: 'convex' },
      habitats: ['Pradera', 'Robledal'],
      months: [4, 5, 6],
      minSizeCm: 3,
      traits: { hymenium: 'laminas', capColors: ['blanco', 'ocre'], ring: 'no', volva: 'no', bruising: 'no' },
      summary: 'El tesoro primaveral más codiciado de El Cabrío, Bercedo, Cerneja y Espinosa. Crece en corros de brujas en praderas de montaña y bordes de espino albar con intenso olor a harina fresca.',
      merindadesNote: '⚠️ Cupo específico en BU-50008: máximo 2 kg/día en permiso recreativo (tamaño mínimo legal 3 cm; se recomienda respetar 4 cm).',
      identification: [
        'Sombrero carnoso blanco marfil a crema, con margen fuertemente enrollado hacia dentro en ejemplares jóvenes.',
        'Láminas extraordinariamente apretadas, estrechas y escotadas, siempre blanco-crema (nunca rosadas).',
        'Olor penetrante y limpio a harina recién molida o pepino fresco.'
      ],
      confusions: [
        'Entoloma sinuatum (MUY TÓXICA; suele salir en verano-otoño en bosques, láminas amarillentas que viran a rosa salmón).',
        'Inocybe erubescens (MORTAL; primavera, enrojece claramente al roce y sombrero cónico fibriloso).'
      ],
      culinary: 'El clásico revuelto de perretxicos poco cuajado o simplemente salteados a fuego vivo con un punto de sal y ajo tierno.'
    },
    {
      id: 'amanita-caesarea',
      common: 'Oronja / Amanita de los Césares',
      localName: 'Gorringo · Kuleto',
      scientific: 'Amanita caesarea',
      edibility: 'excelente',
      edibilityLabel: 'Comestible excelente',
      image: './assets/img/amanita-caesarea.webp',
      svgStyle: { cap: '#df4d1c', capDark: '#a62c0b', stipe: '#f0c43d', gills: '#f4cc4d', shape: 'amanita' },
      habitats: ['Robledal'],
      months: [8, 9, 10],
      minSizeCm: 4,
      traits: { hymenium: 'laminas', capColors: ['naranja', 'rojo'], ring: 'si', volva: 'si', bruising: 'no' },
      summary: 'Considerada la reina gastronómica de los bosques caducifolios cálidos. Sombrero naranja vivo liso con margen estriado, láminas, anillo y pie SIEMPRE amarillos, y volva blanca gruesa.',
      merindadesNote: 'En Merindades aparece en robledales soleados y laderas orientadas al sur tras calores estivales y tormentas. Respeta siempre los ejemplares en huevo cerrado para evitar confusiones fatales.',
      identification: [
        'Regla de oro: Láminas, pie y anillo son de color AMARILLO DORADO (nunca blancos).',
        'Sombrero naranja intenso, sin verrugas blancas (a lo sumo algún resto grande de velo), con borde finamente estriado.',
        'Volva blanca membranosa, gruesa y en forma de saco en la base del pie.'
      ],
      confusions: [
        'Amanita muscaria (TÓXICA; sombrero rojo con verrugas blancas —pueden lavarse con lluvia—, pero láminas y pie SIEMPRE BLANCOS).',
        'Amanita phalloides en estado de huevo cerrado (MORTAL; nunca recolectar huevos sin abrir).'
      ],
      culinary: 'Exquisita en crudo (carpaccio con aceite de oliva virgen extra y escamas de sal) o ligeramente marcada a la plancha.'
    },
    {
      id: 'amanita-phalloides',
      common: 'Oronja verde / Cicuta verde',
      localName: 'Hiltzaile berde · MORTAL',
      scientific: 'Amanita phalloides',
      edibility: 'mortal',
      edibilityLabel: 'MORTAL — ¡NO TOCAR PARA CONSUMO!',
      image: './assets/img/amanita-phalloides.webp',
      svgStyle: { cap: '#768247', capDark: '#4c5727', stipe: '#eef0e6', gills: '#ffffff', shape: 'amanita' },
      habitats: ['Robledal', 'Hayedo'],
      months: [8, 9, 10, 11],
      minSizeCm: 0,
      traits: { hymenium: 'laminas', capColors: ['verde', 'amarillo', 'blanco'], ring: 'si', volva: 'si', bruising: 'no' },
      summary: 'Responsable de más del 90 % de las muertes por intoxicación micológica en Europa. Muy presente en robledales y hayedos de Burgos. Un solo ejemplar es letal incluso cocinado.',
      merindadesNote: '⚠️ EXTREMA PRECAUCIÓN: Las amatoxinas resisten la cocción y los síntomas aparecen tarde (6-24 horas), cuando ya hay daño hepático grave.',
      identification: [
        'Sombrero verde oliva, verde amarillento o incluso blanquecino (var. alba), con fibrillas radiales innatas.',
        'Láminas libres, apretadas y SIEMPRE BLANCAS.',
        'Anillo membranoso blanco colgante (faldita) y VOLVA blanca en saco en la base (a veces enterrada).'
      ],
      confusions: [
        'Russula virescens y Russula cyanoxantha (las rúsulas carecen de anillo y volva, y su carne parte como tiza).',
        'Tricholoma equestre / Champiñones silvestres (Agaricus tienen láminas rosadas/marrones y sin volva).'
      ],
      culinary: 'PROHIBIDO SU CONSUMO. Ante cualquier sospecha de ingestión, acudir inmediatamente a Urgencias y llamar al Servicio de Información Toxicológica: 91 562 04 20.'
    },
    {
      id: 'boletus-aereus',
      common: 'Hongo negro / Boleto bronceado',
      localName: 'Onddo beltz',
      scientific: 'Boletus aereus',
      edibility: 'excelente',
      edibilityLabel: 'Comestible excelente',
      image: null,
      svgStyle: { cap: '#432d1f', capDark: '#24160e', stipe: '#bfa27d', gills: '#f2e8cc', shape: 'boletus' },
      habitats: ['Robledal'],
      months: [8, 9, 10],
      minSizeCm: 4,
      traits: { hymenium: 'poros', capColors: ['marron', 'negro'], ring: 'no', volva: 'no', bruising: 'no' },
      summary: 'El boleto más aromático y prieto, de sombrero pardo oscuro casi negro aterciopelado. Prefiere robledales cálidos y laderas abrigadas del sur del coto.',
      merindadesNote: 'Sale en robledales de Merindad de Montija y Sotoscueva entre finales de verano y primeros de octubre.',
      identification: [
        'Sombrero marrón oscuro a bronceado negruzco, mate y ligeramente aterciopelado en seco.',
        'Poros blancos muy cerrados de joven, amarillentos al madurar; nunca azulean.',
        'Pie robusto pardo claro con fino retículo concoloro o ligeramente más oscuro.'
      ],
      confusions: [
        'Boletus edulis (también excelente, sombrero más claro y algo viscoso en húmedo).',
        'Rubroboletus satanas (TÓXICO; poros rojos y carne azuleante).'
      ],
      culinary: 'Considerado por muchos superior al B. edulis por su carne aún más prieta y perfumada.'
    },
    {
      id: 'boletus-pinophilus',
      common: 'Boleto de pino',
      localName: 'Kaskabeltz · Pinícola',
      scientific: 'Boletus pinophilus',
      edibility: 'excelente',
      edibilityLabel: 'Comestible excelente',
      image: null,
      svgStyle: { cap: '#7a2f24', capDark: '#4d1a13', stipe: '#d8b798', gills: '#efe5c8', shape: 'boletus' },
      habitats: ['Pinar', 'Hayedo'],
      months: [5, 6, 9, 10, 11],
      minSizeCm: 4,
      traits: { hymenium: 'poros', capColors: ['rojo', 'marron'], ring: 'no', volva: 'no', bruising: 'no' },
      summary: 'Boleto muy macizo de sombrero caoba rojizo o granate. Característico de pinares silvestres (Dosante, La Naviciada) y ocasionalmente hayedos ácidos, con doble floración primavera-otoño.',
      merindadesNote: 'Puede aparecer sorprendentemente temprano en junio tras primaveras lluviosas en los pinares de montaña.',
      identification: [
        'Sombrero rojo vinoso a caoba, rugoso y con pruina blanquecina en ejemplares jóvenes.',
        'Poros blancos que pasan a verde oliva; carne blanca con línea rojiza justo bajo la cutícula.',
        'Pie muy obeso, ocre rojizo con retículo patente.'
      ],
      confusions: ['Tylopilus felleus (amargo, poros rosados).'],
      culinary: 'Excelente a la plancha, en croquetas o confitado en aceite suave.'
    },
    {
      id: 'hydnum-repandum',
      common: 'Lengua de vaca / Gamuza',
      localName: 'Tripaki argi · Lengua de gato',
      scientific: 'Hydnum repandum',
      edibility: 'comestible',
      edibilityLabel: 'Buen comestible',
      image: null,
      svgStyle: { cap: '#e3c496', capDark: '#ba9661', stipe: '#efe0c2', gills: '#e7cfa6', shape: 'spines' },
      habitats: ['Hayedo', 'Robledal', 'Pinar'],
      months: [9, 10, 11, 12],
      minSizeCm: 4,
      traits: { hymenium: 'aguijones', capColors: ['ocre', 'blanco', 'naranja'], ring: 'no', volva: 'no', bruising: 'no' },
      summary: 'Muy segura para principiantes: debajo del sombrero no tiene láminas ni poros, sino finos aguijones quebradizos de color crema. Muy abundante en los hayedos de Espinosa y Montija hasta diciembre.',
      merindadesNote: 'Aguanta el frío de finales de otoño e inicios de invierno mejor que casi cualquier otra especie comestible del coto.',
      identification: [
        'Himenio formado por cientos de pequeños aguijones cónicos frágiles que se desprenden al pasar el dedo.',
        'Sombrero carnoso, irregular y ondulado, de color crema pálido a ocre anaranjado.',
        'Carne blanca, compacta y quebradiza, ligeramente picante en ejemplares viejos.'
      ],
      confusions: ['Sin confusiones tóxicas graves en España gracias a sus aguijones característicos. Con Hydnum rufescens (también comestible, más pequeño y rojizo).'],
      culinary: 'Retira los aguijones en ejemplares maduros para evitar amargor. Escaldar brevemente y guisar en salsa o con patatas.'
    },
    {
      id: 'craterellus-cornucopioides',
      common: 'Trompeta de los muertos',
      localName: 'Saltsa-perretxiko beltz',
      scientific: 'Craterellus cornucopioides',
      edibility: 'excelente',
      edibilityLabel: 'Comestible excelente',
      image: null,
      svgStyle: { cap: '#3b3a38', capDark: '#1c1b1a', stipe: '#4b4a48', gills: '#6c6b69', shape: 'trumpet' },
      habitats: ['Hayedo', 'Robledal'],
      months: [9, 10, 11],
      minSizeCm: 4,
      traits: { hymenium: 'pliegues', capColors: ['negro', 'gris'], ring: 'no', volva: 'no', bruising: 'no' },
      summary: 'A pesar de su aspecto fúnebre en forma de embudo gris negruzco hueco, es la "trufa de los pobres": aroma intensísimo en los hayedos húmedos y umbrías musgosas de Las Merindades.',
      merindadesNote: 'Cuando encuentras una, detente y mira despacio: suelen camuflarse decenas entre la hojarasca húmeda de haya en Alto el Caballo y Sotoscueva.',
      identification: [
        'Forma de trompeta o cucurucho hueco hasta la base, con margen muy ondulado.',
        'Cara interior gris oscuro a negro; cara exterior gris ceniza casi lisa o con leves arrugas.',
        'Carne muy fina, elástica y con fragancia espectacular a ciruela seca y trufa.'
      ],
      confusions: ['Prácticamente inconfundible. Similar a Craterellus cinereus (también buen comestible, con pliegues más marcados).'],
      culinary: 'Limpia el interior abriéndola longitudinalmente. Maravillosa seca y molida como condimento aromático, en risottos o salsas.'
    },
    {
      id: 'russula-cyanoxantha',
      common: 'Carbonera / Urretxa',
      localName: 'Urretxa · Gibelurdin',
      scientific: 'Russula cyanoxantha',
      edibility: 'excelente',
      edibilityLabel: 'Comestible excelente',
      image: null,
      svgStyle: { cap: '#635c73', capDark: '#3f4742', stipe: '#f2efe8', gills: '#fbfaf5', shape: 'convex' },
      habitats: ['Hayedo', 'Robledal'],
      months: [6, 7, 8, 9, 10],
      minSizeCm: 4,
      traits: { hymenium: 'laminas', capColors: ['gris', 'verde', 'violeta'], ring: 'no', volva: 'no', bruising: 'no' },
      summary: 'Una de las mejores rúsulas y gran clásica del norte. Sombrero variable en tonos violáceos, verdosos y pizarra; sus láminas blancas son grasientas/flexibles y no se rompen al pasar el dedo.',
      merindadesNote: 'Frecuente desde verano en robledales y hayedos de Espinosa y Bercedo. Comprueba SIEMPRE la ausencia total de anillo y volva.',
      identification: [
        'Láminas blancas, lardáceas (tacto graso/flexible): al pasar el dedo no se quiebran en escamas, a diferencia de otras rúsulas.',
        'Pie blanco macizo que se parte limpiamente como una tiza (carne granulosa, sin fibras).',
        'Sin anillo ni volva. Sabor dulce suave (nunca picante).'
      ],
      confusions: [
        'Amanita phalloides (MORTAL; tiene anillo y volva en saco, y pie fibroso que no parte como tiza).',
        'Otras rúsulas picantes (no mortales pero causan trastornos gastrointestinales; sabor acre).'
      ],
      culinary: 'A la plancha con aceite, ajo y perejil o en guisos. Conserva una textura firme muy apreciada.'
    },
    {
      id: 'macrolepiota-procera',
      common: 'Parasol / Apagador / Galanperna',
      localName: 'Galanperna · Matacandelas',
      scientific: 'Macrolepiota procera',
      edibility: 'excelente',
      edibilityLabel: 'Comestible excelente (solo sombrero)',
      image: null,
      svgStyle: { cap: '#c8ab86', capDark: '#7a5938', stipe: '#b89f80', gills: '#f7f3e8', shape: 'parasol' },
      habitats: ['Pradera', 'Robledal', 'Pinar'],
      months: [8, 9, 10, 11],
      minSizeCm: 4,
      traits: { hymenium: 'laminas', capColors: ['marron', 'ocre', 'blanco'], ring: 'si', volva: 'no', bruising: 'no' },
      summary: 'Seta de gran porte (15-30 cm) en claros, praderas y lindes de bosque. Sombrero escamoso con mamelón central pardo, pie alto atigrado/zebrado y anillo doble móvil que se desliza.',
      merindadesNote: '⚠️ Regla vital: recolecta ÚNICAMENTE ejemplares grandes (>10-12 cm) con pie claramente atigrado y anillo deslizante para evitar lepiotas pequeñas mortales.',
      identification: [
        'Pie muy largo y esbelto, con bandas oscuras atigradas (piel de serpiente) y bulbo en la base (sin volva).',
        'Anillo doble, grueso y MÓVIL (puedes subirlo y bajarlo por el pie sin romperlo).',
        'Carne blanca que NO enrojece al corte; olor agradable a avellana.'
      ],
      confusions: [
        'Lepiota brunneoincarnata y otras lepiotas pequeñas (<10 cm) — MORTALES (contienen amatoxinas como A. phalloides).',
        'Chlorophyllum venenatum (TÓXICO; pie liso sin atigrado y carne que enrojece).'
      ],
      culinary: 'Se consume solo el sombrero (el pie es fibroso). Empanado tipo "san jacobo" o a la plancha.'
    },
    {
      id: 'marasmius-oreades',
      common: 'Senderuela / Carrerilla',
      localName: 'Hankaluze · Senderina',
      scientific: 'Marasmius oreades',
      edibility: 'excelente',
      edibilityLabel: 'Comestible excelente',
      image: null,
      svgStyle: { cap: '#d2a96b', capDark: '#9e753b', stipe: '#d8bc8a', gills: '#ead9b3', shape: 'convex' },
      habitats: ['Pradera'],
      months: [4, 5, 6, 9, 10, 11],
      minSizeCm: 2,
      traits: { hymenium: 'laminas', capColors: ['ocre', 'marron'], ring: 'no', volva: 'no', bruising: 'no' },
      summary: 'Pequeña seta aromática de praderas y pastizales de montaña que crece formando hileras o "corros de brujas". Pie muy elástico (puedes retorcerlo sin que se rompa) y láminas muy separadas.',
      merindadesNote: 'Muy común en las campas de El Cabrío, Bercedo, Cerneja y Espinosa tras lluvias de primavera y otoño. Tamaño mínimo legal CyL: 2 cm.',
      identification: [
        'Sombrero acampanado o extendido con mamelón central, color ocre leonado que palidece al secarse.',
        'Láminas muy ESPACIADAS, gruesas y de color crema.',
        'Pie fino y extraordinariamente tenaz/elástico (se retuerce sobre sí mismo sin partirse). Olor ligero a almendra amarga.'
      ],
      confusions: [
        'Clitocybe rivulosa / C. dealbata (MUY TÓXICAS; blancas, láminas muy apretadas y decurrentes, pie quebradizo).',
        'Galerina marginata (MORTAL; sobre madera, pie con anillo).'
      ],
      culinary: 'Se usan solo los sombreros (se cortan con tijera). Deliciosas en tortillas, guisos de carne y secas para sopas.'
    },
    {
      id: 'morchella-esculenta',
      common: 'Colmenilla / Cagarria',
      localName: 'Karraspina',
      scientific: 'Morchella esculenta',
      edibility: 'excelente',
      edibilityLabel: 'Excelente (SOLO BIEN COCINADA)',
      image: null,
      svgStyle: { cap: '#b58d58', capDark: '#694d29', stipe: '#ede4d0', gills: '#85643a', shape: 'morel' },
      habitats: ['Robledal', 'Pradera'],
      months: [3, 4, 5],
      minSizeCm: 4,
      traits: { hymenium: 'alveolos', capColors: ['ocre', 'marron'], ring: 'no', volva: 'no', bruising: 'no' },
      summary: 'Exclusiva de primavera en riberas de ríos, fresnedas y claros húmedos de Las Merindades. Sombrero esponjoso con celdillas (alvéolos) tipo panal y completamente hueca por dentro.',
      merindadesNote: '⚠️ TÓXICA EN CRUDO: Contiene hemolisinas termolábiles. Desecar previamente o cocinar a fondo (mínimo 20-30 min) y desechar el agua de rehidratación.',
      identification: [
        'Sombrero ovoide o redondeado cubierto de alvéolos irregulares ocre-amarillentos.',
        'Completamente HUECA en su interior al cortarla longitudinalmente (desde la punta hasta la base del pie).',
        'Tamaño mínimo legal CyL: 4 cm de altura total.'
      ],
      confusions: ['Gyromitra esculenta (MORTAL; sombrero cerebriforme con pliegues marrones rojizos, NO alvéolos en panal, interior macizo/laberíntico).'],
      culinary: 'Siempre bien cocinada tras secado o escaldado prolongado. Espectacular rellena o con salsa de nata y vino dulce.'
    },
    {
      id: 'amanita-muscaria',
      common: 'Matamoscas / Falsa oronja',
      localName: 'Kuleto faltsu · TÓXICA',
      scientific: 'Amanita muscaria',
      edibility: 'toxica',
      edibilityLabel: 'TÓXICA — Neurotóxica / Alucinógena',
      image: null,
      svgStyle: { cap: '#c92a22', capDark: '#8c1914', stipe: '#f5f2ea', gills: '#ffffff', shape: 'amanita-spotted' },
      habitats: ['Hayedo', 'Pinar', 'Robledal'],
      months: [8, 9, 10, 11],
      minSizeCm: 0,
      traits: { hymenium: 'laminas', capColors: ['rojo', 'naranja'], ring: 'si', volva: 'si', bruising: 'no' },
      summary: 'La seta más famosa de los cuentos y excelente indicadora ecológica: suele compartir micorriza y época con el Boletus edulis en los hayedos de Espinosa y Bercedo.',
      merindadesNote: 'Respétala siempre en el monte (prohibido destruir setas según Decreto 31/2017): además de ser tóxica, su presencia avisa de que el suelo está listo para los boletus.',
      identification: [
        'Sombrero rojo escarlata o anaranjado con verrugas blancas (pueden desaparecer tras lluvias intensas).',
        'Láminas, anillo y pie SIEMPRE BLANCOS (diferencia clave frente a Amanita caesarea, que los tiene amarillos).',
        'Base del pie bulbosa con volva disociada en anillos concéntricos verrugosos.'
      ],
      confusions: ['Amanita caesarea (cuando la lluvia lava las verrugas blancas y el sombrero destiñe a naranja; mira SIEMPRE láminas y pie).'],
      culinary: 'NO COMESTIBLE. Contiene ácido iboténico y muscimol (síndrome micoatropínico / neurotóxico).'
    },
    {
      id: 'rubroboletus-satanas',
      common: 'Boleto de Satanás',
      localName: 'Onddo satan · TÓXICA',
      scientific: 'Rubroboletus satanas',
      edibility: 'toxica',
      edibilityLabel: 'TÓXICA — Gastrointestinal severa',
      image: null,
      svgStyle: { cap: '#dcd9ce', capDark: '#b3afa2', stipe: '#c93c34', gills: '#c42921', shape: 'boletus' },
      habitats: ['Robledal', 'Hayedo'],
      months: [7, 8, 9, 10],
      minSizeCm: 0,
      traits: { hymenium: 'poros', capColors: ['blanco', 'gris'], ring: 'no', volva: 'no', bruising: 'azulea' },
      summary: 'El boleto tóxico más importante de suelos calizos en hayedos y robledales. Grande y llamativo: sombrero blanco grisáceo, poros rojo sangre y pie grueso rojizo con retículo rojo.',
      merindadesNote: 'Fácil de evitar si aplicas la regla de campo: en boletos, descarta los que tengan poros rojos y sombrero pálido blanquecino con carne que azulea.',
      identification: [
        'Sombrero muy grueso, blanco calizo o gris ceniza.',
        'Poros de color ROJO SANGRE vivo (amarillentos solo en primordios muy diminutos).',
        'Pie muy obeso amarillo en el ápice y rojo carmín en el centro con red roja. Carne que azulea ligeramente y huele mal al madurar.'
      ],
      confusions: ['Boletus edulis / B. aereus (sombrero pardo, poros blanco-amarillentos nunca rojos, carne inmutable).'],
      culinary: 'TÓXICA. Provoca vómitos y diarreas severas (muy grave en crudo).'
    },
    {
      id: 'entoloma-sinuatum',
      common: 'Seta engañosa / Pérfida',
      localName: 'Azpizuri maltzur · MUY TÓXICA',
      scientific: 'Entoloma sinuatum',
      edibility: 'toxica',
      edibilityLabel: 'MUY TÓXICA — Confusión clásica',
      image: null,
      svgStyle: { cap: '#d9d3c3', capDark: '#b2aa96', stipe: '#edeae0', gills: '#e7b5a8', shape: 'convex' },
      habitats: ['Robledal', 'Hayedo'],
      months: [8, 9, 10, 11],
      minSizeCm: 0,
      traits: { hymenium: 'laminas', capColors: ['blanco', 'gris', 'ocre'], ring: 'no', volva: 'no', bruising: 'no' },
      summary: 'Responsable de numerosas intoxicaciones graves en el norte de España por su parecido superficial con el perretxico y la pardilla (Clitocybe nebularis). Olor harinoso engañoso.',
      merindadesNote: '⚠️ Crece en robledales y hayedos calizos de verano a otoño. Fíjate siempre en el tono amarillento-rosado de sus láminas escotadas.',
      identification: [
        'Sombrero carnoso, gris marfil o crema sucio, con margen sinuoso.',
        'Láminas escotadas, primero amarillo mantequilla y luego ROSA SALMÓN por las esporas.',
        'Olor a harina fresca en ejemplares jóvenes que se vuelve desagradable al envejecer.'
      ],
      confusions: [
        'Calocybe gambosa (primaveral, praderas, láminas blanquísimas super apretadas).',
        'Clitocybe nebularis (láminas decurrentes blanco-crema, nunca rosadas).'
      ],
      culinary: 'MUY TÓXICA. Produce síndrome gastrointestinal muy grave que puede requerir hospitalización.'
    },
    {
      id: 'galerina-marginata',
      common: 'Galerina rebordeada',
      localName: 'Galerina · MORTAL',
      scientific: 'Galerina marginata',
      edibility: 'mortal',
      edibilityLabel: 'MORTAL — Contiene amatoxinas',
      image: null,
      svgStyle: { cap: '#a86528', capDark: '#6e3c12', stipe: '#8c5a32', gills: '#b57e3e', shape: 'small-ring' },
      habitats: ['Pinar', 'Hayedo'],
      months: [9, 10, 11, 12],
      minSizeCm: 0,
      traits: { hymenium: 'laminas', capColors: ['marron', 'ocre'], ring: 'si', volva: 'no', bruising: 'no' },
      summary: 'Pequeña seta lignícola de color miel-acanelado que crece sobre tocones y madera muerta de coníferas y hayas. Contiene las mismas toxinas letales (amanitinas) que Amanita phalloides.',
      merindadesNote: '⚠️ Nunca recojas setas marrones pequeñas sobre madera muerta si no tienes formación micológica avanzada.',
      identification: [
        'Crece siempre sobre madera en descomposición (tocones, ramas enterradas), aislada o en pequeños grupos.',
        'Sombrero pequeño (1-4 cm) pardo miel higrófano; láminas ocre-ferruginosas.',
        'Pie fino pardo oscuro con fibrillas blanquecinas y un pequeño anillo fugaz en la parte superior.'
      ],
      confusions: [
        'Kuehneromyces mutabilis (seta de tocón comestible, pie escamoso bajo el anillo).',
        'Marasmius oreades (solo en hierba/pradera, sin anillo, láminas muy espaciadas).'
      ],
      culinary: 'MORTAL. Contiene amatoxinas letales.'
    }
  ]
};
