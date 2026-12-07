import { C } from '../theme'

// ─────────────────────────────────────────────────────────────────────────────
// The Garage: ten motorcycle *types* (generic families, not real models).
//
// Every bike is the same parametric machine with different numbers, so switching
// type morphs one bike into the other. Units are scene units (1 u ≈ 0.6 m).
// Side view: +z is forward, +y is up, the ground is y = 0.
// ─────────────────────────────────────────────────────────────────────────────

/** Shape parameters every bike shares. Discrete features are 0..1 weights so they can grow/shrink. */
export const BASE = {
  rf: 0.62, // front wheel radius
  rr: 0.64, // rear wheel radius
  tf: 0.24, // front tyre width
  tr: 0.3, // rear tyre width
  wb: 2.35, // wheelbase
  rake: 25, // degrees
  headY: 1.6, // top of the fork / steering head height
  seatY: 1.35,
  seatZ: -0.4,
  seatLen: 0.75,
  barUp: 0.2, // handlebar grip height above the steering head
  barBack: 0.15, // grips pulled back from the head
  barW: 0.62, // half width
  pegY: 0.62,
  pegZ: -0.45,
  lean: 0.35, // rider torso lean forward (rad); negative leans back
  stand: 0, // 1 = standing on the pegs
  tankLen: 0.9,
  tankH: 0.46,
  tail: 0.15, // tail kick-up
  tailLen: 0.6,
  fairing: 0,
  screen: 0, // windscreen height 0..1
  luggage: 0,
  topbox: 0,
  knobby: 0,
  highFender: 0,
  step: 0, // scooter step-through floor + leg shield
  lamp: 1, // round headlight
  grab: 0, // pillion grab rail
  // engine weights (exactly one is ~1)
  eFour: 0,
  eTwin: 0,
  eVtwin: 0,
  eSingle: 0,
  eScoot: 0,
  eElec: 0,
  exZ: -0.6, // exhaust tip
  exY: 0.62,
  exLen: 0.55, // silencer length
  exhaust: 1, // 0 = none (electric)
}

const B = (p) => ({ ...BASE, ...p })

/** Shared feature ids (the clickable parts in the Garage). */
export const FEATURES = [
  { id: 'rider', name: 'Riding position', color: C.blue },
  { id: 'bars', name: 'Handlebars', color: C.steel },
  { id: 'engine', name: 'Engine', color: C.steelDark },
  { id: 'wheels', name: 'Wheels & tyres', color: C.rubber },
  { id: 'body', name: 'Bodywork', color: C.red },
  { id: 'seat', name: 'Seat & suspension', color: C.charcoal },
]

export const SCORES = [
  ['speed', 'Speed'],
  ['comfort', 'Comfort'],
  ['offroad', 'Off-road'],
  ['city', 'City'],
  ['touring', 'Long trips'],
  ['economy', 'Economy'],
  ['beginner', 'Beginner-friendly'],
]

