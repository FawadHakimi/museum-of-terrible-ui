// Generates a ridiculous, very long set of fake terms.
const SUBJECTS = [
  'The Visitor', 'Any person who has looked at this page', 'The Visitor’s descendants', 'Your cursor',
  'All browsers, past and future', 'The Visitor’s houseplants', 'Anyone who scrolls this far', 'Your keyboard',
];
const VERBS = [
  'irrevocably agrees to', 'shall cheerfully consent to', 'hereby surrenders the right to', 'acknowledges the need to',
  'promises, on their honour, to', 'is legally obliged to', 'waives all objections to', 'shall attempt, at least twice, to',
];
const OBJECTS = [
  'applaud every loading spinner for no fewer than four seconds',
  'never use a dropdown with fewer than 300 options',
  'accept all cookies, including oatmeal raisin',
  'read these terms aloud to a goldfish',
  'refer to the museum’s logo as "stunning" in casual conversation',
  'tolerate modal dialogs that open other modal dialogs',
  'click "Remind me later" until the heat death of the universe',
  'forfeit one (1) sock per calendar year to the curator',
  'believe that "Something went wrong" is a complete error message',
  'enable notifications for this and every other website',
  'treat the hamburger menu as a legitimate food group',
  'store all passwords on a sticky note, as is customary',
];
const CLAUSES = [
  'This clause may be updated at any time without notice, including retroactively.',
  'Silence shall be interpreted as enthusiastic agreement.',
  'Failure to comply may result in your mouse being placed on a waiting list.',
  'Section headings are for decoration and carry no meaning whatsoever.',
  'The museum reserves the right to reserve further rights.',
  'Scrolling past this clause without reading it counts as reading it twice.',
  'In case of dispute, the button’s decision is final.',
  'All of the above is subject to the clause below, which is subject to the clause above.',
];

export function buildTerms(count = 64) {
  const sections = [];
  for (let i = 0; i < count; i++) {
    const s = SUBJECTS[(i * 3) % SUBJECTS.length];
    const v = VERBS[(i * 5 + 1) % VERBS.length];
    const o = OBJECTS[(i * 7 + 2) % OBJECTS.length];
    const c = CLAUSES[(i * 11 + 3) % CLAUSES.length];
    sections.push({ id: i + 1, text: `${s} ${v} ${o}. ${c}` });
  }
  return sections;
}
