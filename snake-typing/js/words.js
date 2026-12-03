/* Slither Spell — word lists and level design.
 * Every word here was hand-picked to be friendly for young children.
 * Lists are lowercase; the game can display them in CAPITALS via settings.
 */
window.SS = window.SS || {};

SS.WORDS = {
  animals: ['ox', 'cat', 'dog', 'pig', 'cow', 'hen', 'fox', 'bee', 'ant', 'owl', 'bat', 'yak', 'emu', 'elk',
    'ram', 'cub', 'kit', 'fish', 'frog', 'duck', 'bear', 'lion', 'deer', 'goat', 'seal', 'crab', 'mole', 'moth',
    'toad', 'swan', 'lamb', 'pony', 'bird', 'worm', 'hare', 'horse', 'zebra', 'tiger', 'panda', 'koala', 'camel',
    'sheep', 'mouse', 'whale', 'otter', 'puppy', 'kitty', 'bunny', 'snail', 'robin', 'gecko', 'llama', 'monkey',
    'turtle', 'rabbit', 'parrot', 'kitten', 'beaver'],
  colours: ['red', 'tan', 'blue', 'pink', 'gold', 'teal', 'gray', 'lime', 'mint', 'rose', 'plum', 'ruby', 'jade',
    'green', 'black', 'white', 'brown', 'peach', 'lilac', 'coral', 'amber', 'cream', 'orange', 'yellow', 'purple',
    'silver', 'violet', 'indigo'],
  food: ['egg', 'jam', 'pie', 'bun', 'tea', 'nut', 'fig', 'yam', 'pea', 'rice', 'milk', 'cake', 'corn', 'soup',
    'pear', 'plum', 'kiwi', 'bean', 'lime', 'taco', 'oats', 'apple', 'bread', 'grape', 'lemon', 'mango', 'pizza',
    'pasta', 'melon', 'honey', 'toast', 'salad', 'berry', 'juice', 'cheese', 'carrot', 'banana', 'cookie',
    'muffin', 'noodle', 'cherry', 'tomato'],
  mixed: ['go', 'up', 'hi', 'me', 'we', 'is', 'at', 'in', 'on', 'it', 'sun', 'hat', 'cup', 'bus', 'box', 'toy',
    'map', 'sky', 'car', 'bed', 'fun', 'hop', 'run', 'sit', 'joy', 'big', 'yes', 'zip', 'mix', 'jet', 'star',
    'moon', 'tree', 'ball', 'kite', 'boat', 'book', 'rain', 'snow', 'ship', 'jump', 'play', 'sing', 'home',
    'happy', 'smile', 'magic', 'music', 'cloud', 'water', 'dream', 'plant', 'train', 'robot', 'sunny', 'rocket',
    'planet', 'garden', 'jungle', 'castle', 'dragon', 'school', 'friend', 'bubble'],
  phrases: ['hi sun', 'big cat', 'run fast', 'a red hat', 'i can type', 'fun day', 'a blue fish', 'hop and jump',
    'yum cake', 'go go go', 'the sky', 'my dog', 'happy frog', 'i like pie', 'a big star', 'sun is up',
    'we can play', 'cats nap', 'fly high', 'good job']
};

/* Level list. Four worlds x four levels; the 4th level of each world is a boss.
 * type:   'letters' -> each snake carries one letter from `pool`
 *         'words'   -> words with length between min and max (from the chosen theme)
 *         'phrases' -> short phrases with spaces
 * count:  snakes to defeat; max: snakes on screen at once; speed: pixels/second
 */