export const BIKES = [
  {
    id: 'commuter',
    name: 'Commuter',
    tagline: 'Simple, frugal, everywhere',
    accent: C.blue,
    paint: C.blue,
    trim: C.charcoal,
    scene: 'city',
    props: ['tea', 'signal'],
    shape: B({
      rf: 0.6, rr: 0.6, tf: 0.17, tr: 0.2, wb: 2.2, rake: 26, headY: 1.5,
      seatY: 1.3, seatZ: -0.45, seatLen: 1.0, barUp: 0.26, barBack: 0.25, barW: 0.6,
      pegY: 0.55, pegZ: -0.1, lean: 0.05, tankLen: 0.75, tankH: 0.42, tail: 0.05, tailLen: 0.55,
      eSingle: 1, exZ: -1.0, exY: 0.5, exLen: 0.7, grab: 1,
    }),
    specs: { wheelbase: 1260, seat: 790, weight: 125, power: '8–15 hp', engine: '100–160 cc single' },
    scores: { speed: 1, comfort: 3, offroad: 2, city: 5, touring: 2, economy: 5, beginner: 5 },
    intro:
      'The commuter is the most common motorcycle on Earth. A small single-cylinder engine, an upright seat for two and thin tyres make it cheap to buy, cheap to run and easy to ride in traffic.',
    good: ['60–80 km per litre', 'Light and easy to park', 'Comfortable for two on short trips', 'Very cheap to maintain'],
    bad: ['Runs out of breath on highways', 'Basic brakes and suspension'],
    who: 'Daily riders, students, delivery riders and anyone learning.',
    fact: 'Bikes in this class make up most of the roughly 60 million motorcycles sold worldwide each year.',
    features: {
      rider: ['Sit-up straight', 'Upright posture with your feet under your hips. Your weight sits on the seat, not your wrists, so an hour in traffic is easy.'],
      bars: ['Wide, tall and swept back', 'Tall bars give lots of leverage at walking pace, which makes U-turns and filtering through traffic easy.'],
      engine: ['Small air-cooled single', 'One cylinder, 100–160 cc, cooled by fins and air. Few parts means it is cheap to build, simple to fix and sips fuel.'],
      wheels: ['Thin 17–18" tyres', 'Narrow tyres roll easily (good for economy) and steer lightly, but they have less grip for hard braking or cornering.'],
      body: ['Minimal panels', 'Just a tank, side covers and a chain guard to keep your clothes clean. Less plastic means less to crack in a fall.'],
      seat: ['Long, flat dual seat', 'Room for a passenger, with a grab rail behind. Simple twin rear shocks are soft and cheap.'],
    },
  },
  {
    id: 'sport',
    name: 'Sport',
    tagline: 'Built for the track',
    accent: C.red,
    paint: C.red,
    trim: C.white,
    scene: 'track',
    props: ['cones', 'flag'],
    shape: B({
      rf: 0.6, rr: 0.62, tf: 0.22, tr: 0.36, wb: 2.28, rake: 23.5, headY: 1.58,
      seatY: 1.4, seatZ: -0.42, seatLen: 0.55, barUp: -0.04, barBack: 0.05, barW: 0.42,
      pegY: 0.78, pegZ: -0.62, lean: 0.95, tankLen: 0.85, tankH: 0.5, tail: 0.38, tailLen: 0.7,
      fairing: 1, screen: 0.45, lamp: 0, eFour: 1, exZ: -0.45, exY: 0.5, exLen: 0.42,
    }),
    specs: { wheelbase: 1400, seat: 830, weight: 200, power: '120–210 hp', engine: '600–1000 cc inline-four' },
    scores: { speed: 5, comfort: 1, offroad: 0, city: 2, touring: 2, economy: 2, beginner: 1 },
    intro:
      'A sport bike is a race bike with lights. Everything is about speed and cornering: a full fairing to slip through the air, a high-revving engine, and a crouched riding position that puts weight on the front tyre.',
    good: ['Huge power and grip', 'Razor-sharp steering', 'Best brakes and suspension'],
    bad: ['Hard on wrists and back', 'Expensive tyres and insurance', 'Uncomfortable for a passenger'],
    who: 'Experienced riders who love fast roads and track days.',
    fact: 'Leaning 55° at the track is only possible because the footpegs are set high and back, so they don\'t scrape the ground.',
    features: {
      rider: ['Tucked race crouch', 'Chest low over the tank, knees bent tight. It cuts wind drag at speed and loads the front tyre for grip, but it is tiring in traffic.'],
      bars: ['Low clip-ons', 'The grips clamp straight onto the fork legs, below the top of the forks. Low and narrow, for precise steering at speed.'],
      engine: ['High-revving inline-four', 'Four small cylinders in a row can spin past 14,000 rpm. Power arrives with a scream near the top of the rev range.'],
      wheels: ['Wide, sticky 17" radials', 'A fat 190 mm rear tyre puts big power down. The soft rubber grips hard when warm and wears out fast.'],
      body: ['Full fairing', 'Wraps the engine and frame to cut drag, with a small screen you tuck behind. Ducts feed cool air to the radiator and the airbox.'],
      seat: ['Tiny high seat', 'Firm, high seat with a kicked-up tail. Fully adjustable suspension that is stiff for control.'],
    },
  },
  {
    id: 'naked',
    name: 'Naked',
    tagline: 'Sport bike, no costume',
    accent: C.orange,
    paint: C.orange,
    trim: C.charcoal,
    scene: 'city',
    props: ['cones', 'hydrant'],
    shape: B({
      rf: 0.6, rr: 0.62, tf: 0.22, tr: 0.34, wb: 2.3, rake: 24.5, headY: 1.6,
      seatY: 1.38, seatZ: -0.42, seatLen: 0.65, barUp: 0.18, barBack: 0.12, barW: 0.62,
      pegY: 0.68, pegZ: -0.5, lean: 0.4, tankLen: 0.9, tankH: 0.52, tail: 0.3, tailLen: 0.6,
      eFour: 1, exZ: -0.4, exY: 0.48, exLen: 0.38,
    }),
    specs: { wheelbase: 1420, seat: 815, weight: 190, power: '70–180 hp', engine: '300–1000 cc four or twin' },
    scores: { speed: 4, comfort: 3, offroad: 0, city: 4, touring: 2, economy: 3, beginner: 3 },
    intro:
      'Take a sport bike, strip off the fairing and fit a wide handlebar: that\'s a naked (also called a streetfighter or roadster). You keep most of the performance but sit up, so it is far more fun in town.',
    good: ['Punchy and fun everywhere', 'Upright and agile in traffic', 'Engine and frame are on show'],
    bad: ['Wind blast above 110 km/h', 'Small fuel range on some models'],
    who: 'Riders who want sporty fun without the race-bike pain.',
    fact: 'Naked bikes are often tuned for mid-range torque rather than peak power, because that\'s what you use on real roads.',
    features: {
      rider: ['Slightly forward, mostly upright', 'A gentle lean puts a little weight on the front for feel, but your back and wrists stay relaxed.'],
      bars: ['Wide tubular bar', 'A wide bar gives leverage for quick direction changes and wheelies, if you\'re that kind of rider.'],
      engine: ['Retuned sport engine', 'Often the same engine as a sport bike, retuned for more pull in the mid-range and a little less at the top.'],
      wheels: ['Sporty 17" radials', 'Same wheel sizes as a sport bike, for the same sharp handling.'],
      body: ['No fairing', 'Only a small headlight and radiator shrouds. Light, cheaper to repair, and the engine is part of the look.'],
      seat: ['Sporty but roomier', 'Seat is lower and wider than a sport bike, and the pillion pad is actually usable.'],
    },
  },
  {
    id: 'cruiser',
    name: 'Cruiser',
    tagline: 'Low, long and laid back',
    accent: C.purple,
    paint: C.purple,
    trim: C.steel,
    scene: 'highway',
    props: ['cactus', 'sign'],
    shape: B({
      rf: 0.66, rr: 0.66, tf: 0.26, tr: 0.36, wb: 3.0, rake: 33, headY: 1.6,
      seatY: 1.05, seatZ: -0.6, seatLen: 0.65, barUp: 0.42, barBack: 0.42, barW: 0.7,
      pegY: 0.55, pegZ: 0.7, lean: -0.18, tankLen: 1.05, tankH: 0.5, tail: -0.05, tailLen: 0.65,
      eVtwin: 1, exZ: -1.55, exY: 0.46, exLen: 0.85,
    }),
    specs: { wheelbase: 1700, seat: 690, weight: 300, power: '50–100 hp', engine: '800–1900 cc V-twin' },
    scores: { speed: 2, comfort: 4, offroad: 0, city: 2, touring: 4, economy: 2, beginner: 4 },
    intro:
      'Cruisers are built for relaxed riding: a very low seat, feet stretched forward, and a big, slow-revving V-twin that thumps out torque from tickover. Long wheelbase and lazy steering make them rock-steady in a straight line.',
    good: ['Lowest seat of any type', 'Torque from idle; very relaxed', 'Stable on the highway'],
    bad: ['Heavy and slow to turn', 'Footpegs scrape in fast corners', 'Little suspension travel'],
    who: 'Shorter riders, highway cruisers and anyone who isn\'t in a hurry.',
    fact: 'With feet forward, a cruiser rider can\'t stand up over bumps, so the seat soaks up the hits. That\'s why cruiser seats are so thick.',
    features: {
      rider: ['Feet forward, leaning back', 'Forward controls and pulled-back bars put you in an armchair. Lovely on the highway, tiring on your spine over big bumps.'],
      bars: ['High, pulled-back bars', 'The grips come back to meet you, so your arms stay relaxed. Slow, heavy steering needs a firm push.'],
      engine: ['Big V-twin', 'Two big cylinders in a V. Slow rpm, huge pistons and loads of low-down torque, with the famous lumpy beat.'],
      wheels: ['Fat tyres, long wheelbase', 'A 3-metre-feeling wheelbase and a lazy 33° rake make it very stable, but reluctant to change direction.'],
      body: ['Teardrop tank, deep fenders', 'Style matters as much as function: chrome, a long tank and fenders that hug the wheels.'],
      seat: ['Low, scooped seat', 'Just 690 mm off the ground, so almost anyone can put both feet flat down. Short rear shocks keep it low.'],
    },
  },
  {
    id: 'touring',
    name: 'Touring',
    tagline: 'Cross a continent in comfort',
    accent: C.teal,
    paint: C.teal,
    trim: C.charcoal,
    scene: 'highway',
    props: ['sign', 'cactus'],
    shape: B({
      rf: 0.62, rr: 0.64, tf: 0.24, tr: 0.32, wb: 2.75, rake: 27, headY: 1.72,
      seatY: 1.32, seatZ: -0.55, seatLen: 1.0, barUp: 0.24, barBack: 0.3, barW: 0.62,
      pegY: 0.6, pegZ: -0.3, lean: 0.08, tankLen: 0.95, tankH: 0.55, tail: 0.12, tailLen: 0.7,
      fairing: 1, screen: 1, lamp: 0, luggage: 1, topbox: 1, eFour: 1, exZ: -1.2, exY: 0.48, exLen: 0.6, grab: 1,
    }),
    specs: { wheelbase: 1650, seat: 780, weight: 380, power: '100–160 hp', engine: '1200–1800 cc four or six' },
    scores: { speed: 3, comfort: 5, offroad: 0, city: 1, touring: 5, economy: 2, beginner: 2 },
    intro:
      'The touring bike is the luxury car of motorcycles. A big fairing and tall screen keep the wind off, hard luggage carries a week of clothes, and a smooth, big engine hauls two people and all their stuff all day.',
    good: ['Wind and weather protection', 'Big luggage, comfy pillion', 'Smooth for 800 km days'],
    bad: ['Very heavy at walking pace', 'Expensive', 'Hard to park and filter'],
    who: 'Long-distance riders and couples who travel together.',
    fact: 'Some touring bikes have a reverse gear because they\'re too heavy to push backwards out of a parking space.',
    features: {
      rider: ['Upright and relaxed', 'A neutral, upright seat that you can stay in for hours, with a backrest for the passenger.'],
      bars: ['Mid-height, pulled back', 'Comfortable bars sit behind the fairing so your hands stay out of the wind and rain.'],
      engine: ['Big, smooth multi-cylinder', 'Four or six cylinders make it silky smooth, with lots of torque to carry two people and luggage uphill.'],
      wheels: ['Long wheelbase', 'A long, heavy chassis is stable at high speed and with a full load.'],
      body: ['Big fairing + tall screen', 'The fairing pushes air around you. Often the screen is electrically adjustable for rain or sunshine.'],
      seat: ['Two-up comfort', 'Wide, thick seats, a backrest, hard panniers and a top box. Suspension can be adjusted for a full load.'],
    },
  },
  {
    id: 'adventure',
    name: 'Adventure',
    tagline: 'Tarmac, gravel, anywhere',
    accent: C.mustard,
    paint: C.mustard,
    trim: C.charcoal,
    scene: 'gravel',
    props: ['rocks', 'tent'],
    shape: B({
      rf: 0.76, rr: 0.68, tf: 0.2, tr: 0.3, wb: 2.6, rake: 26.5, headY: 2.0,
      seatY: 1.62, seatZ: -0.45, seatLen: 0.9, barUp: 0.3, barBack: 0.12, barW: 0.72,
      pegY: 0.8, pegZ: -0.3, lean: 0.12, tankLen: 1.0, tankH: 0.55, tail: 0.15, tailLen: 0.65,
      fairing: 0.35, screen: 0.75, lamp: 0, luggage: 1, knobby: 0.5, highFender: 1,
      eTwin: 1, exZ: -0.75, exY: 0.95, exLen: 0.45,
    }),
    specs: { wheelbase: 1560, seat: 860, weight: 240, power: '70–150 hp', engine: '700–1300 cc twin' },
    scores: { speed: 3, comfort: 4, offroad: 3, city: 3, touring: 5, economy: 3, beginner: 2 },
    intro:
      'Adventure bikes are built to go round the world. Long-travel suspension and a big front wheel roll over broken roads and gravel, while a screen, luggage and a big tank make long days easy.',
    good: ['Goes on almost any road', 'Long suspension soaks up potholes', 'Great view over traffic'],
    bad: ['Tall seat is hard for shorter riders', 'Heavy if you drop it off-road'],
    who: 'Travellers, explorers and riders on bad roads.',
    fact: 'The 21-inch front wheel rolls over rocks and ruts more easily than a 17-inch, because a bigger wheel meets bumps at a shallower angle.',
    features: {
      rider: ['Upright, ready to stand', 'You sit tall, and the pegs, bars and tank are shaped so you can stand up on rough ground. Standing lowers the centre of gravity.'],
      bars: ['Wide, tall bar', 'Width gives leverage to steer through sand and gravel; height makes standing up comfortable. Hand guards protect your fingers.'],
      engine: ['Torquey twin', 'Two cylinders with strong low-down torque so you can crawl up rough tracks without stalling.'],
      wheels: ['21" front, dual-sport tyres', 'Bigger front wheel and chunky tread grip on dirt, and still work fine on tarmac.'],
      body: ['Beak fender + tall screen', 'A high "beak" fender clears mud. A tall screen and hand guards keep off the wind.'],
      seat: ['Tall, long-travel', 'Around 200 mm of suspension travel, so the seat is high. Ground clearance clears rocks.'],
    },
  },
  {
    id: 'dirt',
    name: 'Dirt / Motocross',
    tagline: 'Light, tall and airborne',
    accent: C.green,
    paint: C.green,
    trim: C.white,
    scene: 'dirt',
    props: ['tyres', 'flag'],
    shape: B({
      rf: 0.8, rr: 0.74, tf: 0.16, tr: 0.24, wb: 2.42, rake: 27, headY: 2.08,
      seatY: 1.68, seatZ: -0.15, seatLen: 1.15, barUp: 0.24, barBack: 0.08, barW: 0.66,
      pegY: 0.9, pegZ: -0.28, lean: 0.5, stand: 1, tankLen: 0.6, tankH: 0.38, tail: 0.35, tailLen: 0.6,
      lamp: 0, knobby: 1, highFender: 1, eSingle: 1, exZ: -0.95, exY: 1.25, exLen: 0.5,
    }),
    specs: { wheelbase: 1480, seat: 950, weight: 105, power: '25–60 hp', engine: '125–450 cc single' },
    scores: { speed: 2, comfort: 1, offroad: 5, city: 1, touring: 0, economy: 3, beginner: 3 },
    intro:
      'Dirt bikes are stripped to the bone: a single-cylinder engine, huge suspension travel, knobby tyres and almost nothing else. They are so light you can lift them, and they land jumps that would break a road bike.',
    good: ['Super light and tough', '300 mm of suspension travel', 'Grip in mud, sand and ruts'],
    bad: ['Very tall seat', 'Usually not road legal', 'Uncomfortable seat for long rides'],
    who: 'Off-road and motocross riders, and anyone learning bike control.',
    fact: 'Motocross riders stand on the pegs, so the bike can move freely beneath them. Their legs work as extra suspension.',
    features: {
      rider: ['Standing on the pegs', 'Most of the time you stand, knees bent, so the bike can pitch and move underneath you while your body stays steady.'],
      bars: ['Tall, wide bar', 'High enough to steer while standing, wide for leverage in ruts.'],
      engine: ['Light single', 'One cylinder is light and narrow and has instant throttle response. Top-end rebuilds are part of the hobby.'],
      wheels: ['21" / 18" knobby tyres', 'The knobs dig into soft dirt like cleats on a football boot. On tarmac they squirm and wear out fast.'],
      body: ['Plastic + high fenders', 'Bendy plastic panels survive crashes; high fenders stop mud clogging the wheels.'],
      seat: ['Long, flat seat', 'Runs right up onto the tank so you can slide forward for turns and back for climbs. Huge suspension travel makes it tall.'],
    },
  },
  {
    id: 'scooter',
    name: 'Scooter',
    tagline: 'Step through and go',
    accent: C.sky,
    paint: C.sky,
    trim: C.white,
    scene: 'city',
    props: ['signal', 'tea'],
    shape: B({
      rf: 0.44, rr: 0.44, tf: 0.22, tr: 0.24, wb: 2.15, rake: 28, headY: 1.58,
      seatY: 1.28, seatZ: -0.45, seatLen: 0.95, barUp: 0.26, barBack: 0.12, barW: 0.52,
      pegY: 0.5, pegZ: 0.25, lean: -0.02, tankLen: 0.0, tankH: 0.0, tail: 0.08, tailLen: 0.75,
      step: 1, lamp: 0, eScoot: 1, exZ: -0.95, exY: 0.42, exLen: 0.45, grab: 1,
    }),
    specs: { wheelbase: 1290, seat: 770, weight: 110, power: '6–15 hp', engine: '110–160 cc single, CVT' },
    scores: { speed: 1, comfort: 3, offroad: 0, city: 5, touring: 1, economy: 5, beginner: 5 },
    intro:
      'A scooter has a step-through frame, small wheels and an automatic gearbox. You just twist and go: no clutch, no gear lever. Bodywork keeps your legs clean, and there\'s storage under the seat.',
    good: ['Twist-and-go automatic', 'Storage under the seat', 'Body panels keep you clean'],
    bad: ['Small wheels hate potholes', 'Slow on open roads', 'Engine weight sits at the back wheel'],
    who: 'City riders who want easy, practical transport.',
    fact: 'A scooter\'s engine, gearbox and rear wheel are one unit that swings up and down with the suspension, which is why it is called a "unit swing".',
    features: {
      rider: ['Sit-up, feet flat', 'Your feet sit forward on a flat floor instead of pegs, like sitting in a chair.'],
      bars: ['Covered bar', 'The handlebar is wrapped in a plastic cover with the speedo and lights built in. Brake levers on both sides: no foot pedals.'],
      engine: ['Unit-swing + CVT', 'The engine and a belt-driven automatic (CVT) gearbox swing with the rear wheel. The CVT keeps the engine at its best rpm automatically.'],
      wheels: ['Small 10–14" wheels', 'Small wheels make it compact and quick to turn, but they drop into potholes more.'],
      body: ['Step-through + leg shield', 'No tank between your knees, just a floor. The leg shield blocks rain and road spray.'],
      seat: ['Storage under the seat', 'The fuel tank sits under the floor, freeing space for a helmet under the seat.'],
    },
  },
  {
    id: 'cafe',
    name: 'Café Racer',
    tagline: 'Retro speed, ton-up style',
    accent: C.brown,
    paint: C.brown,
    trim: C.mustard,
    scene: 'city',
    props: ['cafe', 'hydrant'],
    shape: B({
      rf: 0.64, rr: 0.64, tf: 0.2, tr: 0.27, wb: 2.32, rake: 25, headY: 1.55,
      seatY: 1.33, seatZ: -0.5, seatLen: 0.5, barUp: -0.05, barBack: 0.04, barW: 0.45,
      pegY: 0.72, pegZ: -0.58, lean: 0.75, tankLen: 1.05, tankH: 0.46, tail: 0.18, tailLen: 0.5,
      eTwin: 1, exZ: -0.95, exY: 0.55, exLen: 0.6,
    }),
    specs: { wheelbase: 1420, seat: 800, weight: 200, power: '45–80 hp', engine: '650–1200 cc parallel twin' },
    scores: { speed: 3, comfort: 2, offroad: 0, city: 3, touring: 1, economy: 3, beginner: 3 },
    intro:
      'Café racers started in 1960s Britain, when riders stripped down standard bikes to race between cafés. Today the style lives on: a long tank, low clip-ons, a solo seat with a hump, and a round headlight.',
    good: ['Classic, head-turning looks', 'Light and simple', 'Sporty, connected feel'],
    bad: ['Crouched position aches in town', 'Solo seat: no passenger', 'Little wind protection'],
    who: 'Riders who love classic style with a sporty edge.',
    fact: '"Doing the ton" meant hitting 100 mph (161 km/h), the famous café-racer goal.',
    features: {
      rider: ['Sporty crouch', 'Low bars and rear-set pegs fold you forward like a 1960s racer. Cool, but your wrists feel it in traffic.'],
      bars: ['Clip-ons', 'Low bars clamped to the forks, the same idea as a modern sport bike.'],
      engine: ['Parallel twin', 'Two cylinders side by side: simple, torquey and full of character.'],
      wheels: ['Spoked-look 18" wheels', 'Classic wheel sizes with thin, grippy tyres.'],
      body: ['Long tank, round lamp', 'A long, slim tank with knee dents and a single round headlight. Almost no plastic.'],
      seat: ['Solo seat with hump', 'A one-person seat with a "hump" cowl behind you. It braces you under acceleration and looks fast.'],
    },
  },
  {
    id: 'electric',
    name: 'Electric',
    tagline: 'Silent torque, zero tailpipe',
    accent: C.mint,
    paint: C.mint,
    trim: C.charcoal,
    scene: 'city',
    props: ['charger', 'signal'],
    shape: B({
      rf: 0.6, rr: 0.62, tf: 0.22, tr: 0.32, wb: 2.32, rake: 25, headY: 1.58,
      seatY: 1.35, seatZ: -0.42, seatLen: 0.7, barUp: 0.18, barBack: 0.14, barW: 0.6,
      pegY: 0.66, pegZ: -0.45, lean: 0.3, tankLen: 0.85, tankH: 0.4, tail: 0.25, tailLen: 0.6,
      eElec: 1, exhaust: 0, exZ: -0.6, exY: 0.5, exLen: 0.01,
    }),
    specs: { wheelbase: 1440, seat: 800, weight: 220, power: '15–110 hp', engine: 'Motor + 5–20 kWh battery' },
    scores: { speed: 3, comfort: 3, offroad: 1, city: 5, touring: 1, economy: 5, beginner: 4 },
    intro:
      'An electric motorcycle swaps the engine, fuel tank and gearbox for a battery and a motor. Full torque arrives the instant you twist the throttle, there is no clutch or gears, and it costs very little per kilometre.',
    good: ['Instant torque, no gears', 'Silent and smooth', 'Very low running costs'],
    bad: ['Range limited by the battery', 'Charging takes time', 'Batteries are heavy and costly'],
    who: 'City riders who can charge at home or work.',
    fact: 'Electric bikes recover energy when you slow down: the motor works as a generator and charges the battery (regenerative braking).',
    features: {
      rider: ['Naked-bike posture', 'Most electric bikes use a relaxed, slightly forward naked-style position.'],
      bars: ['Wide bar, no clutch lever', 'There\'s no clutch and no gear lever. Many have a "ride mode" switch to choose between range and power.'],
      engine: ['Battery + motor', 'A big battery pack sits where the engine would be, and the motor drives the rear wheel. Few moving parts mean almost no servicing.'],
      wheels: ['17" road tyres', 'Standard road tyres. Instant torque can spin the rear, so traction control is common.'],
      body: ['"Tank" is storage', 'With no fuel, the tank shape is a cover (often with a storage cubby) and the battery is cooled by air or liquid.'],
      seat: ['Normal seat height', 'Battery weight sits low, which helps balance. No exhaust means no hot pipe near your leg.'],
    },
  },
]

