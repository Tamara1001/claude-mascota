/** Los nombres del ropero en español, por casillero y clave. Una prenda sin traducir conserva su nombre original. */
const NOMBRES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  hat: {
    santa: 'Gorro navideño', chef: 'Gorro de chef', hard: 'Casco de obra', cowboy: 'Sombrero vaquero', wizard: 'Sombrero de mago',
    space: 'Casco espacial', crown: 'Corona', graduate: 'Birrete', headband: 'Vincha', antennae: 'Antenas', bow: 'Moño grande',
    top: 'Galera', bowler: 'Bombín', straw: 'Sombrero de paja', frog: 'Capucha de rana', duck: 'Patito de goma', beret: 'Boina',
    pumpkin: 'Calabaza', antlers: 'Cuernos de reno', tree: 'Arbolito de Navidad', beanie: 'Gorro de lana', cap: 'Gorra',
    flower: 'Flor', sprout: 'Brote', bulb: 'Idea brillante', mushroom: 'Hongo', pirate: 'Sombrero pirata', viking: 'Casco vikingo',
    party: 'Gorro de fiesta', propeller: 'Gorra con hélice', headphones: 'Auriculares', halo: 'Aureola', bunny: 'Orejas de conejo',
    cat: 'Orejas de gato', egg: 'Huevo frito', books: 'Pila de libros', cone: 'Cono de tránsito', umbrella: 'Sombrero paraguas',
    sailor: 'Gorra de marinero', headscarf: 'Pañuelo pirata', nurse: 'Cofia de enfermería', mirror: 'Espejo médico',
    jester: 'Gorro de bufón', elf: 'Gorro de elfo', sheep: 'Lana de oveja', cow: 'Cuernos de vaca', pig: 'Orejas de chancho',
    hen: 'Cresta de gallina', shell: 'Cáscara de huevo', ball: 'Pelota de fútbol', clapper: 'Claqueta',
  },
  clothes: {
    suit: 'Traje', chef: 'Chaqueta de chef', hivis: 'Chaleco reflectante', sheriff: 'Sheriff', wizard: 'Túnica de mago',
    space: 'Traje espacial', robe: 'Capa real', gown: 'Toga de graduación', karate: 'Traje de karate', bee: 'Abeja', gift: 'Regalo',
    tuxedo: 'Esmoquin', waistcoat: 'Chaleco y corbata', hawaii: 'Camisa hawaiana', raincoat: 'Piloto de lluvia', bathrobe: 'Bata',
    breton: 'Remera a rayas', skeleton: 'Esqueleto', christmas: 'Suéter navideño', santa: 'Traje navideño', hoodie: 'Buzo con capucha',
    varsity: 'Campera universitaria', heart: 'Remera con corazón', strawberry: 'Frutilla', lab: 'Guardapolvo', scrubs: 'Ambo',
    dungarees: 'Jardinero', apron: 'Delantal a rayas', football: 'Camiseta de fútbol', hero: 'Superhéroe', pyjamas: 'Pijama',
    melon: 'Sandía', box: 'Caja de cartón', ring: 'Salvavidas', snowman: 'Muñeco de nieve', ghost: 'Fantasma', penguin: 'Pingüino',
    duckling: 'Traje de pato', cow: 'Vaca', fleece: 'Vellón de oveja',
  },
  accessory: {
    monocleChain: 'Monóculo con cadena', monoclePlain: 'Monóculo simple', monocleGlass: 'Monóculo con vidrio', glasses: 'Anteojos redondos',
    shades: 'Anteojos de sol', cinema: 'Anteojos 3D', hearts: 'Anteojos de corazón', patch: 'Parche', mask: 'Antifaz', snorkel: 'Esnórquel',
    moustache: 'Bigote', beard: 'Barba blanca', redNose: 'Nariz roja', cheeks: 'Cachetes rosados', whiskers: 'Bigotes de gato',
    surgical: 'Barbijo', pencil: 'Lápiz en la oreja', scarf: 'Bufanda', bowTie: 'Moño', tie: 'Corbata', bandana: 'Pañuelo al cuello',
    medal: 'Medalla de oro', badge: 'Credencial', bell: 'Collar con cascabel', bird: 'Pajarito', wings: 'Alas de ángel',
    bat: 'Alas de murciélago', stethoscope: 'Estetoscopio', snout: 'Hocico de chancho', beak: 'Pico',
  },
  crews: {
    gentlemen: 'Caballeros', pirates: 'Piratas', hospital: 'Dr. Clawd', kitchen: 'Cocina', site: 'En obra', court: 'Corte real',
    wizards: 'Escuela de magia', workshop: 'Taller navideño', space: 'Misión espacial', sheriff: 'Lejano Oeste', bees: 'Colmena',
    farm: 'Granja', ducks: 'Mamá pata', halloween: 'Halloween', snow: 'Nieve y pingüinos', lab: 'Laboratorio',
    football: 'Equipo de fútbol', garden: 'Jardín', film: 'Rodaje',
  },
}

export const nombre = (grupo: string, id: string, original: string): string => NOMBRES[grupo]?.[id] ?? original