SS.LEVELS = [
  // ---- World 1: Sunny Garden (home row) ----
  { world: 0, name: 'Pointer Pals', type: 'letters', pool: 'fj', count: 6, max: 1, speed: 26,
    intro: 'Put your pointer fingers on F and J. Feel the little bumps? That is home!' },
  { world: 0, name: 'Middle Friends', type: 'letters', pool: 'fjdk', count: 8, max: 1, speed: 28,
    intro: 'Your middle fingers rest on D and K. Keep your pointers on F and J.' },
  { world: 0, name: 'Home Row Hop', type: 'letters', pool: 'asdfghjkl', count: 10, max: 2, speed: 30,
    intro: 'All your fingers sit on the home row. Look at the glowing key!' },
  { world: 0, name: 'Boss: Sally the Salad Snake', type: 'letters', pool: 'asdfghjkl', count: 4, max: 2, speed: 30,
    boss: { name: 'Sally the Salad Snake', segs: ['ask', 'dad', 'salad'], speed: 13 },
    intro: 'A big three-headed snake is coming! Type each head\'s word to win a sticker.' },

  // ---- World 2: Jungle Jumble (all letters, tiny words) ----
  { world: 1, name: 'Top Row Climb', type: 'letters', pool: 'asdfghjklerui', count: 10, max: 2, speed: 30,
    intro: 'Reach up to E, R, U and I. Then slide back home!' },
  { world: 1, name: 'Letter Jungle', type: 'letters', pool: 'abcdefghijklmnopqrstuvwxyz', count: 12, max: 2, speed: 30,
    intro: 'Every letter can appear now. Find the glowing key and the coloured finger.' },
  { world: 1, name: 'Tiny Words', type: 'words', min: 2, max2: 3, count: 10, max: 2, speed: 26,
    intro: 'Now the snakes carry tiny words. Type the letters one by one!' },
  { world: 1, name: 'Boss: Croco-Snake', type: 'words', min: 2, max2: 3, count: 4, max: 2, speed: 26,
    boss: { name: 'Croco-Snake', segs: ['croc', 'o', 'dile'], speed: 12 },
    intro: 'Croco-Snake wants to play! Type CROC, O, DILE to spell crocodile.' },

  // ---- World 3: Desert Dunes (3 to 5 letter words) ----
  { world: 2, name: 'Three Letter Trek', type: 'words', min: 3, max2: 3, count: 10, max: 2, speed: 28,
    intro: 'Three letters in every word. You can do it!' },
  { world: 2, name: 'Four Letter Fun', type: 'words', min: 4, max2: 4, count: 10, max: 3, speed: 26,
    intro: 'Four letter words are crossing the dunes.' },
  { world: 2, name: 'Big Word Dunes', type: 'words', min: 4, max2: 5, count: 10, max: 3, speed: 26,
    intro: 'Bigger words now. Take your time, you have hearts to spare.' },
  { world: 2, name: 'Boss: Rattle the Rattlesnake', type: 'words', min: 4, max2: 4, count: 4, max: 2, speed: 26,
    boss: { name: 'Rattle the Rattlesnake', segs: ['rat', 'tle', 'snake'], speed: 12 },
    intro: 'Rattle shakes a silly tail! Spell RAT-TLE-SNAKE to win.' },

  // ---- World 4: Starry Space (long words and phrases) ----
  { world: 3, name: 'Rocket Words', type: 'words', min: 5, max2: 6, count: 10, max: 3, speed: 24,
    intro: 'Long words float through space. Blast them with letters!' },
  { world: 3, name: 'Space Phrases', type: 'phrases', count: 8, max: 2, speed: 20,
    intro: 'Phrases have spaces. Tap the big space bar with your thumb!' },
  { world: 3, name: 'Galaxy Sentences', type: 'phrases', count: 10, max: 3, speed: 21,
    intro: 'You are a typing star! Keep going.' },
  { world: 3, name: 'Boss: Cosmo the Astro-Snake', type: 'phrases', count: 3, max: 2, speed: 20,
    boss: { name: 'Cosmo the Astro-Snake', segs: ['astro', 'naut', 'zoom zoom'], speed: 11 },
    intro: 'The final boss! Spell ASTRONAUT and then ZOOM ZOOM!' }
];

/* Each world gives a sticker when its boss is defeated. */
SS.STICKERS = ['Sunflower', 'Jungle Frog', 'Happy Cactus', 'Rocket Ship'];
