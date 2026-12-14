// The courses on the start page. To add a course: add an entry here.
// status 'live' = the card opens `home`; status 'soon' = a "Coming soon" card that does not open.
// Finance keeps its old links (#/l/…, #/exam), only its course home moved from #/ to #/finance.
export const COURSES = [
  {
    id: 'finance',
    name: 'Finance',
    module: 'Subject module 4/5',
    blurb: 'Time value of money, bonds and shares, NPV and IRR, risk and return, WACC, capital structure and options.',
    home: '#/finance',
    status: 'live',
    sprout: 'monstera',
    // shown on the start page before the lectures have loaded; update when a lecture or exercise type is added
    lectures: 9,
    types: 84,
  },
  {
    id: 'ima',
    name: 'International Market Analytics',
    module: 'Course',
    blurb: 'Exercises for this course are being planted. Check back soon.',
    home: '#/ima',
    status: 'soon',
    sprout: 'fern',
  },
];
