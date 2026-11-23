/* Shared helpers for the client page and the builder. */
(function () {
  const C = window.AW_CONFIG || { API_URL: '', advisor: {} };

  /* ---------- themes: every color lives here ---------- */
  const THEMES = {
    navy: { name: 'Navy & Gold', dark: '#1e2242', darkHi: '#262b52', darkLo: '#151831', accent: '#d8b96c', accentLt: '#f0dfaa', accentDeep: '#b8934a', accentMid: '#c7a35a', onDark: '#c9c4d9',
      bg: ['#f6f2ea', '#11142a'], card: ['#ffffff', '#1b1f3b'], ink: ['#1e2242', '#f1ece0'], mute: ['#6c6a78', '#a9a6b8'], line: ['#e6dfd0', '#2c3155'], accentInk: ['#8a6a1f', '#e2c47c'], field: ['#fbf9f4', '#151933'] },
    sage: { name: 'Sage & Cream', dark: '#3d4f45', darkHi: '#4d6155', darkLo: '#2f3d35', accent: '#c9ad7f', accentLt: '#efe3cc', accentDeep: '#a88a5f', accentMid: '#b99a6b', onDark: '#d7ded8',
      bg: ['#faf9f5', '#1a201d'], card: ['#ffffff', '#242c28'], ink: ['#2b2f2c', '#eef0ea'], mute: ['#6b706b', '#a7b0a9'], line: ['#e3e6df', '#35403a'], accentInk: ['#7d6338', '#d9c39b'], field: ['#f6f5f0', '#1e2522'] }
  };
  function applyTheme(name) {
    const T = THEMES[name] || THEMES.navy, r = document.documentElement.style, ld = p => `light-dark(${p[0]},${p[1]})`;
    const set = { '--navy': T.dark, '--navy2': T.darkLo, '--brandHi': T.darkHi, '--gold': T.accent, '--gold2': T.accentLt, '--goldDeep': T.accentDeep, '--goldMid': T.accentMid, '--onDark': T.onDark,
      '--bg': ld(T.bg), '--card': ld(T.card), '--ink': ld(T.ink), '--mute': ld(T.mute), '--line': ld(T.line), '--goldInk': ld(T.accentInk), '--field': ld(T.field) };
    for (const k in set) r.setProperty(k, set[k]);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = T.dark;
  }
  applyTheme(C.theme);

  const uid = () => Math.random().toString(36).slice(2, 10);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v, d) => { const n = parseInt(v, 10); return isNaN(n) ? d : n; };
  const parseD = s => { if (!s) return null; const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return y ? new Date(y, m - 1, d) : null; };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayDate = (t, n) => { const s = parseD(t.start); if (!s) return null; const d = new Date(s); d.setDate(d.getDate() + n - 1); return d; };
  const fmt = (d, o) => d ? d.toLocaleDateString('en-US', o || { weekday: 'short', month: 'short', day: 'numeric' }) : '';
  const t12 = s => { if (!s) return ''; let [h, m] = s.split(':').map(Number); if (isNaN(h)) return s; const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return `${h}:${String(m || 0).padStart(2, '0')} ${ap}`; };
  const byTime = (a, b) => (a.time || '99').localeCompare(b.time || '99');

  const KINDS = { park: 'Theme park', cruise: 'Cruise', beach: 'Beach / all-inclusive', city: 'City / Europe', road: 'Road trip', snow: 'Ski / snow', adventure: 'Adventure', other: 'Other' };
  const TEMPLATES = {
    base: ['Travel documents', ['Photo ID for every adult', 'Passports (if leaving the U.S.)', 'Credit cards + a little cash', 'Insurance cards', 'Medications in carry-on']],
    tech: ['Tech', ['Phone chargers', 'Portable battery', 'Headphones']],
    clothes: ['Clothes', ['Outfits for each day + extras', 'Pajamas', 'Comfortable walking shoes', 'Light jacket or sweater']],
    park: ['Park day bag', ['Ponchos', 'Sunscreen', 'Hats and sunglasses', 'Refillable water bottles', 'Cooling towels', 'Wipes and hand sanitizer', 'Snacks']],
    cruise: ['Cruise', ['Cruise documents + luggage tags', 'Dressy outfit for formal night', 'Swimsuits + cover-ups', 'Lanyards for room cards', 'Motion sickness remedies', 'Day bag for ports']],
    beach: ['Beach', ['Swimsuits + cover-ups', 'Reef-safe sunscreen', 'Sunglasses and hats', 'Sandals', 'Aloe / after-sun', 'Waterproof phone pouch']],
    city: ['City days', ['Small crossbody bag', 'Power adapter', 'Umbrella', 'Scarf or layer for churches', 'Comfortable shoes for cobblestones']],
    road: ['Car', ['Car chargers', 'Cooler with drinks and snacks', 'Car seats / boosters', 'Trash bags', 'Pillows and blankets', 'Downloaded shows and music']],
    snow: ['Snow gear', ['Ski jackets and pants', 'Base layers', 'Gloves or mittens', 'Hats and neck gaiters', 'Goggles', 'Wool socks', 'Hand warmers']],
    adventure: ['Adventure gear', ['Broken-in hiking shoes', 'Rain shell', 'Quick-dry layers', 'Daypack', 'Bug spray', 'Reusable water bottle']]
  };
  function packingFor(kind) {
    const L = ([list, items]) => items.map(text => ({ id: uid(), list, text }));
    return [...L(TEMPLATES.base), ...(TEMPLATES[kind] ? L(TEMPLATES[kind]) : []), ...L(TEMPLATES.clothes), ...L(TEMPLATES.tech)];
  }

  // type: label, plural heading, whether it spans days, span labels, icon path
  const BTYPES = {
    flight: { one: 'Flight', many: 'Flights', span: false, icon: '<path transform="rotate(90 12 12)" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/>' },
    stay: { one: 'Stay', many: 'Where you’re staying', span: true, from: 'Check-in', to: 'Check-out', icon: '<path d="M3 18V7M3 13h18v5M21 13a3 3 0 00-3-3h-7v3M7 12a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>' },
    car: { one: 'Rental car', many: 'Rental car', span: true, from: 'Pick-up', to: 'Drop-off', icon: '<path d="M5 16h14M3 16v-4l2-5h14l2 5v4M7 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM3 12h18"/>' },
    transfer: { one: 'Car service', many: 'Car service & transfers', span: false, icon: '<path d="M4 15h16l-2-6H6l-2 6zM4 15v3h3v-3M17 15v3h3v-3M9 6h6"/>' },
    cruise: { one: 'Cruise', many: 'Cruise', span: true, from: 'Embark', to: 'Disembark', icon: '<path d="M3 15l2 4h14l2-4H3zM6 15V9h12v6M9 9V5h6v4"/>' },
    ticket: { one: 'Reservation', many: 'Reservations & tickets', span: false, icon: '<path d="M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4V8zM14 6v12"/>' },
    other: { one: 'Other', many: 'Other details', span: false, icon: '<path d="M12 3v18M3 12h18"/>' }
  };

  const blankTrip = (kind = 'park') => ({
    stage: 'intake', email: '', phone: '', contact: 'Text',
    client: '', title: '', dest: '', kind, start: '', days: 5, status: 'Planning', message: '', privateNotes: '',
    destinations: { intro: '', items: [] },
    proposal: { title: '', quote: 'The best journeys leave room for discovery.', vision: '', glance: [], note: '', options: [], topPick: '', recommendation: '', platform: 'other', nextSteps: '', validUntil: '' },
    experiences: { title: 'Your Escape, Your Way', intro: 'A collection to browse, enjoy and choose from, not a schedule to fill.', sections: [] },
    travelers: [{ id: uid(), label: 'Travelers', who: '', count: 2, from: 1, to: 5 }],
    bookings: [], plan: {}, packing: packingFor(kind)
  });

  function sampleTrip() {
    const s = new Date(); s.setDate(s.getDate() + 47);
    return { ...sampleJourney(), stage: 'trip', email: '', phone: '',
      id: 'demo', pin: '1234', sample: true, client: 'Kyle & Family', title: 'Walt Disney World', dest: 'Orlando, Florida', kind: 'park',
      start: iso(s), days: 9, status: 'Booked',
      message: 'I’m so excited for you all! Everything is booked, and this page has every detail in one place. Text me anytime, before or during the trip.',
      travelers: [
        { id: 'g1', label: 'Our family', who: 'Kyle, mom and the kids', count: 4, from: 1, to: 9 },
        { id: 'g2', label: 'Grandparents', who: 'In-laws', count: 2, from: 2, to: 5 },
        { id: 'g3', label: 'Family', who: 'Kyle’s side', count: 4, from: 5, to: 9 }],
      bookings: [
        { id: 'b1', type: 'flight', title: 'Newark (EWR) → Orlando (MCO)', conf: 'SAMPLE1', from: 1, time: '07:15', provider: 'United 1234 · lands 10:05 am', phone: '', addr: '', notes: 'Check in on the airline app 24 hours before.', link: '' },
        { id: 'b2', type: 'flight', title: 'Orlando (MCO) → Newark (EWR)', conf: 'SAMPLE2', from: 9, time: '16:40', provider: 'United 5678 · lands 7:20 pm', phone: '', addr: '', notes: '', link: '' },
        { id: 'b3', type: 'car', title: 'Minivan', conf: 'SAMPLE3', from: 1, to: 9, time: '10:30', provider: 'Alamo, Orlando Airport', phone: '407-555-0100', addr: 'Orlando International Airport, Orlando, FL', notes: 'Counter is on Level 1 of the terminal.', link: '' },
        { id: 'b4', type: 'stay', title: 'Disney’s Pop Century Resort', conf: 'SAMPLE4', from: 1, to: 3, time: '15:00', provider: 'Standard room, 2 queens', phone: '407-555-0101', addr: '1050 Century Dr, Orlando, FL 32830', notes: '', link: '' },
        { id: 'b5', type: 'stay', title: 'Disney’s Caribbean Beach Resort', conf: 'SAMPLE5', from: 3, to: 6, time: '15:00', provider: 'Preferred room, near the pool', phone: '407-555-0102', addr: '900 Cayman Way, Lake Buena Vista, FL 32830', notes: 'Connecting rooms requested for the grandparents.', link: '' },
        { id: 'b6', type: 'stay', title: 'Disney’s Art of Animation Resort', conf: 'SAMPLE6', from: 6, to: 9, time: '15:00', provider: 'Family suite, sleeps 6', phone: '407-555-0103', addr: '1850 Animation Way, Lake Buena Vista, FL 32830', notes: '', link: '' },
        { id: 'b7', type: 'ticket', title: 'Character breakfast', conf: 'SAMPLE7', from: 4, time: '08:30', provider: 'Party of 8', phone: '', addr: '', notes: 'Arrive 15 minutes early.', link: '' }],
      plan: {
        1: [{ id: 'p1', time: '10:05', text: 'Land in Orlando, pick up the car' }, { id: 'p2', time: '15:00', text: 'Check in, pool afternoon' }],
        2: [{ id: 'p3', time: '08:00', text: 'Magic Kingdom, rope drop' }, { id: 'p4', time: '', text: 'Grandparents arrive in the afternoon' }],
        3: [{ id: 'p5', time: '09:00', text: 'EPCOT' }],
        4: [{ id: 'p7', time: '10:30', text: 'Hollywood Studios' }],
        5: [{ id: 'p8', time: '', text: 'Rest day, the rest of the family arrives' }],
        6: [{ id: 'p9', time: '08:30', text: 'Animal Kingdom' }],
        7: [{ id: 'p10', time: '', text: 'Magic Kingdom with everyone' }],
        8: [{ id: 'p11', time: '', text: 'Disney Springs and souvenirs' }],
        9: [{ id: 'p12', time: '11:00', text: 'Check out, return the car by 2 pm' }]
      },
      packing: packingFor('park')
    };
  }


  /* ---------- the client journey ---------- */
  const STAGES = [
    { k: 'intake', label: 'Questionnaire', short: 'Questionnaire' },
    { k: 'destinations', label: 'Destination options', short: 'Destinations' },
    { k: 'proposal', label: 'Proposal', short: 'Proposal' },
    { k: 'experiences', label: 'Experience menu', short: 'Experiences' },
    { k: 'trip', label: 'Your trip', short: 'Your trip' }
  ];
  const PLATFORMS = {
    disney: { name: 'Disney', next: 'I’ll lock in your Disney reservation and send your confirmation. No extra forms needed.' },
    luxury: { name: 'Luxury hotels', next: 'I’ll reconfirm availability and final terms. You’ll then receive a secure booking form by email to sign and authorize your card.' },
    other: { name: 'Other', next: 'I’ll reconfirm availability and final terms. You’ll then receive a secure booking form by email to sign and authorize your card.' }
  };
  const money = n => (n == null || n === '' || isNaN(n)) ? '' : '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });

  /* Nicole's questionnaire (from her Word version). type: text | area | one | many */
  const QUESTIONS = [
    { s: '01', title: 'Let’s get acquainted', q: [
      { id: 'name', t: 'text', label: 'Primary traveler’s name', req: 1 },
      { id: 'email', t: 'text', label: 'Email address', kind: 'email', req: 1 },
      { id: 'phone', t: 'text', label: 'Phone number', kind: 'tel' },
      { id: 'contact', t: 'one', label: 'Preferred communication method', o: ['Email', 'Phone', 'Text'] },
      { id: 'advisorBefore', t: 'one', label: 'Have you worked with a travel advisor before?', o: ['Yes', 'No'] }] },
    { s: '02', title: 'Your upcoming getaway', q: [
      { id: 'dest', t: 'text', label: 'Destination', hint: 'Not sure yet? Tell us what you’re dreaming of.' },
      { id: 'dates', t: 'text', label: 'Preferred travel dates' },
      { id: 'nights', t: 'text', label: 'Preferred number of nights' },
      { id: 'from', t: 'text', label: 'Departure city / airport' },
      { id: 'adults', t: 'text', label: 'Number of adults (18+)', kind: 'number' },
      { id: 'kids', t: 'text', label: 'Number of children and their ages at travel' },
      { id: 'flex', t: 'one', label: 'Are your dates flexible?', o: ['Yes, a few days', 'Yes, a week or more', 'No, dates are firm'] },
      { id: 'occasion', t: 'one', label: 'What is the occasion?', o: ['Family vacation', 'Romantic getaway', 'Anniversary', 'Honeymoon', 'Birthday / celebration', 'Friends’ getaway', 'Just because', 'Other'] }] },
    { s: '03', title: 'Your travel style', q: [
      { id: 'style', t: 'many', label: 'Describe your ideal vacation', o: ['Relaxed & unhurried', 'Luxury & indulgence', 'Adventure & exploration', 'Culture & history', 'Food & culinary experiences', 'Family-friendly fun', 'Wellness & rejuvenation', 'A little of everything'] },
      { id: 'structure', t: 'one', label: 'How much structure do you prefer?', o: ['Thoughtfully planned itinerary', 'Mix of activities and free time', 'Flexible and spontaneous'] },
      { id: 'matters', t: 'many', max: 3, label: 'What matters most? (choose your top three)', o: ['Exceptional accommodations', 'Beautiful beaches / scenery', 'Outstanding dining', 'Unique local experiences', 'Relaxation & privacy', 'Family-friendly amenities', 'Convenience & ease', 'Value for money', 'Adventure & activities'] }] },
    { s: '04', title: 'Accommodations & comfort', q: [
      { id: 'stayType', t: 'many', label: 'Preferred accommodation type', o: ['Luxury resort', 'Boutique hotel', 'All-inclusive resort', 'Private villa / rental', 'Family-friendly resort', 'Open to recommendations'] },
      { id: 'amenities', t: 'many', label: 'Important amenities', o: ['Beachfront location', 'Ocean view', 'Swimming pool', 'Kids’ club / activities', 'Spa / wellness', 'Fitness center', 'On-site dining', 'Walkable dining / shops', 'Private outdoor space', 'Connecting rooms / suites', 'Adults-only atmosphere', 'Other'] },
      { id: 'rooms', t: 'many', label: 'Preferred room configuration', o: ['Standard room', 'Suite', 'Multiple rooms', 'Connecting rooms', 'Villa / residence', 'Open to recommendations'] },
      { id: 'roomNotes', t: 'area', label: 'Specific accommodation needs or preferences' }] },
    { s: '05', title: 'Experiences & activities', q: [
      { id: 'experiences', t: 'many', label: 'Which experiences appeal to you?', o: ['Beach & pool days', 'Snorkeling / water sports', 'Boat excursions', 'Guided tours', 'Cultural experiences', 'Hiking / outdoor adventure', 'Shopping / local markets', 'Fine dining', 'Family activities', 'Spa treatments', 'Golf / sports', 'Private experiences'] },
      { id: 'mustDo', t: 'area', label: 'Must-do experiences' },
      { id: 'avoidExp', t: 'area', label: 'Experiences you would rather avoid' }] },
    { s: '06', title: 'Dining preferences', q: [
      { id: 'dining', t: 'one', label: 'Your preferred dining style', o: ['Casual & relaxed', 'Authentic local cuisine', 'Fine dining', 'Family-friendly dining', 'A mix of everything'] },
      { id: 'diet', t: 'area', label: 'Any dietary restrictions, allergies, or dining requirements?' }] },
    { s: '07', title: 'Your travel investment', q: [
      { id: 'budget', t: 'one', label: 'Anticipated total trip budget', o: ['Under $3,000', '$3,000–$5,000', '$5,000–$8,000', '$8,000–$12,000', '$12,000–$20,000', '$20,000+', 'Flexible for the right experience'] },
      { id: 'airIncluded', t: 'one', label: 'Does this include airfare?', o: ['Yes', 'No', 'Undecided'] },
      { id: 'priority', t: 'one', label: 'Your main budget priority', o: ['Stay within a set budget', 'Best overall value', 'Comfort & quality', 'Exceptional experience'] }] },
    { s: '08', title: 'The little details', q: [
      { id: 'access', t: 'area', label: 'Accessibility or mobility considerations' },
      { id: 'surprise', t: 'area', label: 'Special occasions or surprises to arrange' },
      { id: 'loved', t: 'area', label: 'Something you loved on a previous trip' },
      { id: 'avoid', t: 'area', label: 'Something you would prefer to avoid' }] },
    { s: '09', title: 'One last question', q: [
      { id: 'exactly', t: 'area', label: 'When you return home, what would make you say, “That was exactly the vacation we needed”?' }] }
  ];

  /* sample content for the preview (all prices are placeholders) */
  function sampleJourney() {
    return {
      destinations: { intro: 'A few beautiful possibilities, each chosen with your family in mind. Take a look and tell me which one feels right.', items: [
        { id: 'd1', name: 'Walt Disney World, Florida', photo: '', text: 'Four theme parks, resorts at every level and easy flights from Newark. The classic, with room for grandparents and little ones alike.', fits: 'Character magic • Short flight • Something for every age' },
        { id: 'd2', name: 'Disneyland, California', photo: '', text: 'Two parks side by side and walkable hotels, so less time in transit and more time together.', fits: 'Walkable • Easier pace • Great for a shorter trip' },
        { id: 'd3', name: 'Disney Cruise Line, Caribbean', photo: '', text: 'Unpack once and wake up somewhere new, with Disney entertainment on board and quiet island days.', fits: 'All in one place • Beach days • Adults-only spaces' }] },
      proposal: { title: 'Walt Disney World', quote: 'The best journeys leave room for discovery.', vision: 'A nine-day family celebration where the kids get every bit of magic, the grandparents get comfortable rooms and an easier pace, and everyone gets time together by the pool.',
        glance: [['Destination', 'Walt Disney World, Orlando'], ['Travel window', 'Nine days, dates flexible by a few days'], ['Travel party', '4 adults, 2 grandparents, 2 children'], ['Accommodations', 'Connecting rooms or a family suite'], ['Priorities', 'Character dining, pools, easy days'], ['Investment guide', 'About $8,000–$12,000 before airfare']],
        note: 'All three stays work beautifully. I narrowed it down to the ones with the easiest transportation and real space for a family your size.',
        options: [
          { id: 'o1', name: 'Disney’s Art of Animation Resort', dest: 'Walt Disney World', when: '9 nights', photo: '', tagline: 'Family suites with room to spread out, steps from the Skyliner.', rooms: 'Family suite, sleeps 6, two bathrooms', beach: 'Skyliner to EPCOT and Hollywood Studios', dining: 'Food court and quick service; table service at nearby resorts', included: 'Early park entry, free theme park transportation', tradeoff: 'Food options on site are casual only', total: '$9,840 (sample)', why: 'Two bathrooms and a kitchenette make mornings with kids so much easier.', booking: 'Deposit $200 at booking; final payment 30 days before arrival.', bestFor: 'Space and value', atmosphere: 'Bright and playful' },
          { id: 'o2', name: 'Disney’s Caribbean Beach Resort', dest: 'Walt Disney World', when: '9 nights', photo: '', tagline: 'Island-style resort with a pirate pool and quiet lakeside walks.', rooms: 'Two connecting preferred rooms', beach: 'Lake beach; Skyliner hub on site', dining: 'Sebastian’s Bistro table service plus food court', included: 'Early park entry, free theme park transportation', tradeoff: 'Large resort; some buildings are a walk from the lobby', total: '$11,260 (sample)', why: 'The calmer setting suits the grandparents, and the Skyliner station is right there.', booking: 'Deposit $200 at booking; final payment 30 days before arrival.', bestFor: 'Relaxed pace', atmosphere: 'Calm and tropical' },
          { id: 'o3', name: 'Disney’s Polynesian Village Resort', dest: 'Walt Disney World', when: '9 nights', photo: '', tagline: 'Monorail access to Magic Kingdom and fireworks views from the beach.', rooms: 'Two connecting deluxe rooms', beach: 'White-sand beach; monorail to Magic Kingdom', dining: 'Ohana, Kona Cafe and quick service on site', included: 'Early park entry, extended evening hours', tradeoff: 'The highest price of the three', total: '$18,900 (sample)', why: 'If this trip is the big celebration, nothing beats walking to the monorail.', booking: 'Deposit $200 at booking; final payment 30 days before arrival.', bestFor: 'The splurge', atmosphere: 'Classic and lush' }],
        topPick: 'o1', recommendation: 'Art of Animation gives your family the most space for the money, with the Skyliner making EPCOT and Hollywood Studios easy for everyone.', platform: 'disney', nextSteps: '', validUntil: '' },
      experiences: { title: 'Your Escape, Your Way', intro: 'A collection to browse, enjoy and choose from, not a schedule to fill. Tap anything that delights you and I’ll take care of the rest. (Sample prices.)', sections: [
        { id: 's1', title: 'At the Table', subtitle: 'Character dining and celebration meals.', items: [
          { id: 'e1', kind: 'pick', name: 'Character breakfast', desc: 'Breakfast with favorite characters visiting every table.', price: 49, unit: 'person', variants: [], locations: ['Chef Mickey’s', 'Topolino’s Terrace', '1900 Park Fare'], note: 'Reservations open 60 days before arrival.', tags: '', link: '' },
          { id: 'e2', kind: 'pick', name: 'Fireworks dessert party', desc: 'Reserved viewing and a dessert buffet for the nighttime show.', price: 119, unit: 'person', variants: [], locations: [], note: '', tags: 'nuts, peanut, dairy', link: '' },
          { id: 'e3', kind: 'info', name: 'Quick-service dining', desc: 'Mobile order in the Disney app saves lines at lunch.', note: '', link: '' }] },
        { id: 's2', title: 'Make it Magical', subtitle: 'Little extras the kids will remember.', items: [
          { id: 'e4', kind: 'pick', name: 'Bibbidi Bobbidi Boutique', desc: 'A royal makeover with hair, makeup and a keepsake.', price: 0, unit: 'person', variants: [{ label: 'Crown package', price: 135 }, { label: 'Castle package', price: 450 }], locations: [], note: '', tags: '', link: '' },
          { id: 'e5', kind: 'pick', name: 'Lightning Lane Multi Pass', desc: 'Skip the regular line for three rides a day.', price: 29, unit: 'person', variants: [], locations: [], note: 'Price changes by date and park.', tags: '', link: '' }] },
        { id: 's3', title: 'Arrivals & Departures', subtitle: 'Getting there easily.', items: [
          { id: 'e6', kind: 'pick', name: 'Private airport transfer', desc: 'A driver meets you at baggage claim with car seats ready.', price: 0, unit: 'group', variants: [{ label: 'SUV, up to 6', price: 180 }, { label: 'Van, up to 10', price: 240 }], locations: [], note: 'Round trip.', tags: '', link: '' }] }] }
    };
  }

  async function api(body) {
    if (!C.API_URL) throw new Error('No API set');
    const r = await fetch(C.API_URL, { method: 'POST', body: JSON.stringify(body) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'Something went wrong');
    return j;
  }
  async function apiGet(params) {
    const r = await fetch(C.API_URL + '?' + new URLSearchParams(params));
    return r.json();
  }
  const ls = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  window.AW = { STAGES, PLATFORMS, QUESTIONS, money, sampleJourney, THEMES, applyTheme, C, uid, esc, num, parseD, iso, dayDate, fmt, t12, byTime, KINDS, TEMPLATES, packingFor, BTYPES, blankTrip, sampleTrip, api, apiGet, ls };
})();
