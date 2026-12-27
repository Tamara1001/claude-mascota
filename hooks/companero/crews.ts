import type { Look } from '../../types'

/**
 * Crews: what he and his five minis wear when they are all dressed at once. He is the one in charge, and each mini is a
 * little different from the next. The keys are those of `HATS`, `CLOTHES` and `ACCESSORIES`, with `suit` and `santa`.
 */
export type Crew = { name: string; him: Look; minis: readonly [Look, Look, Look, Look, Look] }

export const CREWS: Record<string, Crew> = {
  gentlemen: {
    name: 'Gentlemen',
    him: { hat: 'top', clothes: 'suit', accessory: 'monocleGlass' },
    minis: [
      { hat: 'bowler', clothes: 'suit', accessory: 'moustache' },
      { hat: 'top', clothes: 'waistcoat' },
      { hat: 'bowler', clothes: 'tuxedo', accessory: 'monoclePlain' },
      { hat: 'straw', clothes: 'waistcoat', accessory: 'moustache' },
      { hat: 'top', clothes: 'tuxedo' },
    ],
  },
  pirates: {
    name: 'Pirates',
    him: { hat: 'pirate', clothes: 'breton', accessory: 'patch' },
    minis: [
      { hat: 'sailor', clothes: 'breton' },
      { hat: 'headscarf', clothes: 'breton', accessory: 'patch' },
      { hat: 'sailor', clothes: 'breton', accessory: 'bandana' },
      { hat: 'headscarf', clothes: 'dungarees', accessory: 'bird' },
      { hat: 'sailor', clothes: 'breton', accessory: 'moustache' },
    ],
  },
  hospital: {
    name: 'Dr Clawd',
    him: { hat: 'mirror', clothes: 'lab', accessory: 'stethoscope' },
    minis: [
      { hat: 'nurse', clothes: 'scrubs' },
      { clothes: 'scrubs', accessory: 'surgical' },
      { hat: 'nurse', clothes: 'scrubs', accessory: 'glasses' },
      { clothes: 'lab', accessory: 'badge' },
      { hat: 'nurse', clothes: 'scrubs', accessory: 'surgical' },
    ],
  },
  kitchen: {
    name: 'Kitchen',
    him: { hat: 'chef', clothes: 'chef', accessory: 'moustache' },
    minis: [
      { hat: 'chef', clothes: 'apron' },
      { hat: 'egg', clothes: 'chef' },
      { hat: 'chef', clothes: 'chef', accessory: 'bandana' },
      { clothes: 'tuxedo', accessory: 'moustache' },
      { hat: 'mushroom', clothes: 'apron' },
    ],
  },
  site: {
    name: 'Building site',
    him: { hat: 'hard', clothes: 'hivis', accessory: 'pencil' },
    minis: [
      { hat: 'hard', clothes: 'dungarees' },
      { hat: 'cone', clothes: 'hivis' },
      { hat: 'hard', clothes: 'hivis', accessory: 'shades' },
      { hat: 'cap', clothes: 'dungarees' },
      { hat: 'hard', clothes: 'dungarees', accessory: 'moustache' },
    ],
  },
  court: {
    name: 'Royal court',
    him: { hat: 'crown', clothes: 'robe', accessory: 'monocleChain' },
    minis: [
      { hat: 'jester', accessory: 'bell' },
      { hat: 'bow', clothes: 'robe' },
      { clothes: 'tuxedo', accessory: 'monoclePlain' },
      { hat: 'crown', accessory: 'medal' },
      { hat: 'beret', clothes: 'waistcoat' },
    ],
  },
  wizards: {
    name: 'Wizard school',
    him: { hat: 'wizard', clothes: 'wizard', accessory: 'beard' },
    minis: [
      { hat: 'wizard', clothes: 'wizard' },
      { hat: 'frog' },
      { hat: 'wizard', clothes: 'hoodie', accessory: 'bird' },
      { hat: 'cat', accessory: 'whiskers' },
      { hat: 'books', clothes: 'wizard' },
    ],
  },
  workshop: {
    name: 'Santa’s workshop',
    him: { hat: 'santa', clothes: 'santa', accessory: 'beard' },
    minis: [
      { hat: 'elf', clothes: 'christmas' },
      { hat: 'antlers', accessory: 'redNose' },
      { hat: 'elf', clothes: 'dungarees' },
      { hat: 'bow', clothes: 'gift' },
      { hat: 'elf', clothes: 'christmas', accessory: 'glasses' },
    ],
  },
  space: {
    name: 'Space mission',
    him: { hat: 'space', clothes: 'space', accessory: 'medal' },
    minis: [
      { hat: 'space', clothes: 'space' },
      { hat: 'antennae', clothes: 'scrubs' },
      { hat: 'headphones', clothes: 'space' },
      { hat: 'space', clothes: 'space', accessory: 'badge' },
      { hat: 'headphones', clothes: 'waistcoat', accessory: 'glasses' },
    ],
  },
  sheriff: {
    name: 'Wild West',
    him: { hat: 'cowboy', clothes: 'sheriff', accessory: 'bandana' },
    minis: [
      { hat: 'cowboy', clothes: 'dungarees' },
      { hat: 'cow', clothes: 'cow' },
      { hat: 'cowboy', clothes: 'waistcoat', accessory: 'moustache' },
      { hat: 'cowboy', accessory: 'bandana' },
      { hat: 'straw', clothes: 'dungarees', accessory: 'moustache' },
    ],
  },
  bees: {
    name: 'Beehive',
    him: { hat: 'crown', clothes: 'bee', accessory: 'wings' },
    minis: [
      { hat: 'antennae', clothes: 'bee', accessory: 'wings' },
      { hat: 'hard', clothes: 'bee', accessory: 'wings' },
      { hat: 'flower' },
      { hat: 'antennae', clothes: 'bee', accessory: 'glasses' },
      { hat: 'bow', clothes: 'bee', accessory: 'wings' },
    ],
  },
  farm: {
    name: 'Farm',
    him: { hat: 'straw', clothes: 'dungarees', accessory: 'bandana' },
    minis: [
      { hat: 'cow', clothes: 'cow' },
      { hat: 'pig', accessory: 'snout' },
      { hat: 'sheep', clothes: 'fleece' },
      { hat: 'hen', clothes: 'fleece', accessory: 'beak' },
      { hat: 'cat', accessory: 'whiskers' },
    ],
  },
  ducks: {
    name: 'Mother duck',
    him: { hat: 'headscarf', clothes: 'duckling', accessory: 'beak' },
    minis: [
      { clothes: 'duckling', accessory: 'beak' },
      { hat: 'shell', clothes: 'duckling', accessory: 'beak' },
      { hat: 'bow', clothes: 'duckling', accessory: 'beak' },
      { hat: 'propeller', clothes: 'duckling', accessory: 'beak' },
      { hat: 'flower', clothes: 'duckling', accessory: 'beak' },
    ],
  },
  halloween: {
    name: 'Halloween',
    him: { hat: 'pumpkin', clothes: 'skeleton', accessory: 'bat' },
    minis: [
      { clothes: 'ghost' },
      { hat: 'wizard', clothes: 'gown' },
      { hat: 'cat', clothes: 'skeleton', accessory: 'whiskers' },
      { hat: 'pumpkin', accessory: 'bat' },
      { hat: 'bow', clothes: 'ghost' },
    ],
  },
  snow: {
    name: 'Snowman and penguins',
    him: { hat: 'top', clothes: 'snowman', accessory: 'scarf' },
    minis: [
      { clothes: 'penguin', accessory: 'beak' },
      { hat: 'beanie', clothes: 'penguin', accessory: 'beak' },
      { hat: 'headphones', clothes: 'penguin', accessory: 'beak' },
      { clothes: 'penguin', accessory: 'scarf' },
      { hat: 'bow', clothes: 'penguin', accessory: 'beak' },
    ],
  },
  lab: {
    name: 'Laboratory',
    him: { hat: 'bulb', clothes: 'lab', accessory: 'glasses' },
    minis: [
      { clothes: 'lab', accessory: 'glasses' },
      { hat: 'graduate', clothes: 'lab' },
      { clothes: 'lab', accessory: 'snorkel' },
      { hat: 'sprout', clothes: 'lab' },
      { clothes: 'lab', accessory: 'moustache' },
    ],
  },
  football: {
    name: 'Football team',
    him: { hat: 'cap', clothes: 'varsity', accessory: 'moustache' },
    minis: [
      { hat: 'headband', clothes: 'football' },
      { hat: 'ball', clothes: 'football' },
      { clothes: 'football' },
      { hat: 'cap', clothes: 'raincoat' },
      { hat: 'beanie', clothes: 'football' },
    ],
  },
  garden: {
    name: 'Garden',
    him: { hat: 'straw', clothes: 'apron', accessory: 'bird' },
    minis: [
      { hat: 'flower', accessory: 'cheeks' },
      { hat: 'sprout', clothes: 'strawberry' },
      { hat: 'mushroom' },
      { hat: 'antennae', clothes: 'bee', accessory: 'wings' },
      { hat: 'sprout', clothes: 'box' },
    ],
  },
  film: {
    name: 'Film crew',
    him: { hat: 'beret', clothes: 'breton', accessory: 'shades' },
    minis: [
      { hat: 'clapper', clothes: 'hoodie' },
      { hat: 'headphones', clothes: 'hoodie', accessory: 'badge' },
      { clothes: 'tuxedo', accessory: 'shades' },
      { hat: 'bow', accessory: 'hearts' },
      { hat: 'cap', accessory: 'cinema' },
    ],
  },
}