export const getBike = (id) => BIKES.find((b) => b.id === id) || BIKES[0]

// ── "Which bike suits me?" quiz ──────────────────────────────────────────────
// Each answer adds points to some types. Highest total wins.
export const QUIZ = [
  {
    q: 'Where will you ride most?',
    a: [
      ['City traffic', { commuter: 3, scooter: 3, naked: 1, electric: 3 }],
      ['Open highways', { cruiser: 3, touring: 3, adventure: 1 }],
      ['Twisty roads & track days', { sport: 3, naked: 2, cafe: 2 }],
      ['Dirt tracks & bad roads', { dirt: 3, adventure: 3 }],
    ],
  },
  {
    q: 'How experienced are you?',
    a: [
      ['Brand new', { commuter: 2, scooter: 2, electric: 1, cruiser: 1 }],
      ['A couple of years', { naked: 2, cafe: 1, adventure: 1, cruiser: 1, electric: 1 }],
      ['Very experienced', { sport: 2, touring: 1, adventure: 1, dirt: 1 }],
    ],
  },
  {
    q: 'How tall are you?',
    a: [
      ['Under 165 cm', { cruiser: 2, scooter: 2, commuter: 1 }],
      ['165–180 cm', { naked: 1, cafe: 1, electric: 1, commuter: 1, sport: 1, touring: 1 }],
      ['Over 180 cm', { adventure: 2, dirt: 2, touring: 1 }],
    ],
  },
  {
    q: 'Will you carry a passenger or luggage?',
    a: [
      ['Often', { touring: 3, commuter: 2, adventure: 2, scooter: 1 }],
      ['Sometimes', { cruiser: 1, naked: 1, electric: 1 }],
      ['Never, it\'s all about me', { sport: 2, cafe: 2, dirt: 2 }],
    ],
  },
  {
    q: 'What matters most?',
    a: [
      ['Low running cost', { commuter: 3, scooter: 2, electric: 3 }],
      ['Comfort', { touring: 3, cruiser: 2, adventure: 1 }],
      ['Thrills', { sport: 3, naked: 2, dirt: 2 }],
      ['Style', { cafe: 3, cruiser: 2 }],
    ],
  },
]

export function quizResult(answers) {
  const score = Object.fromEntries(BIKES.map((b) => [b.id, 0]))
  answers.forEach((ai, qi) => {
    const pts = QUIZ[qi]?.a[ai]?.[1] || {}
    for (const [k, v] of Object.entries(pts)) score[k] += v
  })
  return Object.entries(score).sort((a, b) => b[1] - a[1])[0][0]
}
