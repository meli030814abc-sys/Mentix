/**
 * 🎨 MENTIX - AVATAR ENGINE: MODERN HUMAN PORTRAITS EDITION
 * Sistema de avatares ilustrados de personajes humanos modernos en círculos pastel:
 * Personalización completa de rostro, tono de piel, peinado, ropa, accesorios, gestos y badge oficial.
 */

window.AvatarEngine = {
  // Configuración predeterminada (Estilo Sofía: moño alto, hoodie amarillo, aros dorados, fondo lila)
  defaultConfig: {
    animal: 'sofia', // Clave del personaje (compatible con registros previos)
    alias: 'Eimy',
    title: 'Gamer Pro',
    skinTone: '#f6c9a5',
    hairstyle: 'bun',
    hairColor: '#2b1d16',
    bgColor: '#ddd6fe',
    themeColor: 'default',
    headwear: 'none',
    headwearColor: '#2563eb',
    eyewear: 'none',
    eyewearColor: '#2a1810',
    earrings: 'hoops',
    outfit: 'hoodie',
    outfitColor: '#facc15',
    expression: 'happy',
    stageBg: 'matrix_neon',
    emote: 'idle',
    preset: 'sofia_hoodie',
    xp: 220,
    level: 3,
    unlockedItems: ['sofia', 'mateo', 'valentina', 'headphones', 'glasses', 'hoodie', 'crown', 'wave', 'victory']
  },

  // Paleta de 5 tonos de piel naturales (como en el selector de la referencia)
  skinTones: [
    { id: '#fde2cc', name: 'Claro Cálido' },
    { id: '#f6c9a5', name: 'Durazno' },
    { id: '#df9c73', name: 'Trigueño' },
    { id: '#a86544', name: 'Canela' },
    { id: '#683c2a', name: 'Oscuro' }
  ],

  // Paleta de colores de cabello
  hairColors: [
    { id: '#2b1d16', name: 'Castaño Oscuro' },
    { id: '#1a1a24', name: 'Negro Azabache' },
    { id: '#6d3b1e', name: 'Castaño Claro' },
    { id: '#b45309', name: 'Cobrizo' },
    { id: '#eab308', name: 'Rubio Dorado' },
    { id: '#4338ca', name: 'Azul Índigo' },
    { id: '#9d174d', name: 'Vino' }
  ],

  // Fondos pastel circulares
  pastelBackgrounds: [
    { id: '#ddd6fe', name: 'Lavanda' },
    { id: '#bfdbfe', name: 'Cielo' },
    { id: '#bbf7d0', name: 'Menta' },
    { id: '#fef3c7', name: 'Crema' },
    { id: '#fed7aa', name: 'Durazno' },
    { id: '#fbcfe8', name: 'Rosa Pastel' },
    { id: '#e0f2fe', name: 'Celeste' },
    { id: '#fce7f3', name: 'Algodón' }
  ],

  // Peinados disponibles
  hairstyles: [
    { id: 'bun', label: 'Moño Alto', icon: '👩🏻' },
    { id: 'short_messy', label: 'Corto Despeinado', icon: '🧑🏻' },
    { id: 'long_wavy', label: 'Largo Ondulado', icon: '👩🏽' },
    { id: 'curly_short', label: 'Rizado Corto', icon: '🧑🏽' },
    { id: 'hijab', label: 'Hiyab', icon: '🧕🏽' },
    { id: 'curtain_wavy', label: 'Cortina Ondulado', icon: '🧑🏻' },
    { id: 'bob_clips', label: 'Bob con Clips', icon: '👩🏻' },
    { id: 'curly_beard', label: 'Rizado + Barba', icon: '🧔🏽' },
    { id: 'cap_wavy', label: 'Ondas + Gorra', icon: '🧢' },
    { id: 'middle_part', label: 'Raya al Medio', icon: '🧑🏻' },
    { id: 'afro_headband', label: 'Rizos + Diadema', icon: '👩🏾' },
    { id: 'turban', label: 'Turbante + Barba', icon: '👳🏽' }
  ],

  // Mapeo de compatibilidad para registros antiguos con nombres o emojis de animales
  legacyAnimalMap: {
    fox: 'sofia', panda: 'mateo', cat: 'valentina', dog: 'lucas',
    lion: 'arjun', rabbit: 'mei', koala: 'amina', owl: 'daniel',
    monkey: 'santiago', bear: 'diego', wolf: 'leo', tiger: 'camila',
    penguin: 'elena', unicorn: 'zara', dragon: 'noor', robot: 'samira'
  },

  emojiToAnimalMap: {
    '🦊': 'sofia', '🐼': 'mateo', '🐱': 'valentina', '🐶': 'lucas',
    '🦁': 'arjun', '🐰': 'mei', '🐨': 'amina', '🦉': 'daniel',
    '🐵': 'santiago', '🐻': 'diego', '🐺': 'leo', '🐯': 'camila',
    '🐧': 'elena', '🦄': 'zara', '🐲': 'noor', '🤖': 'samira',
    '👩🏻': 'sofia', '🧑🏻': 'mateo', '👩🏽': 'valentina', '🧑🏽': 'lucas',
    '🧕🏽': 'amina', '👩🏾': 'zara', '🧔🏽': 'arjun', '👳🏽': 'leo',
    '🎓': 'sofia', '👨‍🏫': 'arjun', '👩‍💻': 'valentina', '👤': 'guest'
  },

  // Catálogo de 16 Personajes Humanos Modernos (misma clave `animals` por compatibilidad con el resto de la app)
  animals: {
    sofia: {
      name: 'Sofía',
      icon: '👩🏻',
      desc: 'Moño alto, hoodie amarillo y energía creativa.',
      primaryColor: '#facc15',
      secondaryColor: '#ddd6fe',
      defaults: { skinTone: '#f6c9a5', hairstyle: 'bun', hairColor: '#2b1d16', outfit: 'hoodie', outfitColor: '#facc15', headwear: 'none', eyewear: 'none', earrings: 'hoops', bgColor: '#ddd6fe', expression: 'happy' }
    },
    mateo: {
      name: 'Mateo',
      icon: '🧑🏻',
      desc: 'Cabello corto castaño y hoodie azul deportivo.',
      primaryColor: '#2563eb',
      secondaryColor: '#bfdbfe',
      defaults: { skinTone: '#f6c9a5', hairstyle: 'short_messy', hairColor: '#6d3b1e', outfit: 'hoodie', outfitColor: '#2563eb', headwear: 'none', eyewear: 'none', earrings: 'none', bgColor: '#bfdbfe', expression: 'happy' }
    },
    valentina: {
      name: 'Valentina',
      icon: '👩🏽',
      desc: 'Cabello largo oscuro, gafas redondas y blazer.',
      primaryColor: '#334155',
      secondaryColor: '#fbcfe8',
      defaults: { skinTone: '#f6c9a5', hairstyle: 'long_wavy', hairColor: '#1a1a24', outfit: 'blazer', outfitColor: '#334155', headwear: 'none', eyewear: 'glasses', earrings: 'none', bgColor: '#fbcfe8', expression: 'happy' }
    },
    lucas: {
      name: 'Lucas',
      icon: '🧑🏽',
      desc: 'Rizos castaños, chaqueta y auriculares al cuello.',
      primaryColor: '#374151',
      secondaryColor: '#bbf7d0',
      defaults: { skinTone: '#df9c73', hairstyle: 'curly_short', hairColor: '#5c3317', outfit: 'jacket_tee', outfitColor: '#374151', headwear: 'headphones', headwearColor: '#1e293b', eyewear: 'none', earrings: 'none', bgColor: '#bbf7d0', expression: 'happy' }
    },
    amina: {
      name: 'Amina',
      icon: '🧕🏽',
      desc: 'Hiyab cálido beige y sonrisa amigable.',
      primaryColor: '#7c2d12',
      secondaryColor: '#fef3c7',
      defaults: { skinTone: '#f6c9a5', hairstyle: 'hijab', hairColor: '#d6c3b1', outfit: 'collared_shirt', outfitColor: '#7c2d12', headwear: 'none', eyewear: 'none', earrings: 'none', bgColor: '#fef3c7', expression: 'happy' }
    },
    santiago: {
      name: 'Santiago',
      icon: '🧑🏻',
      desc: 'Cabello ondulado negro y camisa blanca clásica.',
      primaryColor: '#f8fafc',
      secondaryColor: '#e0f2fe',
      defaults: { skinTone: '#df9c73', hairstyle: 'curtain_wavy', hairColor: '#1a1a24', outfit: 'collared_shirt', outfitColor: '#f8fafc', headwear: 'none', eyewear: 'none', earrings: 'none', bgColor: '#e0f2fe', expression: 'happy' }
    },
    mei: {
      name: 'Mei',
      icon: '👩🏻',
      desc: 'Corte bob con clips dorados, guiño y auriculares.',
      primaryColor: '#7c3aed',
      secondaryColor: '#ddd6fe',
      defaults: { skinTone: '#fde2cc', hairstyle: 'bob_clips', hairColor: '#1a1a24', outfit: 'tshirt', outfitColor: '#7c3aed', headwear: 'headphones', headwearColor: '#f8fafc', eyewear: 'none', earrings: 'hoops', bgColor: '#ddd6fe', expression: 'wink' }
    },
    arjun: {
      name: 'Arjun',
      icon: '🧔🏽',
      desc: 'Barba prolija, gafas redondas y camisa celeste.',
      primaryColor: '#93c5fd',
      secondaryColor: '#fed7aa',
      defaults: { skinTone: '#a86544', hairstyle: 'curly_beard', hairColor: '#1a1a24', outfit: 'collared_shirt', outfitColor: '#cbd5e1', headwear: 'none', eyewear: 'glasses', earrings: 'none', bgColor: '#fed7aa', expression: 'happy' }
    },
    camila: {
      name: 'Camila',
      icon: '👩🏽',
      desc: 'Rizos cobrizos, gorra hacia atrás y hoodie lila.',
      primaryColor: '#a78bfa',
      secondaryColor: '#fef3c7',
      defaults: { skinTone: '#fde2cc', hairstyle: 'cap_wavy', hairColor: '#b45309', outfit: 'hoodie', outfitColor: '#a78bfa', headwear: 'none', eyewear: 'none', earrings: 'hoops', bgColor: '#fef3c7', expression: 'happy' }
    },
    daniel: {
      name: 'Daniel',
      icon: '🧑🏻',
      desc: 'Gafas redondas y chaleco universitario sobre camisa.',
      primaryColor: '#475569',
      secondaryColor: '#e0f2fe',
      defaults: { skinTone: '#fde2cc', hairstyle: 'middle_part', hairColor: '#1a1a24', outfit: 'sweater_vest', outfitColor: '#475569', headwear: 'none', eyewear: 'glasses', earrings: 'none', bgColor: '#e0f2fe', expression: 'happy' }
    },
    zara: {
      name: 'Zara',
      icon: '👩🏾',
      desc: 'Rizos oscuros, diadema amarilla y aros dorados.',
      primaryColor: '#a855f7',
      secondaryColor: '#ddd6fe',
      defaults: { skinTone: '#683c2a', hairstyle: 'afro_headband', hairColor: '#1a1a24', outfit: 'hoodie', outfitColor: '#a855f7', headwear: 'none', eyewear: 'none', earrings: 'hoops', bgColor: '#ddd6fe', expression: 'happy' }
    },
    diego: {
      name: 'Diego',
      icon: '🧢',
      desc: 'Gorra azul marina y sudadera gris con capucha.',
      primaryColor: '#94a3b8',
      secondaryColor: '#e0f2fe',
      defaults: { skinTone: '#df9c73', hairstyle: 'short_messy', hairColor: '#5c3317', outfit: 'hoodie', outfitColor: '#94a3b8', headwear: 'cap', headwearColor: '#1d4ed8', eyewear: 'none', earrings: 'none', bgColor: '#e0f2fe', expression: 'happy' }
    },
    noor: {
      name: 'Noor',
      icon: '👩🏽',
      desc: 'Cabello largo oscuro brillante y blusa crema.',
      primaryColor: '#fef3c7',
      secondaryColor: '#fce7f3',
      defaults: { skinTone: '#a86544', hairstyle: 'long_wavy', hairColor: '#1a1a24', outfit: 'tshirt', outfitColor: '#fef3c7', headwear: 'none', eyewear: 'none', earrings: 'hoops', bgColor: '#fce7f3', expression: 'happy' }
    },
    samira: {
      name: 'Samira',
      icon: '👩🏼',
      desc: 'Cabello rubio ondulado, gafas y blazer oscuro.',
      primaryColor: '#1e293b',
      secondaryColor: '#fed7aa',
      defaults: { skinTone: '#fde2cc', hairstyle: 'long_wavy', hairColor: '#eab308', outfit: 'blazer', outfitColor: '#1e293b', headwear: 'none', eyewear: 'glasses', earrings: 'none', bgColor: '#fed7aa', expression: 'happy' }
    },
    leo: {
      name: 'Leo',
      icon: '🧑🏽',
      desc: 'Rizos alegres, hoodie morado y auriculares.',
      primaryColor: '#7c3aed',
      secondaryColor: '#ddd6fe',
      defaults: { skinTone: '#df9c73', hairstyle: 'curly_short', hairColor: '#2b1d16', outfit: 'hoodie', outfitColor: '#7c3aed', headwear: 'headphones', headwearColor: '#334155', eyewear: 'none', earrings: 'none', bgColor: '#ddd6fe', expression: 'happy' }
    },
    elena: {
      name: 'Harpreet',
      icon: '👳🏽',
      desc: 'Turbante azul marino, barba y camisa formal.',
      primaryColor: '#cbd5e1',
      secondaryColor: '#bfdbfe',
      defaults: { skinTone: '#a86544', hairstyle: 'turban', hairColor: '#1a1a24', outfit: 'collared_shirt', outfitColor: '#cbd5e1', headwear: 'none', eyewear: 'none', earrings: 'none', bgColor: '#bfdbfe', expression: 'happy' }
    },
    uni_01: { name: 'Estudiante 1', icon: '🎓', desc: 'Uniforme escolar, lazo azul y señal de paz.', primaryColor: '#1e3a8a', secondaryColor: '#fbcfe8', defaults: { skinTone: '#f6c9a5', hairstyle: 'long_wavy', hairColor: '#6d3b1e', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'none', eyewear: 'none', earrings: 'hoops', bgColor: '#fbcfe8', expression: 'happy' } },
    uni_02: { name: 'Estudiante 2', icon: '🎓', desc: 'Uniforme escolar y audífonos.', primaryColor: '#1e3a8a', secondaryColor: '#bfdbfe', defaults: { skinTone: '#f6c9a5', hairstyle: 'short_messy', hairColor: '#2b1d16', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'headphones', eyewear: 'none', earrings: 'none', bgColor: '#bfdbfe', expression: 'happy' } },
    uni_03: { name: 'Estudiante 3', icon: '🎓', desc: 'Uniforme escolar, gafas y tablet.', primaryColor: '#1e3a8a', secondaryColor: '#ddd6fe', defaults: { skinTone: '#f6c9a5', hairstyle: 'long_wavy', hairColor: '#1a1a24', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'none', eyewear: 'glasses', earrings: 'hoops', bgColor: '#ddd6fe', expression: 'happy' } },
    uni_04: { name: 'Estudiante 4', icon: '🎓', desc: 'Uniforme escolar y puño arriba.', primaryColor: '#1e3a8a', secondaryColor: '#bbf7d0', defaults: { skinTone: '#df9c73', hairstyle: 'curly_short', hairColor: '#6d3b1e', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'none', eyewear: 'none', earrings: 'none', bgColor: '#bbf7d0', expression: 'happy' } },
    uni_05: { name: 'Estudiante 5', icon: '🎓', desc: 'Uniforme escolar y cabello rizado.', primaryColor: '#1e3a8a', secondaryColor: '#ddd6fe', defaults: { skinTone: '#df9c73', hairstyle: 'long_wavy', hairColor: '#2b1d16', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'none', eyewear: 'none', earrings: 'hoops', bgColor: '#ddd6fe', expression: 'happy' } },
    uni_06: { name: 'Estudiante 6', icon: '🎓', desc: 'Uniforme escolar y pulgar arriba.', primaryColor: '#1e3a8a', secondaryColor: '#bfdbfe', defaults: { skinTone: '#f6c9a5', hairstyle: 'short_messy', hairColor: '#6d3b1e', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'none', eyewear: 'none', earrings: 'none', bgColor: '#bfdbfe', expression: 'happy' } },
    uni_07: { name: 'Estudiante 7', icon: '🎓', desc: 'Uniforme escolar y audífonos lila.', primaryColor: '#1e3a8a', secondaryColor: '#ddd6fe', defaults: { skinTone: '#f6c9a5', hairstyle: 'bob_clips', hairColor: '#1a1a24', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'headphones', eyewear: 'none', earrings: 'hoops', bgColor: '#ddd6fe', expression: 'happy' } },
    uni_08: { name: 'Estudiante 8', icon: '🎓', desc: 'Uniforme escolar y gafas.', primaryColor: '#1e3a8a', secondaryColor: '#bfdbfe', defaults: { skinTone: '#f6c9a5', hairstyle: 'short_messy', hairColor: '#1a1a24', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'none', eyewear: 'glasses', earrings: 'none', bgColor: '#bfdbfe', expression: 'happy' } },
    uni_09: { name: 'Estudiante 9', icon: '🎓', desc: 'Uniforme escolar y gorra blanca.', primaryColor: '#1e3a8a', secondaryColor: '#fef3c7', defaults: { skinTone: '#f6c9a5', hairstyle: 'cap_wavy', hairColor: '#b45309', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'cap', eyewear: 'none', earrings: 'none', bgColor: '#fef3c7', expression: 'happy' } },
    uni_10: { name: 'Estudiante 10', icon: '🎓', desc: 'Uniforme escolar y cuadernos.', primaryColor: '#1e3a8a', secondaryColor: '#bfdbfe', defaults: { skinTone: '#f6c9a5', hairstyle: 'bun', hairColor: '#2b1d16', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'none', eyewear: 'none', earrings: 'hoops', bgColor: '#bfdbfe', expression: 'happy' } },
    uni_11: { name: 'Estudiante 11', icon: '🎓', desc: 'Uniforme escolar y sonrisa brillante.', primaryColor: '#1e3a8a', secondaryColor: '#bbf7d0', defaults: { skinTone: '#a86544', hairstyle: 'curly_short', hairColor: '#1a1a24', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'none', eyewear: 'none', earrings: 'none', bgColor: '#bbf7d0', expression: 'happy' } },
    uni_12: { name: 'Estudiante 12', icon: '🎓', desc: 'Uniforme escolar y cabello castaño largo.', primaryColor: '#1e3a8a', secondaryColor: '#fbcfe8', defaults: { skinTone: '#f6c9a5', hairstyle: 'long_wavy', hairColor: '#6d3b1e', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'none', eyewear: 'none', earrings: 'hoops', bgColor: '#fbcfe8', expression: 'happy' } },
    uni_13: { name: 'Estudiante 13', icon: '🎓', desc: 'Uniforme escolar y audífonos blancos.', primaryColor: '#1e3a8a', secondaryColor: '#ddd6fe', defaults: { skinTone: '#f6c9a5', hairstyle: 'long_wavy', hairColor: '#1a1a24', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'headphones', eyewear: 'none', earrings: 'none', bgColor: '#ddd6fe', expression: 'happy' } },
    uni_14: { name: 'Estudiante 14', icon: '🎓', desc: 'Uniforme escolar y gorra.', primaryColor: '#1e3a8a', secondaryColor: '#bfdbfe', defaults: { skinTone: '#f6c9a5', hairstyle: 'cap_wavy', hairColor: '#1a1a24', outfit: 'hoodie', outfitColor: '#1e3a8a', headwear: 'cap', eyewear: 'none', earrings: 'none', bgColor: '#bfdbfe', expression: 'happy' } },
    uni_15: { name: 'Estudiante 15', icon: '🎓', desc: 'Uniforme escolar, trenzas y gafas.', primaryColor: '#1e3a8a', secondaryColor: '#fed7aa', defaults: { skinTone: '#f6c9a5', hairstyle: 'long_wavy', hairColor: '#2b1d16', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'none', eyewear: 'glasses', earrings: 'hoops', bgColor: '#fed7aa', expression: 'happy' } },
    uni_16: { name: 'Estudiante 16', icon: '🎓', desc: 'Uniforme escolar y brazos cruzados.', primaryColor: '#1e3a8a', secondaryColor: '#bfdbfe', defaults: { skinTone: '#f6c9a5', hairstyle: 'short_messy', hairColor: '#1a1a24', outfit: 'blazer', outfitColor: '#1e3a8a', headwear: 'none', eyewear: 'none', earrings: 'none', bgColor: '#bfdbfe', expression: 'happy' } }
  },

  // Presets temáticos rápidos
  presets: {
    sofia_hoodie: {
      name: 'Sofía Creativa',
      icon: '👩🏻',
      desc: 'Moño alto, hoodie amarillo y aros dorados.',
      config: { animal: 'sofia', skinTone: '#f6c9a5', hairstyle: 'bun', hairColor: '#2b1d16', outfit: 'hoodie', outfitColor: '#facc15', headwear: 'none', eyewear: 'none', earrings: 'hoops', bgColor: '#ddd6fe', expression: 'happy' }
    },
    mateo_gamer: {
      name: 'Mateo Hoodie Azul',
      icon: '🧑🏻',
      desc: 'Cabello corto y sudadera azul universitaria.',
      config: { animal: 'mateo', skinTone: '#f6c9a5', hairstyle: 'short_messy', hairColor: '#6d3b1e', outfit: 'hoodie', outfitColor: '#2563eb', headwear: 'none', eyewear: 'none', earrings: 'none', bgColor: '#bfdbfe', expression: 'happy' }
    },
    valentina_pro: {
      name: 'Valentina Pro',
      icon: '👩🏽',
      desc: 'Gafas redondas y blazer elegante.',
      config: { animal: 'valentina', skinTone: '#f6c9a5', hairstyle: 'long_wavy', hairColor: '#1a1a24', outfit: 'blazer', outfitColor: '#334155', headwear: 'none', eyewear: 'glasses', earrings: 'none', bgColor: '#fbcfe8', expression: 'happy' }
    },
    lucas_music: {
      name: 'Lucas Beats',
      icon: '🧑🏽',
      desc: 'Rizos y auriculares listos para competir.',
      config: { animal: 'lucas', skinTone: '#df9c73', hairstyle: 'curly_short', hairColor: '#5c3317', outfit: 'jacket_tee', outfitColor: '#374151', headwear: 'headphones', headwearColor: '#1e293b', eyewear: 'none', earrings: 'none', bgColor: '#bbf7d0', expression: 'happy' }
    },
    mei_wink: {
      name: 'Mei Estudio',
      icon: '👩🏻',
      desc: 'Corte bob con clips y auriculares blancos.',
      config: { animal: 'mei', skinTone: '#fde2cc', hairstyle: 'bob_clips', hairColor: '#1a1a24', outfit: 'tshirt', outfitColor: '#7c3aed', headwear: 'headphones', headwearColor: '#f8fafc', eyewear: 'none', earrings: 'hoops', bgColor: '#ddd6fe', expression: 'wink' }
    },
    zara_shine: {
      name: 'Zara Energía',
      icon: '👩🏾',
      desc: 'Rizos con diadema amarilla y hoodie violeta.',
      config: { animal: 'zara', skinTone: '#683c2a', hairstyle: 'afro_headband', hairColor: '#1a1a24', outfit: 'hoodie', outfitColor: '#a855f7', headwear: 'none', eyewear: 'none', earrings: 'hoops', bgColor: '#ddd6fe', expression: 'happy' }
    }
  },

  stageBackgrounds: {
    matrix_neon: {
      name: 'Lavanda Suave',
      icon: '💜',
      css: 'radial-gradient(circle at 50% 30%, rgba(139, 92, 246, 0.25) 0%, rgba(15, 23, 42, 0.94) 75%), linear-gradient(180deg, #1e1b4b 0%, #0f172a 100%)'
    },
    cyber_arcade: {
      name: 'Rosa Pop',
      icon: '🌸',
      css: 'radial-gradient(circle at 50% 30%, rgba(236, 72, 153, 0.24) 0%, rgba(24, 10, 32, 0.94) 75%), linear-gradient(180deg, #3b0764 0%, #0f172a 100%)'
    },
    space_station: {
      name: 'Cielo Azul',
      icon: '🩵',
      css: 'radial-gradient(circle at 50% 20%, rgba(56, 189, 248, 0.28) 0%, rgba(15, 23, 42, 0.94) 75%), linear-gradient(180deg, #0c4a6e 0%, #0f172a 100%)'
    },
    gamer_arena: {
      name: 'Sol Dorado',
      icon: '☀️',
      css: 'radial-gradient(circle at 50% 25%, rgba(250, 204, 21, 0.25) 0%, rgba(28, 25, 23, 0.94) 80%), linear-gradient(180deg, #422006 0%, #0f172a 100%)'
    },
    chill_lab: {
      name: 'Menta Fresca',
      icon: '🌿',
      css: 'radial-gradient(circle at 50% 30%, rgba(16, 185, 129, 0.25) 0%, rgba(15, 23, 42, 0.94) 80%), linear-gradient(180deg, #064e3b 0%, #0f172a 100%)'
    }
  },

  emotes: {
    idle: { name: 'Natural', icon: '😊', desc: 'Sonrisa amigable de perfil' },
    wave: { name: 'Saludar', icon: '👋', desc: 'Saludo cordial al grupo' },
    celebrate: { name: 'Celebrar', icon: '🎉', desc: 'Celebración alegre' },
    dance: { name: 'Ritmo', icon: '💃', desc: 'Animación dinámica' },
    laugh: { name: 'Reír', icon: '😄', desc: 'Sonrisa radiante' },
    victory: { name: 'Victoria', icon: '✌️', desc: 'Pose de triunfo' },
    focus: { name: 'Concentración', icon: '🤓', desc: 'Modo estudio enfocado' },
    clap: { name: 'Aplaudir', icon: '👏', desc: 'Aplausos de ánimo' }
  },

  titles: [
    { name: 'Novato Curioso', xpReq: 0, icon: '🌱' },
    { name: 'Gamer Pro', xpReq: 50, icon: '🎮' },
    { name: 'Cerebro Neón', xpReq: 120, icon: '⚡' },
    { name: 'Velocidad Rayo', xpReq: 200, icon: '⚡' },
    { name: 'Maestro del Saber', xpReq: 300, icon: '🎓' },
    { name: 'Hacker del Saber', xpReq: 420, icon: '💻' },
    { name: 'Leyenda de la Sala', xpReq: 550, icon: '👑' }
  ],

  themeColorMap: {
    default: null,
    neon_cyan: { primary: '#a5f3fc', secondary: '#ffffff' },
    pink_punk: { primary: '#fbcfe8', secondary: '#ffffff' },
    cyber_purple: { primary: '#ddd6fe', secondary: '#ffffff' },
    golden: { primary: '#fef3c7', secondary: '#fde68a' },
    midnight: { primary: '#cbd5e1', secondary: '#e2e8f0' },
    arctic_white: { primary: '#e0f2fe', secondary: '#f8fafc' },
    emerald: { primary: '#bbf7d0', secondary: '#d1fae5' }
  },

  normalizeCharacterKey(key) {
    if (!key) return 'sofia';
    const clean = String(key).trim().toLowerCase();
    if (clean === 'guest' || clean === 'unknown' || clean === 'invitado' || key === '👤') return 'guest';
    if (this.animals[clean]) return clean;
    if (this.legacyAnimalMap[clean]) return this.legacyAnimalMap[clean];
    if (this.emojiToAnimalMap[key]) return this.emojiToAnimalMap[key];
    return 'sofia';
  },

  normalizeConfig(rawCfg) {
    const base = { ...this.defaultConfig, ...(rawCfg || {}) };
    const charKey = this.normalizeCharacterKey(base.animal);
    const charDef = this.animals[charKey] || this.animals.sofia;
    const isLegacyOldAnimal = rawCfg && rawCfg.animal && !!this.legacyAnimalMap[String(rawCfg.animal).toLowerCase()];

    // Si venía de una configuración antigua de animal, migrar sus rasgos a los del personaje humano equivalente
    if (isLegacyOldAnimal || !rawCfg?.hairstyle) {
      return {
        ...base,
        ...charDef.defaults,
        animal: charKey,
        alias: base.alias,
        title: base.title,
        xp: base.xp,
        level: base.level,
        emote: base.emote || 'idle',
        stageBg: base.stageBg || 'matrix_neon'
      };
    }

    return {
      ...charDef.defaults,
      ...base,
      animal: charKey
    };
  },

  getSavedAvatar() {
    try {
      if (window.realtimeEngine && window.realtimeEngine.localPlayer && window.realtimeEngine.localPlayer.avatarConfig) {
        return this.normalizeConfig({
          ...window.realtimeEngine.localPlayer.avatarConfig,
          alias: window.realtimeEngine.localPlayer.nickname || window.realtimeEngine.localPlayer.avatarConfig.alias || 'Eimy'
        });
      }
      const tabSaved = sessionStorage.getItem('mentix_player_avatar_tab');
      if (tabSaved) return this.normalizeConfig(JSON.parse(tabSaved));
      const saved = localStorage.getItem('mentix_player_avatar');
      if (saved) return this.normalizeConfig(JSON.parse(saved));
    } catch (e) {}
    return { ...this.defaultConfig };
  },

  saveAvatar(config) {
    try {
      const currentBase = this.getSavedAvatar();
      const merged = this.normalizeConfig({ ...currentBase, ...config });
      if (window.realtimeEngine && window.realtimeEngine.localPlayer) {
        if (config && typeof config.alias === 'string' && config.alias.trim()) {
          window.realtimeEngine.localPlayer.nickname = config.alias.trim();
          merged.alias = config.alias.trim();
        } else if (window.realtimeEngine.localPlayer.nickname) {
          merged.alias = window.realtimeEngine.localPlayer.nickname;
        }
        window.realtimeEngine.localPlayer.avatarConfig = { ...merged };
        window.realtimeEngine.localPlayer.avatar = this.getAvatarEmoji(merged.animal);
      }
      try { sessionStorage.setItem('mentix_player_avatar_tab', JSON.stringify(merged)); } catch (e) {}
      try { localStorage.setItem('mentix_player_avatar', JSON.stringify(merged)); } catch (e) {}
      return merged;
    } catch (e) {
      console.warn('Error guardando avatar:', e);
      return config;
    }
  },

  getAvatarEmoji(charKey) {
    const k = this.normalizeCharacterKey(charKey);
    return this.animals[k]?.icon || '👩🏻';
  },

  getAvatarImgUrl(userOrAvatar) {
    let charKey = 'sofia';
    if (userOrAvatar && typeof userOrAvatar === 'object') {
      const cfg = userOrAvatar.avatarConfig || userOrAvatar.avatar_config || userOrAvatar;
      if (cfg && cfg.animal) charKey = this.normalizeCharacterKey(cfg.animal);
      else if (userOrAvatar.avatar) charKey = this.normalizeCharacterKey(userOrAvatar.avatar);
    } else if (typeof userOrAvatar === 'string') {
      const clean = userOrAvatar.trim();
      if (clean.includes('assets/avatars/')) return clean;
      charKey = this.normalizeCharacterKey(clean);
    }
    return `assets/avatars/${charKey}.png?v=1`;
  },

  awardXP(amount, reason = '') {
    const cur = this.getSavedAvatar();
    const prevXP = cur.xp || 0;
    const newXP = prevXP + amount;
    const newLevel = Math.floor(newXP / 100) + 1;
    const leveledUp = newLevel > (cur.level || 1);

    let newTitle = cur.title || 'Novato Curioso';
    for (const t of this.titles) {
      if (newXP >= t.xpReq) newTitle = t.name;
    }

    const updated = this.saveAvatar({ xp: newXP, level: newLevel, title: newTitle });

    if (window.soundEngine && amount > 0) {
      if (leveledUp) window.soundEngine.playFanfare();
      else window.soundEngine.playTick();
    }

    window.dispatchEvent(new CustomEvent('mentix_avatar_xp_updated', {
      detail: { xp: newXP, level: newLevel, title: newTitle, added: amount, reason, leveledUp }
    }));

    return updated;
  },

  renderBadgeHTML(playerOrConfig, options = {}) {
    const cfg = this.normalizeConfig(playerOrConfig?.avatarConfig || playerOrConfig || this.defaultConfig);
    const name = playerOrConfig?.nickname || cfg.alias || 'Eimy';
    const level = playerOrConfig?.level || cfg.level || 3;
    const isReady = playerOrConfig?.isReady;
    const size = options.size || 28;

    return `
      <div class="kahoot-player-badge-pill ${isReady ? 'is-ready' : ''}" style="cursor: pointer;">
        <div class="kahoot-pill-avatar-wrap">
          ${this.renderIconSVG(cfg, size)}
        </div>
        <span class="kahoot-pill-name">${name}</span>
        <span class="kahoot-pill-level-tag">NIV. ${level}</span>
        ${isReady !== undefined ? `
          <span style="font-size: 0.72rem; margin-left: 0.15rem;">${isReady ? '🟢' : '✏️'}</span>
        ` : ''}
      </div>
    `;
  },

  // =========================================================================
  // 🎨 MOTOR DE RETRATOS HUMANOS ILUSTRADOS (ESTILO MODERNO EN CÍRCULO PASTEL)
  // =========================================================================
  darkenHex(hex, factor = 0.78) {
    try {
      const clean = String(hex || '#f6c9a5').replace('#', '');
      if (clean.length !== 6) return '#c98e6b';
      const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
      const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
      const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    } catch (e) {
      return '#c98e6b';
    }
  },

  lightenHex(hex, amount = 34) {
    try {
      const clean = String(hex || '#2b1d16').replace('#', '');
      if (clean.length !== 6) return '#4a3529';
      const r = Math.min(255, parseInt(clean.slice(0, 2), 16) + amount);
      const g = Math.min(255, parseInt(clean.slice(2, 4), 16) + amount);
      const b = Math.min(255, parseInt(clean.slice(4, 6), 16) + amount);
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    } catch (e) {
      return '#4a3529';
    }
  },

  renderBackHairSVG(hairstyle, hairColor, hairHi) {
    const S = '#2a1810';
    switch (hairstyle) {
      case 'bun':
        return `
          <!-- Moño alto y melena ondulada trasera -->
          <circle cx="120" cy="40" r="24" fill="${hairColor}" stroke="${S}" stroke-width="2.4"/>
          <path d="M 103 37 Q 120 26 137 37" fill="none" stroke="${hairHi}" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M 97 53 Q 120 59 143 53" fill="none" stroke="#c084fc" stroke-width="4" stroke-linecap="round"/>
          <path d="M 70 84 C 48 118, 42 162, 56 196 C 68 214, 92 214, 96 192 L 144 192 C 148 214, 172 214, 184 196 C 198 162, 192 118, 170 84 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.4"/>
        `;
      case 'long_wavy':
      case 'cap_wavy':
        return `
          <path d="M 70 80 C 48 114, 44 168, 56 208 L 184 208 C 196 168, 192 114, 170 80 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.4"/>
          <path d="M 55 152 Q 66 166 56 184 M 185 152 Q 174 166 184 184" fill="none" stroke="${hairHi}" stroke-width="2.5" stroke-linecap="round"/>
        `;
      case 'bob_clips':
        return `
          <path d="M 68 84 C 54 118, 56 154, 72 166 L 168 166 C 184 154, 186 118, 172 84 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.4"/>
        `;
      case 'afro_headband':
        return `
          <g fill="${hairColor}" stroke="${S}" stroke-width="2.4">
            <circle cx="72" cy="96" r="22"/><circle cx="168" cy="96" r="22"/>
            <circle cx="66" cy="126" r="21"/><circle cx="174" cy="126" r="21"/>
            <circle cx="72" cy="154" r="19"/><circle cx="168" cy="154" r="19"/>
            <circle cx="88" cy="64" r="24"/><circle cx="152" cy="64" r="24"/>
            <circle cx="120" cy="54" r="26"/>
          </g>
        `;
      case 'hijab':
        return `
          <path d="M 64 96 C 62 46, 178 46, 176 96 L 186 196 Q 120 214 54 196 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.5"/>
        `;
      case 'curly_short':
      case 'curly_beard':
        return `
          <g fill="${hairColor}" stroke="${S}" stroke-width="2.2">
            <circle cx="76" cy="86" r="14"/><circle cx="164" cy="86" r="14"/>
            <circle cx="88" cy="64" r="17"/><circle cx="152" cy="64" r="17"/>
            <circle cx="120" cy="54" r="20"/>
          </g>
        `;
      default:
        return `
          <path d="M 73 88 C 70 50, 170 50, 167 88 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.2"/>
        `;
    }
  },

  renderFrontHairSVG(hairstyle, hairColor, hairHi) {
    const S = '#2a1810';
    switch (hairstyle) {
      case 'bun':
        return `
          <path d="M 74 102 C 74 60, 166 60, 166 102 C 154 78, 134 74, 120 82 C 106 74, 86 78, 74 102 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M 88 76 Q 106 67 118 75" fill="none" stroke="${hairHi}" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M 75 98 Q 68 118 74 134" fill="none" stroke="${hairColor}" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M 165 98 Q 172 118 166 134" fill="none" stroke="${hairColor}" stroke-width="4.5" stroke-linecap="round"/>
        `;
      case 'short_messy':
        return `
          <path d="M 74 102 C 72 60, 114 48, 128 54 C 148 48, 170 66, 166 102 C 158 84, 148 76, 138 82 L 132 72 L 118 86 L 112 74 C 98 80, 84 88, 74 102 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.3" stroke-linejoin="round"/>
          <path d="M 92 64 Q 112 56 130 62" fill="none" stroke="${hairHi}" stroke-width="2.4" stroke-linecap="round"/>
        `;
      case 'long_wavy':
        return `
          <path d="M 74 104 C 74 58, 166 58, 166 104 C 152 74, 130 70, 118 80 C 102 72, 86 80, 74 104 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.3" stroke-linejoin="round"/>
          <path d="M 92 68 Q 114 60 132 68" fill="none" stroke="${hairHi}" stroke-width="2.5" stroke-linecap="round"/>
        `;
      case 'curly_short':
      case 'curly_beard':
        return `
          <g fill="${hairColor}" stroke="${S}" stroke-width="2.2">
            <circle cx="84" cy="78" r="12"/><circle cx="102" cy="68" r="14"/>
            <circle cx="122" cy="66" r="14"/><circle cx="142" cy="70" r="13"/>
            <circle cx="158" cy="80" r="11"/>
          </g>
        `;
      case 'hijab':
        return `
          <path d="M 74 104 C 74 56, 166 56, 166 104 C 166 84, 148 68, 120 68 C 92 68, 74 84, 74 104 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.4"/>
          <path d="M 72 104 Q 68 156 120 176 Q 172 156 168 104 Q 168 164 120 184 Q 72 164 72 104 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.3"/>
        `;
      case 'curtain_wavy':
        return `
          <path d="M 72 106 C 68 58, 172 58, 168 106 C 158 80, 138 72, 120 84 C 102 72, 82 80, 72 106 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.3"/>
          <path d="M 88 70 Q 106 62 118 72" fill="none" stroke="${hairHi}" stroke-width="2.4" stroke-linecap="round"/>
        `;
      case 'bob_clips':
        return `
          <path d="M 72 106 C 72 56, 168 56, 168 106 C 156 80, 134 74, 120 84 C 106 74, 84 80, 72 106 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.3"/>
          <!-- Clips amarillos característicos -->
          <rect x="82" y="80" width="12" height="3.6" rx="1.8" transform="rotate(-18 88 82)" fill="#facc15" stroke="${S}" stroke-width="1.4"/>
          <rect x="86" y="86" width="12" height="3.6" rx="1.8" transform="rotate(-18 92 88)" fill="#facc15" stroke="${S}" stroke-width="1.4"/>
        `;
      case 'cap_wavy':
        return `
          <path d="M 74 102 C 74 60, 166 60, 166 102 C 150 76, 134 74, 120 82 C 106 74, 90 76, 74 102 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.2"/>
          <!-- Gorra beige hacia atrás -->
          <path d="M 75 84 C 78 46, 162 46, 165 84 Q 120 74 75 84 Z" fill="#fef3c7" stroke="${S}" stroke-width="2.3"/>
          <path d="M 148 76 Q 178 72 184 86 Q 166 88 148 82 Z" fill="#fde68a" stroke="${S}" stroke-width="2.2"/>
        `;
      case 'middle_part':
        return `
          <path d="M 74 104 C 72 58, 168 58, 166 104 C 156 84, 136 74, 120 88 C 104 74, 84 84, 74 104 Z" fill="${hairColor}" stroke="${S}" stroke-width="2.3"/>
          <path d="M 94 70 Q 112 64 118 76" fill="none" stroke="${hairHi}" stroke-width="2.2" stroke-linecap="round"/>
        `;
      case 'afro_headband':
        return `
          <path d="M 74 98 C 84 72, 156 72, 166 98" fill="none" stroke="#facc15" stroke-width="9" stroke-linecap="round"/>
          <path d="M 74 98 C 84 72, 156 72, 166 98" fill="none" stroke="${S}" stroke-width="2" stroke-linecap="round"/>
        `;
      case 'turban':
        return `
          <path d="M 68 96 C 64 40, 176 40, 172 96 Q 120 82 68 96 Z" fill="#1e3a8a" stroke="${S}" stroke-width="2.5"/>
          <path d="M 72 82 Q 120 62 168 82" fill="none" stroke="#3b82f6" stroke-width="2.2"/>
          <path d="M 76 68 Q 120 48 164 68" fill="none" stroke="#3b82f6" stroke-width="2.2"/>
          <path d="M 120 52 L 106 88 M 120 52 L 134 88" fill="none" stroke="#172554" stroke-width="2.2"/>
        `;
      default:
        return '';
    }
  },

  renderOutfitSVG(outfit, outfitColor) {
    const S = '#2a1810';
    const col = outfitColor || '#facc15';
    const darkCol = this.darkenHex(col, 0.78);
    switch (outfit) {
      case 'hoodie':
        return `
          <path d="M 42 242 C 48 190, 76 172, 102 168 L 138 168 C 164 172, 192 190, 198 242 Z" fill="${col}" stroke="${S}" stroke-width="2.6"/>
          <!-- Capucha y cordones -->
          <path d="M 88 170 Q 120 198 152 170 Q 142 184 120 188 Q 98 184 88 170 Z" fill="${darkCol}" stroke="${S}" stroke-width="2.2"/>
          <line x1="108" y1="186" x2="106" y2="218" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>
          <line x1="132" y1="186" x2="134" y2="218" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>
          <!-- Tirantes de mochila -->
          <path d="M 76 178 L 66 242" stroke="#312e81" stroke-width="10" stroke-linecap="round"/>
          <path d="M 164 178 L 174 242" stroke="#312e81" stroke-width="10" stroke-linecap="round"/>
        `;
      case 'blazer':
        return `
          <path d="M 44 242 C 50 192, 76 174, 102 170 L 138 170 C 164 174, 190 192, 196 242 Z" fill="${col}" stroke="${S}" stroke-width="2.6"/>
          <polygon points="102,170 120,224 138,170" fill="#f8fafc" stroke="${S}" stroke-width="2"/>
          <polygon points="100,170 90,204 114,224" fill="${darkCol}" stroke="${S}" stroke-width="2"/>
          <polygon points="140,170 150,204 126,224" fill="${darkCol}" stroke="${S}" stroke-width="2"/>
        `;
      case 'jacket_tee':
        return `
          <path d="M 44 242 C 50 192, 76 174, 102 170 L 138 170 C 164 174, 190 192, 196 242 Z" fill="${col}" stroke="${S}" stroke-width="2.6"/>
          <rect x="102" y="172" width="36" height="70" fill="#475569" stroke="${S}" stroke-width="2"/>
          <path d="M 102 170 L 94 242 M 138 170 L 146 242" stroke="${darkCol}" stroke-width="5"/>
        `;
      case 'collared_shirt':
        return `
          <path d="M 44 242 C 50 192, 76 174, 102 170 L 138 170 C 164 174, 190 192, 196 242 Z" fill="${col}" stroke="${S}" stroke-width="2.6"/>
          <polygon points="102,168 120,192 94,196" fill="#ffffff" stroke="${S}" stroke-width="2"/>
          <polygon points="138,168 120,192 146,196" fill="#ffffff" stroke="${S}" stroke-width="2"/>
          <line x1="120" y1="192" x2="120" y2="242" stroke="${darkCol}" stroke-width="2"/>
        `;
      case 'sweater_vest':
        return `
          <path d="M 44 242 C 50 192, 76 174, 102 170 L 138 170 C 164 174, 190 192, 196 242 Z" fill="${col}" stroke="${S}" stroke-width="2.6"/>
          <polygon points="100,170 120,214 140,170" fill="#ffffff" stroke="${S}" stroke-width="2.2"/>
          <polygon points="103,168 120,186 98,188" fill="#ffffff" stroke="${S}" stroke-width="1.8"/>
          <polygon points="137,168 120,186 142,188" fill="#ffffff" stroke="${S}" stroke-width="1.8"/>
        `;
      default: // tshirt
        return `
          <path d="M 44 242 C 50 192, 76 174, 102 170 L 138 170 C 164 174, 190 192, 196 242 Z" fill="${col}" stroke="${S}" stroke-width="2.6"/>
          <path d="M 98 172 Q 120 194 142 172" fill="none" stroke="${darkCol}" stroke-width="3.2" stroke-linecap="round"/>
        `;
    }
  },

  renderEyewearHumanSVG(eyewear) {
    const S = '#2a1810';
    switch (eyewear) {
      case 'glasses':
      case 'nerd_glasses':
        return `
          <g stroke="${S}" stroke-width="2.6" fill="rgba(255,255,255,0.16)">
            <circle cx="99" cy="111" r="14.5"/>
            <circle cx="141" cy="111" r="14.5"/>
            <path d="M 113.5 110 Q 120 107 126.5 110" fill="none"/>
            <line x1="76" y1="108" x2="84.5" y2="110"/>
            <line x1="155.5" y1="110" x2="164" y2="108"/>
          </g>
        `;
      case 'sunglasses':
      case 'retro_shades':
        return `
          <g stroke="${S}" stroke-width="2.6">
            <rect x="82" y="100" width="33" height="20" rx="7" fill="#1e293b"/>
            <rect x="125" y="100" width="33" height="20" rx="7" fill="#1e293b"/>
            <line x1="115" y1="108" x2="125" y2="108"/>
            <line x1="88" y1="105" x2="96" y2="114" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-linecap="round"/>
            <line x1="131" y1="105" x2="139" y2="114" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-linecap="round"/>
          </g>
        `;
      case 'cyber_visor':
        return `
          <rect x="81" y="101" width="78" height="19" rx="9" fill="rgba(0,245,212,0.55)" stroke="#0f172a" stroke-width="2.4"/>
          <line x1="90" y1="106" x2="148" y2="106" stroke="#ffffff" stroke-width="2" opacity="0.7" stroke-linecap="round"/>
        `;
      default:
        return '';
    }
  },

  renderHeadwearHumanSVG(headwear, headwearColor) {
    const S = '#2a1810';
    const col = headwearColor || '#2563eb';
    switch (headwear) {
      case 'headphones':
        return `
          <!-- Auriculares modernos alrededor del cuello -->
          <path d="M 86 168 Q 120 198 154 168" fill="none" stroke="${col}" stroke-width="6.5" stroke-linecap="round"/>
          <rect x="76" y="156" width="14" height="24" rx="6" fill="${col}" stroke="${S}" stroke-width="2.2"/>
          <rect x="150" y="156" width="14" height="24" rx="6" fill="${col}" stroke="${S}" stroke-width="2.2"/>
        `;
      case 'cap':
      case 'gamer_cap':
      case 'red_cap': {
        const capCol = headwear === 'red_cap' ? '#dc2626' : (headwear === 'gamer_cap' ? '#facc15' : col);
        return `
          <path d="M 72 86 C 76 44, 164 44, 168 86 Q 120 74 72 86 Z" fill="${capCol}" stroke="${S}" stroke-width="2.4"/>
          <path d="M 62 84 Q 112 72 156 84 Q 112 92 62 84 Z" fill="${this.darkenHex(capCol, 0.8)}" stroke="${S}" stroke-width="2.3"/>
        `;
      }
      case 'crown':
        return `
          <polygon points="88,68 94,38 110,56 120,34 130,56 146,38 152,68" fill="#facc15" stroke="${S}" stroke-width="2.4" stroke-linejoin="round"/>
        `;
      case 'grad_hat':
        return `
          <polygon points="120,32 66,54 120,72 174,54" fill="#1e293b" stroke="${S}" stroke-width="2.4" stroke-linejoin="round"/>
          <line x1="166" y1="56" x2="166" y2="82" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>
        `;
      case 'beanie':
        return `
          <path d="M 72 88 C 76 44, 164 44, 168 88 Z" fill="${col}" stroke="${S}" stroke-width="2.4"/>
          <rect x="69" y="76" width="102" height="16" rx="7" fill="${this.darkenHex(col, 0.85)}" stroke="${S}" stroke-width="2.2"/>
        `;
      default:
        return '';
    }
  },

  renderGuestSilhouetteSVG(size = 48, isHero = false) {
    const shadow = isHero ? 'filter:drop-shadow(0 12px 24px rgba(15,23,42,0.28));' : '';
    return `
      <svg viewBox="0 0 120 120" width="${size}" height="${size}" style="display:inline-block;width:${size}px;height:${size}px;vertical-align:middle;border-radius:50%;${shadow}" aria-label="Persona desconocida (Invitado)">
        <defs>
          <linearGradient id="guestBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#334155"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="58" fill="url(#guestBgGrad)" stroke="#64748b" stroke-width="3"/>
        <circle cx="60" cy="44" r="19" fill="#94a3b8"/>
        <path d="M24 102 C26 76, 42 68, 60 68 C78 68, 94 76, 96 102 Z" fill="#94a3b8"/>
        <circle cx="91" cy="30" r="14" fill="#4f46e5" stroke="#ffffff" stroke-width="2.5"/>
        <text x="91" y="35" text-anchor="middle" fill="#ffffff" font-family="Outfit, Inter, sans-serif" font-size="16" font-weight="900">?</text>
      </svg>
    `;
  },

  hairstyleToCharMap: {
    bun: 'sofia',
    short_messy: 'mateo',
    long_wavy: 'valentina',
    curly_short: 'lucas',
    hijab: 'amina',
    curtain_wavy: 'santiago',
    bob_clips: 'mei',
    curly_beard: 'arjun',
    cap_wavy: 'camila',
    middle_part: 'daniel',
    afro_headband: 'zara',
    turban: 'elena'
  },

  skinToneFilterMap: {
    '#fde2cc': 'brightness(1.10) saturate(0.92) contrast(0.98)',
    '#f6c9a5': 'none',
    '#df9c73': 'brightness(0.94) saturate(1.10) sepia(0.10)',
    '#a86544': 'brightness(0.84) saturate(1.16) sepia(0.18)',
    '#683c2a': 'brightness(0.72) saturate(1.14) sepia(0.24) contrast(1.06)'
  },

  _transparentCache: {},
  _transparentPending: {},

  eyewearAnchors: {
    sofia:     { cx: 63, cy: 48, scale: 0.94, rot: -2 },
    mateo:     { cx: 59, cy: 46, scale: 0.92, rot: 2 },
    valentina: { cx: 61, cy: 49, scale: 0.92, rot: -1 },
    lucas:     { cx: 60, cy: 50, scale: 0.92, rot: 0 },
    amina:     { cx: 63, cy: 48, scale: 0.90, rot: -2 },
    santiago:  { cx: 62, cy: 46, scale: 0.92, rot: 2 },
    mei:       { cx: 58, cy: 52, scale: 0.92, rot: 2 },
    arjun:     { cx: 59, cy: 49, scale: 0.94, rot: 0 },
    camila:    { cx: 62, cy: 50, scale: 0.92, rot: -2 },
    daniel:    { cx: 60, cy: 48, scale: 0.92, rot: 0 },
    zara:      { cx: 62, cy: 52, scale: 0.90, rot: -2 },
    diego:     { cx: 58, cy: 52, scale: 0.92, rot: 2 },
    noor:      { cx: 62, cy: 47, scale: 0.92, rot: -2 },
    leo:       { cx: 60, cy: 48, scale: 0.92, rot: 0 },
    samira:    { cx: 61, cy: 52, scale: 0.92, rot: -1 },
    elena:     { cx: 62, cy: 47, scale: 0.94, rot: -1 }
  },

  hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (clean.length === 3) {
      return [parseInt(clean[0] + clean[0], 16), parseInt(clean[1] + clean[1], 16), parseInt(clean[2] + clean[2], 16)];
    }
    if (clean.length === 6) {
      return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
    }
    return [99, 102, 241];
  },

  applyCustomCanvasToImg(imgEl, charKey, outfitColor, inExam) {
    if (!imgEl || !charKey || charKey === 'guest') return;
    const targetColor = outfitColor || '';
    const cacheKey = `${charKey}|${inExam ? 'exam' : 'norm'}|${targetColor.toLowerCase()}`;
    if (this._transparentCache[cacheKey]) {
      if (imgEl.src !== this._transparentCache[cacheKey]) {
        imgEl.src = this._transparentCache[cacheKey];
      }
      return;
    }
    if (!this._transparentPending[cacheKey]) {
      this._transparentPending[cacheKey] = new Promise((resolve) => {
        const loader = new Image();
        loader.crossOrigin = 'anonymous';
        loader.onload = () => {
          try {
            const w = loader.naturalWidth || 256;
            const h = loader.naturalHeight || 256;
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(loader, 0, 0, w, h);
            const imgData = ctx.getImageData(0, 0, w, h);
            const d = imgData.data;

            // Sample pastel circle background colors
            const samplePts = [
              [Math.floor(w * 0.14), Math.floor(h * 0.48)],
              [Math.floor(w * 0.86), Math.floor(h * 0.48)],
              [Math.floor(w * 0.50), Math.floor(h * 0.08)],
              [Math.floor(w * 0.22), Math.floor(h * 0.22)],
              [Math.floor(w * 0.78), Math.floor(h * 0.22)]
            ];
            const refs = [];
            samplePts.forEach(([sx, sy]) => {
              const i = (sy * w + sx) * 4;
              if (d[i + 3] > 200 && d[i] > 165 && d[i + 1] > 155 && d[i + 2] > 155) {
                refs.push([d[i], d[i + 1], d[i + 2]]);
              }
            });

            // 1. Si estamos en examen, quitar el círculo pastel de fondo
            if (inExam && refs.length > 0) {
              const visited = new Uint8Array(w * h);
              const queue = new Int32Array(w * h);
              let head = 0, tail = 0;
              const matchesBg = (idx4) => {
                if (d[idx4 + 3] < 25) return true;
                const r = d[idx4], g = d[idx4 + 1], b = d[idx4 + 2];
                if (r < 140 && g < 140 && b < 140) return false;
                for (let k = 0; k < refs.length; k++) {
                  const dr = r - refs[k][0], dg = g - refs[k][1], db = b - refs[k][2];
                  if (dr * dr + dg * dg + db * db <= 1850) return true;
                }
                return false;
              };
              for (let x = 0; x < w; x++) {
                [0, h - 1].forEach(y => {
                  const p = y * w + x;
                  if (!visited[p] && matchesBg(p * 4)) { visited[p] = 1; queue[tail++] = p; }
                });
              }
              for (let y = 0; y < h; y++) {
                [0, w - 1].forEach(x => {
                  const p = y * w + x;
                  if (!visited[p] && matchesBg(p * 4)) { visited[p] = 1; queue[tail++] = p; }
                });
              }
              samplePts.forEach(([sx, sy]) => {
                const p = sy * w + sx;
                if (!visited[p] && matchesBg(p * 4)) { visited[p] = 1; queue[tail++] = p; }
              });
              while (head < tail) {
                const p = queue[head++];
                d[p * 4 + 3] = 0;
                const x = p % w, y = (p - x) / w;
                if (x > 0) { const np = p - 1; if (!visited[np] && matchesBg(np * 4)) { visited[np] = 1; queue[tail++] = np; } }
                if (x < w - 1) { const np = p + 1; if (!visited[np] && matchesBg(np * 4)) { visited[np] = 1; queue[tail++] = np; } }
                if (y > 0) { const np = p - w; if (!visited[np] && matchesBg(np * 4)) { visited[np] = 1; queue[tail++] = np; } }
                if (y < h - 1) { const np = p + w; if (!visited[np] && matchesBg(np * 4)) { visited[np] = 1; queue[tail++] = np; } }
              }
            }

            // 2. Si cambió el color de camisa, recolorizar píxeles de la prenda preservando sombras y pliegues anime
            if (targetColor) {
              const [tr, tg, tb] = this.hexToRgb(targetColor);
              const defHex = this.animals[charKey]?.defaults?.outfitColor || '';
              const [sr, sg, sb] = this.hexToRgb(defHex || '#6366f1');
              const yStart = Math.floor(h * 0.72);
              for (let y = yStart; y < h; y++) {
                for (let x = 0; x < w; x++) {
                  const i = (y * w + x) * 4;
                  const a = d[i + 3];
                  if (a < 80) continue;
                  const r = d[i], g = d[i + 1], b = d[i + 2];
                  // Saltar contornos muy oscuros y blancos puros (cordones/cuello)
                  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                  if (lum < 0.16 || lum > 0.95) continue;
                  // Saltar fondo pastel
                  let isBg = false;
                  for (let k = 0; k < refs.length; k++) {
                    const dr = r - refs[k][0], dg = g - refs[k][1], db = b - refs[k][2];
                    if (dr * dr + dg * dg + db * db <= 1600) { isBg = true; break; }
                  }
                  if (isBg) continue;
                  // Saltar tonos de piel cálidos cerca del cuello central
                  const isCenterNeck = (x > w * 0.36 && x < w * 0.64 && y < h * 0.84);
                  const isSkin = (r > 150 && g > 95 && b > 65 && r > g && g > b && (r - b) > 35 && (r - b) < 115);
                  if (isCenterNeck && isSkin) continue;

                  // Verificar cercanía al color original de la prenda o prenda neutra en zona inferior
                  const distOrig = Math.sqrt((r - sr) * (r - sr) + (g - sg) * (g - sg) + (b - sb) * (b - sb));
                  if (distOrig <= 155 || (y > h * 0.78 && !isSkin)) {
                    const shade = Math.max(0.28, Math.min(1.18, lum * 1.38));
                    d[i] = Math.min(255, Math.round(tr * shade));
                    d[i + 1] = Math.min(255, Math.round(tg * shade));
                    d[i + 2] = Math.min(255, Math.round(tb * shade));
                  }
                }
              }
            }

            ctx.putImageData(imgData, 0, 0);
            const dataUrl = canvas.toDataURL('image/png');
            this._transparentCache[cacheKey] = dataUrl;
            resolve(dataUrl);
          } catch (e) {
            resolve(null);
          }
        };
        loader.onerror = () => resolve(null);
        loader.src = `assets/avatars/${charKey}.png?v=2`;
      });
    }
    this._transparentPending[cacheKey].then((dataUrl) => {
      if (dataUrl && imgEl && imgEl.isConnected) {
        imgEl.src = dataUrl;
      }
    });
  },

  renderOutfitOverlaySVG(outfit, outfitColor) {
    const col = outfitColor || '#facc15';
    const dark = this.darkenHex(col, 0.76);
    const S = '#1e293b';
    switch (outfit) {
      case 'hoodie':
        return `
          <svg viewBox="0 0 120 120" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2; border-radius:50%;">
            <path d="M16 122 C20 96, 38 89, 49 89 L60 99 L71 89 C82 89, 100 96, 104 122 Z" fill="${col}" stroke="${S}" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M40 90 Q60 103 80 90" fill="none" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>
            <line x1="53" y1="96" x2="52" y2="112" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
            <line x1="67" y1="96" x2="68" y2="112" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
          </svg>`;
      case 'blazer':
        return `
          <svg viewBox="0 0 120 120" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2; border-radius:50%;">
            <path d="M16 122 C20 96, 38 89, 49 89 L60 112 L71 89 C82 89, 100 96, 104 122 Z" fill="${col}" stroke="${S}" stroke-width="2.2"/>
            <polygon points="49,89 60,112 71,89" fill="#f8fafc" stroke="${S}" stroke-width="1.6"/>
            <polygon points="47,89 56,104 43,104" fill="${dark}" stroke="${S}" stroke-width="1.6"/>
            <polygon points="73,89 64,104 77,104" fill="${dark}" stroke="${S}" stroke-width="1.6"/>
          </svg>`;
      case 'collared_shirt':
        return `
          <svg viewBox="0 0 120 120" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2; border-radius:50%;">
            <path d="M16 122 C20 96, 38 89, 49 89 L60 99 L71 89 C82 89, 100 96, 104 122 Z" fill="${col}" stroke="${S}" stroke-width="2.2"/>
            <polygon points="48,88 57,99 44,101" fill="#ffffff" stroke="${S}" stroke-width="1.7"/>
            <polygon points="72,88 63,99 76,101" fill="#ffffff" stroke="${S}" stroke-width="1.7"/>
            <circle cx="60" cy="106" r="1.7" fill="${S}"/>
            <circle cx="60" cy="114" r="1.7" fill="${S}"/>
          </svg>`;
      case 'jacket_tee':
        return `
          <svg viewBox="0 0 120 120" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2; border-radius:50%;">
            <path d="M16 122 C20 96, 38 89, 50 89 L60 118 L70 89 C82 89, 100 96, 104 122 Z" fill="${col}" stroke="${S}" stroke-width="2.2"/>
            <polygon points="50,89 60,118 70,89" fill="#f1f5f9" stroke="${S}" stroke-width="1.7"/>
          </svg>`;
      case 'sweater_vest':
        return `
          <svg viewBox="0 0 120 120" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2; border-radius:50%;">
            <path d="M16 122 C20 96, 38 89, 48 89 L60 103 L72 89 C82 89, 100 96, 104 122 Z" fill="${col}" stroke="${S}" stroke-width="2.2"/>
            <polygon points="48,89 60,103 72,89" fill="#ffffff" stroke="${S}" stroke-width="1.7"/>
          </svg>`;
      case 'tshirt':
        return `
          <svg viewBox="0 0 120 120" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2; border-radius:50%;">
            <path d="M16 122 C20 97, 38 90, 48 90 Q60 99 72 90 C82 90, 100 97, 104 122 Z" fill="${col}" stroke="${S}" stroke-width="2.2"/>
            <path d="M48 90 Q60 99 72 90" fill="none" stroke="${dark}" stroke-width="2.4" stroke-linecap="round"/>
          </svg>`;
      default:
        return '';
    }
  },

  renderEyewearOverlaySVG(eyewear, charKey = 'sofia') {
    const a = this.eyewearAnchors[charKey] || { cx: 60, cy: 49, scale: 0.92, rot: 0 };
    const tx = `translate(${a.cx}, ${a.cy}) rotate(${a.rot}) scale(${a.scale}) translate(-60, -51)`;
    switch (eyewear) {
      case 'glasses':
        return `
          <svg viewBox="0 0 120 120" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:3;">
            <g transform="${tx}">
              <circle cx="48" cy="51" r="9.2" fill="rgba(255,255,255,0.14)" stroke="#1e293b" stroke-width="2.1"/>
              <circle cx="72" cy="51" r="9.2" fill="rgba(255,255,255,0.14)" stroke="#1e293b" stroke-width="2.1"/>
              <line x1="57.2" y1="51" x2="62.8" y2="51" stroke="#1e293b" stroke-width="2"/>
            </g>
          </svg>`;
      case 'sunglasses':
        return `
          <svg viewBox="0 0 120 120" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:3;">
            <g transform="${tx}">
              <rect x="38" y="44" width="19" height="13" rx="4.5" fill="#0f172a" stroke="#1e293b" stroke-width="2"/>
              <rect x="63" y="44" width="19" height="13" rx="4.5" fill="#0f172a" stroke="#1e293b" stroke-width="2"/>
              <line x1="57" y1="49" x2="63" y2="49" stroke="#1e293b" stroke-width="2.2"/>
            </g>
          </svg>`;
      case 'cyber_visor':
        return `
          <svg viewBox="0 0 120 120" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:3;">
            <g transform="${tx}">
              <rect x="36" y="43" width="48" height="13" rx="6.5" fill="rgba(0,245,212,0.58)" stroke="#0f172a" stroke-width="2"/>
              <line x1="42" y1="47" x2="76" y2="47" stroke="#ffffff" stroke-width="1.6" opacity="0.8" stroke-linecap="round"/>
            </g>
          </svg>`;
      default:
        return '';
    }
  },

  renderHumanPortraitSVG(rawCfg, size = 48, isHero = false, options = {}) {
    const c = this.normalizeConfig(rawCfg);
    const rawKey = String(rawCfg?.animal || rawCfg?.avatar || '').trim().toLowerCase();
    if (rawKey === 'guest' || rawKey === 'unknown' || rawKey === 'invitado' || rawCfg?.isGuest || c.animal === 'guest') {
      return this.renderGuestSilhouetteSVG(size, isHero);
    }
    const charKey = this.normalizeCharacterKey(c.animal);
    if (charKey === 'guest') return this.renderGuestSilhouetteSVG(size, isHero);

    const charDef = this.animals[charKey]?.defaults || {};
    const emoteClass = c.emote && c.emote !== 'idle' ? `anim-${c.emote}` : '';
    const shadow = isHero ? 'filter:drop-shadow(0 12px 24px rgba(15,23,42,0.28));' : '';
    const skinFilter = (c.skinTone && c.skinTone !== charDef.skinTone && this.skinToneFilterMap[c.skinTone]) ? this.skinToneFilterMap[c.skinTone] : '';
    const filterCss = [shadow ? shadow.replace('filter:', '').replace(';', '') : '', skinFilter].filter(Boolean).join(' ');
    const filterStyle = filterCss ? `filter:${filterCss};` : '';

    // Detectar si estamos dentro de un examen para quitar el fondo amarillo/pastel y dejar solo la persona
    const inExam = !!(options.transparentBg || (typeof window !== 'undefined' && window.appRouter && window.appRouter.currentView === 'game'));

    // Solo aplicar recoloreado de prenda en canvas cuando el usuario cambió el color respecto al color original del personaje
    const colorChanged = !!(c.outfitColor && charDef.outfitColor && c.outfitColor.toLowerCase() !== charDef.outfitColor.toLowerCase());
    const applyColor = colorChanged ? c.outfitColor : '';

    const cacheKey = `${charKey}|${inExam ? 'exam' : 'norm'}|${applyColor.toLowerCase()}`;
    const needCanvas = inExam || colorChanged;
    const cachedSrc = needCanvas && this._transparentCache[cacheKey] ? this._transparentCache[cacheKey] : `assets/avatars/${charKey}.png?v=2`;
    const onLoadAttr = needCanvas ? ` onload="window.AvatarEngine && window.AvatarEngine.applyCustomCanvasToImg(this, '${charKey}', '${applyColor}', ${inExam})"` : '';

    // Si activó gafas o visor distintos al personaje base, superponerlos centrados exactamente en los ojos de ese personaje
    const eyewearChanged = c.eyewear && c.eyewear !== 'none' && c.eyewear !== charDef.eyewear;
    const eyewearOverlay = (eyewearChanged && size >= 44) ? this.renderEyewearOverlaySVG(c.eyewear, charKey) : '';

    return `
      <span class="${emoteClass}" style="position:relative; display:inline-block; width:${size}px; height:${size}px; vertical-align:middle; border-radius:${inExam ? '0' : '50%'}; overflow:hidden; flex-shrink:0;">
        <img src="${cachedSrc}" alt="" decoding="async" width="${size}" height="${size}"${onLoadAttr} style="display:block;width:100%;height:100%;object-fit:contain;image-rendering:-webkit-optimize-contrast;${filterStyle}" onerror="this.onerror=null;this.src='assets/avatars/sofia.png?v=2';" />
        ${eyewearOverlay}
      </span>
    `;
  },

  renderIconSVG(cfg, size = 32, options = {}) {
    return this.renderHumanPortraitSVG(cfg, size, false, options);
  },

  renderSVG(cfg, options = {}) {
    const size = options.size || 240;
    return `
      <div class="mentix-avatar-wrapper" style="display:inline-flex; align-items:center; justify-content:center;">
        ${this.renderHumanPortraitSVG({ ...(cfg || {}), emote: options.emote || cfg?.emote || 'idle' }, size, true, options)}
      </div>
    `;
  },

  renderQuickMenuIconSVG(catKey) {
    switch (catKey) {
      case 'animal': return '<span style="font-size:1.35rem;">🧑</span>';
      case 'head': return '<span style="font-size:1.35rem;">🎧</span>';
      case 'shirt': return '<span style="font-size:1.35rem;">👕</span>';
      case 'palette': return '<span style="font-size:1.35rem;">🎨</span>';
      case 'glasses': return '<span style="font-size:1.35rem;">👓</span>';
      default: return '<span style="font-size:1.35rem;">✨</span>';
    }
  },

  renderItemIconSVG(prop, id, color = '#a855f7') {
    if (id === 'none') {
      return `<svg viewBox="0 0 64 64" width="44" height="44"><circle cx="32" cy="32" r="18" fill="rgba(255,255,255,0.06)" stroke="#64748b" stroke-width="3" stroke-dasharray="4,3"/><line x1="20" y1="20" x2="44" y2="44" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round"/></svg>`;
    }
    if (prop === 'skinTone' || prop === 'bgColor' || prop === 'hairColor') {
      return `<span style="display:inline-block;width:36px;height:36px;border-radius:50%;background:${id};border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.28);"></span>`;
    }
    if (prop === 'hairstyle') {
      const mappedChar = this.hairstyleToCharMap[id] || 'sofia';
      return this.renderHumanPortraitSVG({ ...this.defaultConfig, animal: mappedChar, hairstyle: id, headwear: 'none', eyewear: 'none' }, 52, false);
    }
    if (prop === 'outfit') {
      return `
        <div style="width:52px;height:52px;border-radius:14px;background:rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;">
          <div style="width:52px;height:52px;position:relative;transform:translateY(-14px) scale(1.25);">
            ${this.renderOutfitOverlaySVG(id, color || '#facc15')}
          </div>
        </div>`;
    }
    if (prop === 'headwear') {
      const icons = { headphones: '🎧', cap: '🧢', crown: '👑', grad_hat: '🎓', beanie: '🧶' };
      return `<span style="font-size:1.9rem;line-height:1;">${icons[id] || '✨'}</span>`;
    }
    if (prop === 'eyewear') {
      return `
        <div style="width:52px;height:52px;border-radius:14px;background:rgba(255,255,255,0.08);display:flex;align-items:center;justify-content:center;position:relative;">
          <div style="width:52px;height:52px;position:relative;transform:scale(1.35);">
            ${this.renderEyewearOverlaySVG(id)}
          </div>
        </div>`;
    }
    return this.renderHumanPortraitSVG({ ...this.defaultConfig, animal: id }, 52, false);
  },

  renderPlayerIcon(player, size = 36) {
    try {
      if (player && (player.isGuest || player.username === 'invitado' || player.avatar === 'guest' || player.avatar === '👤')) {
        return this.renderGuestSilhouetteSVG(size, false);
      }
      const cfg = player && (player.avatarConfig || player.avatar_config);
      if (cfg) return this.renderIconSVG(cfg, size);
      const charKey = this.normalizeCharacterKey(player && player.avatar);
      return this.renderIconSVG({ animal: charKey }, size);
    } catch (e) {
      return this.renderIconSVG(this.defaultConfig, size);
    }
  },

  attachInteractive3D(containerEl, config) {
    if (!containerEl) return;
    let isDragging = false;
    let startX = 0;
    let currentRotation = 0;

    const wrapper = containerEl.querySelector('.mentix-avatar-wrapper');
    if (!wrapper) return;

    wrapper.style.perspective = '1000px';
    wrapper.style.cursor = 'grab';

    const onStart = (clientX) => {
      isDragging = true;
      startX = clientX;
      wrapper.style.cursor = 'grabbing';
      wrapper.style.transition = 'none';
    };

    const onMove = (clientX) => {
      if (!isDragging) return;
      const delta = clientX - startX;
      const deg = currentRotation + delta * 0.7;
      wrapper.style.transform = `perspective(800px) rotateY(${deg}deg)`;
    };

    const onEnd = (clientX) => {
      if (!isDragging) return;
      isDragging = false;
      const delta = clientX - startX;
      currentRotation = (currentRotation + delta * 0.7) % 360;
      wrapper.style.cursor = 'grab';
      wrapper.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
      setTimeout(() => {
        if (!isDragging) {
          wrapper.style.transform = 'perspective(800px) rotateY(0deg)';
          currentRotation = 0;
        }
      }, 2500);
    };

    wrapper.onmousedown = (e) => onStart(e.clientX);
    window.addEventListener('mousemove', (e) => onMove(e.clientX));
    window.addEventListener('mouseup', (e) => onEnd(e.clientX));

    wrapper.ontouchstart = (e) => {
      if (e.touches && e.touches[0]) onStart(e.touches[0].clientX);
    };
    window.addEventListener('touchmove', (e) => {
      if (e.touches && e.touches[0]) onMove(e.touches[0].clientX);
    });
    window.addEventListener('touchend', (e) => {
      if (e.changedTouches && e.changedTouches[0]) onEnd(e.changedTouches[0].clientX);
    });
  }
};

console.log('✅ AvatarEngine (Modern Human Portraits Edition) cargado exitosamente.');
