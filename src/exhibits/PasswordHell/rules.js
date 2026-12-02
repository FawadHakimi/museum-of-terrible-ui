const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const COLORS = ['RED', 'BLUE', 'GREEN', 'PINK', 'GOLD', 'GREY', 'GRAY', 'BLACK', 'WHITE', 'PURPLE', 'ORANGE', 'YELLOW', 'BROWN', 'TEAL', 'CYAN', 'MAGENTA', 'BEIGE', 'NAVY'];
// Words that rhyme with "potato" (potato itself is excluded: rhyming with yourself is cheating).
export const POTATO_RHYMES = ['tomato', 'legato', 'staccato', 'vibrato', 'gelato', 'plato', 'cato', 'nato', 'moderato', 'pizzicato', 'obbligato', 'marinato'];

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const today = () => DAYS[new Date().getDay()];

const digitSum = (pw) => (pw.match(/\d/g) || []).reduce((sum, d) => sum + Number(d), 0);
const capitalise = (w) => w[0].toUpperCase() + w.slice(1);

export const RULES = [
  { id: 'length', text: () => 'Must be at least 8 characters long.', test: (pw) => pw.length >= 8 },
  { id: 'number', text: () => 'Must include a number.', test: (pw) => /\d/.test(pw) },
  {
    id: 'sum',
    text: (pw) => `The digits in your password must add up to 15. (Currently: ${digitSum(pw)})`,
    test: (pw) => digitSum(pw) === 15,
  },
  {
    id: 'month',
    text: () => 'Must include the name of a month.',
    test: (pw) => MONTHS.some((m) => pw.toLowerCase().includes(m)),
  },
  {
    id: 'color',
    text: () => 'Must include a colour written in UPPERCASE (like RED or BLUE).',
    test: (pw) => COLORS.some((c) => pw.includes(c)),
  },
  {
    id: 'rhyme',
    text: () => 'Must include a word that rhymes with "potato". Not "potato".',
    test: (pw) => POTATO_RHYMES.some((w) => pw.toLowerCase().includes(w)),
  },
  {
    id: 'day',
    text: () => `Must include today's day of the week. (Hint: it is not ${capitalise(DAYS[(new Date().getDay() + 3) % 7])}.)`,
    test: (pw) => pw.toLowerCase().includes(today()),
  },
];
