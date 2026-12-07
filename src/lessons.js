import { C, FLOW } from './theme'
import { fmt } from './sim/util'

/**
 * All lesson content lives here. Each lesson names its 3D scene (src/scenes/) and
 * its 2D diagram (src/diagrams/); everything else is plain data.
 */

export const GROUPS = [
  { id: 'engine', label: 'Engine' },
  { id: 'drivetrain', label: 'Drivetrain' },
  { id: 'chassis', label: 'Chassis' },
]

const pct = (v) => `${Math.round(v * 100)}%`

export const LESSONS = [
  // ───────────────────────────────────────────── 01 · ENGINE
  {
    id: 'engine',
    number: '01',
    group: 'engine',
    title: 'Four-Stroke Engine',
    short: 'Four-Stroke',
    subtitle: 'Suck · squeeze · bang · blow',
    accent: C.red,
    scene: 'EngineScene',
    diagram: 'EngineDiagram',
    legend: [
      ['Air + fuel', FLOW.fuel],
      ['Exhaust', FLOW.exhaust],
      ['Oil', FLOW.oil],
      ['Force', FLOW.force],
    ],
    camera: { y: 3.0, zoom: 0.82, x: 0, z: 0 },
    intro:
      'Nearly every motorcycle engine turns fuel into motion with the same four-step routine. A piston slides up and down inside a cylinder, and for every two turns of the crankshaft it pulls in air and fuel, squeezes it, burns it and pushes the burnt gas out.',
    steps: [
      { title: 'Intake', body: 'The piston moves down and the intake valve opens. Fresh air and fuel are drawn into the cylinder.' },
      { title: 'Compression', body: 'Both valves close. The piston rises and squeezes the mixture to about a twelfth of its volume.' },
      { title: 'Power', body: 'The spark plug fires. Burning gas expands and drives the piston down. This is the only stroke that makes power.' },
      { title: 'Exhaust', body: 'The exhaust valve opens and the rising piston pushes the burnt gas out into the pipe.' },
    ],
    activeStep: (sim) => sim.stroke,
    experiments: [
      'Open the throttle and watch the rpm chip catch up. The spinning parts have inertia, so the engine takes a moment to speed up.',
      'Switch the ignition off. With no spark there is no power stroke, so the engine coasts to a stop.',
      'Turn on slow motion and follow one full cycle. The crank turns twice while the cams turn once.',
      'Select the spark plug, then open the Diagram tab to see exactly when it fires.',
    ],
    fact: 'At 6,000 rpm, a single-cylinder engine fires 50 times every second.',
    controls: [
      { id: 'throttle', type: 'slider', label: 'Throttle', min: 0, max: 1, step: 0.01, default: 0.25, format: pct },
      { id: 'ignition', type: 'switch', label: 'Ignition', default: true, hint: 'Spark on / off' },
      { id: 'slowmo', type: 'switch', label: 'Slow motion', default: false, hint: '5× slower' },
    ],
    parts: [
      {
        id: 'piston',
        label: 'PISTON',
        name: 'Piston',
        color: C.red,
        summary: 'Slides up and down in the cylinder, sealed by rings.',
        detail:
          'Burning gas can push on the piston crown at over 60 bar. On a 67 mm piston that is more than two tonnes of force. The rings seal the gas in above the piston and scrape oil off the cylinder wall below.',
      },
      {
        id: 'conrod',
        label: 'CON ROD',
        name: 'Connecting rod',
        color: C.mustard,
        summary: 'Links the piston to the crank, turning a straight push into rotation.',
        detail:
          'The small end pivots on the piston pin and the big end wraps around the crank pin. At 10,000 rpm the piston changes direction about 333 times a second, and the rod carries that load every time.',
      },
      {
        id: 'crankshaft',
        label: 'CRANKSHAFT',
        name: 'Crankshaft',
        color: C.steelDark,
        summary: 'Turns the up-and-down motion into spin. Counterweights balance the piston.',
        detail:
          'The offset crank pin sets the stroke: the piston travels twice the distance from the pin to the main shaft. The heavy webs act as counterweights and store energy, which carries the engine through the three strokes that make no power.',
      },
      {
        id: 'cylinder',
        label: 'CYLINDER',
        name: 'Cylinder & head',
        color: C.steel,
        summary: 'The bore the piston runs in. Cooling fins shed heat into the passing air.',
        detail:
          'Air-cooled engines use fins to spread heat into the airflow. Liquid-cooled engines have water jackets instead. The head on top forms the combustion chamber and carries the valves, spark plug and cams.',
      },
      {
        id: 'intake',
        label: 'INTAKE',
        name: 'Intake: throttle & valve',
        color: C.sky,
        summary: 'The throttle meters air, the injector adds fuel and the valve lets the mixture in.',
        detail:
          'Twisting the grip opens a butterfly valve in the throttle body, so more air reaches the cylinder. The fuel injection system adds just enough fuel for a clean burn, roughly 14.7 parts air to 1 part fuel by mass.',
      },
      {
        id: 'exhaust',
        label: 'EXHAUST',
        name: 'Exhaust valve & pipe',
        color: C.copper,
        summary: 'Opens near the end of the power stroke and lets burnt gas out to the silencer.',
        detail:
          'The exhaust valve opens slightly before the piston reaches the bottom, while there is still pressure left to push the gas out. The header pipe glows hot, and the silencer quietens the pressure pulses.',
      },
      {
        id: 'camshaft',
        label: 'CAMSHAFT',
        name: 'Camshafts & cam chain',
        color: C.purple,
        summary: 'Cam lobes push the valves open at exactly the right moment.',
        detail:
          'The cams turn at half crank speed, driven by a chain from a small sprocket on the crank to sprockets twice its size. Each lobe’s shape sets how far and for how long its valve opens.',
      },
      {
        id: 'spark',
        label: 'SPARK PLUG',
        name: 'Spark plug',
        color: C.white,
        summary: 'Fires a high-voltage spark just before the piston reaches the top.',
        detail:
          'The ignition coil sends roughly 20,000–40,000 volts across the plug gap. The spark fires a little before top dead centre because the flame needs time to spread, and peak pressure should arrive just after the top.',
      },
      {
        id: 'sump',
        label: 'OIL SUMP',
        name: 'Oil sump & pump',
        color: C.mustard,
        summary: 'Holds the oil. A pump sends it to the bearings, cams and cylinder wall.',
        detail:
          'Oil does three jobs: it keeps metal parts apart on a thin film, carries heat away and holds dirt until the filter catches it. Many bikes share the same oil with the gearbox and clutch.',
      },
    ],
    tips: [
      { title: 'Warm up gently', body: 'Ride off gently for the first few minutes instead of revving a cold engine on the stand. Warm oil flows freely and protects better.' },
      { title: 'Stay in the sweet spot', body: 'Lugging the engine at very low rpm in a high gear strains it. Change down so it pulls smoothly without labouring.' },
      { title: 'Respect the redline', body: 'Above the redline, the valves and pistons are pushed past their design limits. The rev limiter is a safety net, not a target.' },
      { title: 'Use engine braking', body: 'Rolling off closes the throttle, and the engine’s pumping work slows the bike. Change down smoothly to use it into corners.' },
      { title: 'Check your oil', body: 'Check the level on level ground as your manual describes, and change the oil on schedule. It is the cheapest engine protection there is.' },
    ],
  },

  // ───────────────────────────────────────────── 02 · FUEL INJECTION
  {
    id: 'fuel',
    number: '02',
    group: 'engine',
    title: 'Fuel Injection',
    short: 'Fuel Injection',
    subtitle: 'Sense · calculate · spray',
    accent: C.mustard,
    scene: 'FuelScene',
    diagram: 'FuelDiagram',
    legend: [
      ['Fuel', FLOW.fuel],
      ['Air', '#7CC4E8'],
      ['Sensor signal', FLOW.signal],
      ['Exhaust', FLOW.exhaust],
    ],
    camera: { y: 2.6, zoom: 0.95, x: 0, z: 0 },
    intro:
      'Twisting the throttle doesn’t add fuel directly. It opens a valve that lets in more air. The ECU (engine computer) measures that air, then fires the injector for just long enough to add the right amount of fuel.',
    steps: [
      { title: 'Measure the air', body: 'Throttle-position and manifold-pressure (MAP) sensors tell the ECU how much air is heading into the engine.' },
      { title: 'Calculate the fuel', body: 'The ECU looks up the pulse width: how many milliseconds to hold the injector open on this cycle.' },
      { title: 'Spray', body: 'Fuel at about 3 bar sprays from the injector as a fine mist onto the back of the intake valve.' },
      { title: 'Check the result', body: 'An oxygen sensor in the exhaust reports whether the mixture burned rich or lean, and the ECU corrects the next squirt.' },
    ],
    activeStep: (sim) => (sim.spraying ? 2 : Math.floor(sim.phase * 2) % 2 ? 3 : 0),
    experiments: [
      'Open the throttle and watch the injector pulses in the Diagram tab get longer.',
      'Go to full throttle: the ECU deliberately runs slightly rich for maximum power.',
      'Switch to a cold engine and the mixture goes rich, like an old choke.',
      'Switch the fuel pump off. Pressure falls, the mixture runs lean and the engine dies.',
    ],
    fact: 'For a clean burn, petrol needs about 14.7 kg of air for every 1 kg of fuel. That’s roughly 10,000 litres of air per litre of fuel.',
    controls: [
      { id: 'throttle', type: 'slider', label: 'Throttle', min: 0, max: 1, step: 0.01, default: 0.2, format: pct },
      {
        id: 'temp',
        type: 'segmented',
        label: 'Engine',
        default: 'warm',
        options: [
          { value: 'cold', label: 'Cold' },
          { value: 'warm', label: 'Warm' },
        ],
      },
      { id: 'pump', type: 'switch', label: 'Fuel pump', default: true, hint: 'Cut it to starve the engine' },
    ],
    parts: [
      { id: 'grip', label: 'THROTTLE GRIP', name: 'Throttle grip', color: C.rubber, summary: 'Your right hand sets how far the throttle opens.', detail: 'On older bikes a cable pulls the throttle plate open. Ride-by-wire bikes read the grip with a sensor and let a motor move the plate, which makes riding modes and cruise control possible.' },
      { id: 'airbox', label: 'AIRBOX', name: 'Airbox & filter', color: C.sky, summary: 'Filters the air and calms its flow before the throttle body.', detail: 'A clogged filter starves the engine of air. The airbox is also shaped so the incoming pulses of air help fill the cylinder.' },
      { id: 'throttle', label: 'THROTTLE BODY', name: 'Throttle body', color: C.steel, summary: 'A butterfly plate that opens to let more air in.', detail: 'At idle the plate is almost closed and the engine pulls a strong vacuum behind it. At full throttle it lies flat and the air flows straight through.' },
      { id: 'injector', label: 'INJECTOR', name: 'Fuel injector', color: C.red, summary: 'An electrically opened nozzle that sprays a precise mist of fuel.', detail: 'Each squirt lasts roughly 1 to 10 milliseconds. Fuel pressure is held steady, so the time the injector stays open decides exactly how much fuel goes in.' },
      { id: 'tank', label: 'TANK & PUMP', name: 'Fuel tank & pump', color: C.red, summary: 'An electric pump in the tank keeps the fuel line at about 3 bar.', detail: 'You can hear it buzz for a second when you switch the ignition on, as it primes the line. A regulator keeps the pressure steady.' },
      { id: 'ecu', label: 'ECU', name: 'Engine control unit', color: C.charcoal, summary: 'The computer that decides the pulse width for every cycle.', detail: 'It reads the throttle angle, manifold pressure, engine speed, air and coolant temperature and the oxygen sensor, then uses calibrated fuel maps to pick the dose.' },
      { id: 'sensors', label: 'TPS + MAP', name: 'Throttle & pressure sensors', color: C.purple, summary: 'Report throttle angle and manifold vacuum to the ECU.', detail: 'Together they tell the ECU how much air the engine is breathing, which is the starting point for every fuel calculation.' },
      { id: 'o2', label: 'O₂ SENSOR', name: 'Oxygen (lambda) sensor', color: C.copper, summary: 'Sniffs the exhaust to report rich or lean.', detail: 'A narrow-band sensor gives a high voltage when the mixture is rich and a low one when it is lean. The ECU nudges the fuel up and down around the ideal ratio.' },
    ],
    tips: [
      { title: 'Smooth on the throttle', body: 'The injection reacts instantly, so jerky inputs become jerky power. Roll on smoothly, especially mid-corner.' },
      { title: 'Don’t run it dry', body: 'The pump is cooled by the fuel around it. Running the tank to empty again and again can shorten its life.' },
      { title: 'Use the right fuel', body: 'Use at least the octane rating in your manual. Lower-grade fuel can make the engine knock under load.' },
      { title: 'Change the air filter', body: 'A dirty filter chokes the engine. Check it more often on dusty roads.' },
      { title: 'Watch for warning lights', body: 'An engine-management light often means a sensor fault. The bike may run in a rough “limp” mode until it is fixed.' },
    ],
  },

  // ───────────────────────────────────────────── 03 · IGNITION & ELECTRICS
  {
    id: 'ignition',
    number: '03',
    group: 'engine',
    title: 'Ignition & Electrics',
    short: 'Ignition',
    subtitle: 'Generate · store · spark',
    accent: C.purple,
    scene: 'IgnitionScene',
    diagram: 'IgnitionDiagram',
    legend: [
      ['Charging', C.green],
      ['12 V supply', C.mustard],
      ['High voltage', C.purple],
      ['Trigger signal', C.sky],
    ],
    camera: { y: 2.4, zoom: 0.95, x: 0, z: 0 },
    intro:
      'A motorcycle makes its own electricity. Magnets on the spinning crank sweep past coils (the stator) to make current, the regulator/rectifier tidies it into 12–14 V, and the battery stores it. The ignition coil turns those 12 volts into tens of thousands for the spark.',
    steps: [
      { title: 'Generate', body: 'The rotor’s magnets spin past the stator windings and make alternating current.' },
      { title: 'Regulate & store', body: 'The regulator/rectifier converts it to steady DC, about 14 V, which charges the battery and runs the lights.' },
      { title: 'Charge the coil', body: 'Just before firing, the ECU lets current flow through the coil’s primary winding, building a magnetic field.' },
      { title: 'Spark', body: 'The ECU cuts that current. The field collapses and induces 20,000–40,000 V in the secondary winding, which jumps the plug gap.' },
    ],
    activeStep: (sim) => (sim.spark > 0.3 ? 3 : sim.coil > 0.02 ? 2 : sim.net > 0 ? 1 : 0),
    experiments: [
      'Raise the rpm and watch the spark timing advance: at higher speed the spark has to fire earlier.',
      'Turn the headlight on at idle. The battery goes from charging to draining.',
      'Flip the kill switch. The ECU stops firing the coil and the engine stops.',
      'Watch the coil trace in the Diagram tab: a slow ramp up, then a sudden collapse.',
    ],
    fact: 'The coil steps 12 volts up to around 30,000. Its secondary winding has thousands of turns of hair-thin wire.',
    controls: [
      { id: 'rpm', type: 'slider', label: 'Engine speed', min: 1000, max: 10000, step: 50, default: 3000, format: (v) => `${fmt(v)} rpm` },
      { id: 'headlight', type: 'switch', label: 'Headlight', default: true, hint: 'About 5 A of extra load' },
      { id: 'kill', type: 'switch', label: 'Kill switch', default: false, hint: 'Stops the spark' },
    ],
    parts: [
      { id: 'stator', label: 'STATOR', name: 'Stator & rotor', color: C.copper, summary: 'A spinning magnet rotor around fixed copper coils: the bike’s generator.', detail: 'Output rises with rpm. At idle with lots of accessories on, many bikes use more power than the stator can make.' },
      { id: 'regrec', label: 'REG/REC', name: 'Regulator / rectifier', color: C.charcoal, summary: 'Turns the stator’s AC into steady DC and caps it near 14.4 V.', detail: 'It works hard and gets hot, which is why it has cooling fins. A failing regulator can overcharge the battery or leave it flat.' },
      { id: 'battery', label: 'BATTERY', name: 'Battery', color: C.charcoal, summary: 'Stores energy for starting and covers the load when the stator can’t keep up.', detail: 'A healthy battery reads about 12.6 V at rest and 13.8–14.4 V with the engine revving. Below about 12.2 V at rest it needs a charge.' },
      { id: 'coil', label: 'COIL', name: 'Ignition coil', color: C.purple, summary: 'A transformer that turns 12 V into a high-voltage spark.', detail: 'Charging the primary winding is called “dwell”. Too short and the spark is weak. Too long and the coil overheats.' },
      { id: 'plug', label: 'SPARK PLUG', name: 'Spark plug', color: C.white, summary: 'Where the high voltage jumps a tiny gap and lights the fuel.', detail: 'The gap is usually 0.6–1.0 mm. The colour of the plug tip tells a mechanic whether the engine is running rich, lean or burning oil.' },
      { id: 'pickup', label: 'CRANK SENSOR', name: 'Crank position sensor', color: C.sky, summary: 'Reads a bump on the rotor so the ECU knows where the piston is.', detail: 'Each pass of the bump sends a pulse. The ECU uses it to time the spark and the injection to within a degree or so.' },
      { id: 'ecu', label: 'ECU', name: 'ECU / CDI', color: C.teal, summary: 'Decides when to charge and fire the coil.', detail: 'Ignition timing comes from a map of rpm and load. At higher rpm the spark is advanced so peak pressure still lands just after top dead centre.' },
      { id: 'kill', label: 'KILL SWITCH', name: 'Kill switch', color: C.red, summary: 'A red switch by your right thumb that stops the ignition.', detail: 'Use it in an emergency or to stop the engine quickly. Many riders also use it as a routine habit before turning the key off.' },
      { id: 'headlight', label: 'HEADLIGHT', name: 'Headlight', color: C.mustard, summary: 'Often the biggest electrical load.', detail: 'Halogen headlights draw around 5 A. LEDs use much less, leaving more of the stator’s output for charging the battery.' },
    ],
    tips: [
      { title: 'Use the kill switch', body: 'Make it a habit: in an emergency or a drop, your thumb should find it without thinking.' },
      { title: 'Ride, don’t idle', body: 'Short trips and lots of idling with the lights on can slowly drain the battery. A good ride recharges it.' },
      { title: 'Keep it charged', body: 'If the bike sits for weeks, use a smart battery charger (often called a battery tender).' },
      { title: 'Check the terminals', body: 'Loose or corroded battery terminals cause strange electrical faults. Keep them tight and clean.' },
      { title: 'Know your voltage', body: 'A cheap voltmeter can warn you of a failing regulator before it leaves you stranded.' },
    ],
  },

  // ───────────────────────────────────────────── 04 · COOLING
  {
    id: 'cooling',
    number: '04',
    group: 'engine',
    title: 'Liquid Cooling',
    short: 'Cooling',
    subtitle: 'Absorb · carry · shed',
    accent: C.sky,
    scene: 'CoolingScene',
    diagram: 'CoolingDiagram',
    legend: [
      ['Hot coolant', C.red],
      ['Cooled coolant', C.blue],
      ['Bypass', C.mustard],
      ['Airflow', '#7CC4E8'],
    ],
    camera: { y: 2.2, zoom: 0.95, x: 0, z: 0 },
    intro:
      'Only about a third of the fuel’s energy becomes motion. Much of the rest is heat. A pump pushes coolant through passages around the cylinder, and the radiator hands that heat to the passing air. A thermostat keeps the engine at its ideal temperature.',
    steps: [
      { title: 'Warm up', body: 'The thermostat stays closed, so coolant circulates only through the engine and it reaches temperature quickly.' },
      { title: 'Regulate', body: 'From about 82 °C the thermostat opens and sends hot coolant to the radiator.' },
      { title: 'Shed heat', body: 'Air flowing through the radiator fins carries the heat away. Riding faster means more airflow.' },
      { title: 'Fan backup', body: 'In slow traffic there is little airflow. Above about 102 °C the electric fan switches on.' },
    ],
    activeStep: (sim) => (sim.fan ? 3 : sim.thermo > 0.6 ? 2 : sim.thermo > 0.02 ? 1 : 0),
    experiments: [
      'Watch a cold start: the thermostat stays shut until the coolant reaches about 82 °C.',
      'Drop the speed to 0 with a high load and wait for the fan to cut in.',
      'Ride fast: extra airflow means the thermostat barely needs to open.',
      'Jam the thermostat shut and see why a stuck thermostat is serious.',
    ],
    fact: 'The radiator cap pressurises the system to about 1.1 bar above atmosphere, which raises the boiling point of the coolant to around 120 °C.',
    controls: [
      { id: 'load', type: 'slider', label: 'Engine load', min: 0, max: 1, step: 0.01, default: 0.45, format: pct },
      { id: 'speed', type: 'slider', label: 'Riding speed', min: 0, max: 120, step: 1, default: 40, format: (v) => `${v} km/h` },
      { id: 'stuck', type: 'switch', label: 'Stuck thermostat', default: false, hint: 'Fault: never opens' },
      { id: 'reset', type: 'button', label: 'Cold start again', action: 'resetCooling' },
    ],
    parts: [
      { id: 'jacket', label: 'WATER JACKET', name: 'Water jacket', color: C.steel, summary: 'Passages cast around the cylinder where coolant soaks up heat.', detail: 'Coolant moves heat far better than air, so liquid-cooled engines can run tighter tolerances and make more power.' },
      { id: 'pump', label: 'WATER PUMP', name: 'Water pump', color: C.teal, summary: 'A spinning impeller driven by the engine pushes coolant round the loop.', detail: 'It is often driven by the crank or a cam. A weep hole under it drips if the seal starts to fail, which is a handy early warning.' },
      { id: 'thermostat', label: 'THERMOSTAT', name: 'Thermostat', color: C.mustard, summary: 'A wax-pellet valve that opens as the coolant heats up.', detail: 'Wax expands as it melts, pushing the valve open. No electronics are needed, and it fails closed or open depending on the design.' },
      { id: 'radiator', label: 'RADIATOR', name: 'Radiator', color: C.steelDark, summary: 'Thin tubes and fins that pass heat to the air.', detail: 'Bent fins and squashed bugs block the airflow. A radiator guard keeps stones out.' },
      { id: 'fan', label: 'FAN', name: 'Electric fan', color: C.charcoal, summary: 'Pulls air through the radiator when you are moving slowly.', detail: 'A temperature switch or the ECU turns it on. If it never runs in traffic, check the fuse and the switch.' },
      { id: 'cap', label: 'RAD CAP', name: 'Radiator cap', color: C.red, summary: 'Holds the system under pressure, which raises the boiling point.', detail: 'Never open it on a hot engine: the coolant can flash to steam and spray out.' },
      { id: 'expansion', label: 'EXPANSION TANK', name: 'Expansion tank', color: C.white, summary: 'Catches coolant as it expands and returns it as it cools.', detail: 'This is where you check the coolant level: between the LOW and FULL marks with the engine cold.' },
      { id: 'sensor', label: 'TEMP SENSOR', name: 'Temperature sensor', color: C.purple, summary: 'Reports coolant temperature to the dash, the fan switch and the ECU.', detail: 'The ECU also uses it to enrich the fuel mixture on cold starts.' },
    ],
    tips: [
      { title: 'Let it warm up', body: 'Ride gently until the gauge comes up to normal. Cold oil and tight clearances don’t like high revs.' },
      { title: 'Watch the gauge in traffic', body: 'If the temperature climbs in a jam, check the fan is running. Switching off at long stops helps.' },
      { title: 'Never open it hot', body: 'Wait for the engine to cool before opening the radiator cap. Check the level in the expansion tank instead.' },
      { title: 'Use the right coolant', body: 'Use the type your manual specifies. Mixing types can make deposits, and plain water can freeze or corrode.' },
      { title: 'Clean the radiator', body: 'Gently rinse out bugs and dirt from behind, and straighten bent fins with a soft tool.' },
    ],
  },

  // ───────────────────────────────────────────── 05 · CLUTCH
  {
    id: 'clutch',
    number: '05',
    group: 'drivetrain',
    title: 'The Clutch',
    short: 'Clutch',
    subtitle: 'Connect · slip · disconnect',
    accent: C.teal,
    scene: 'ClutchScene',
    diagram: 'ClutchDiagram',
    legend: [
      ['Torque', FLOW.torque],
      ['Cable pull', FLOW.cable],
    ],
    camera: { y: 2.6, zoom: 1.15, x: -0.8, z: 0.3 },
    intro:
      'The clutch sits between the engine and the gearbox. Pull the lever in and the engine can keep running while the rear wheel stays still. That lets you pull away, change gear and stop without stalling.',
    steps: [
      { title: 'Lever out: engaged', body: 'Springs clamp the friction and steel plates together, so the engine and gearbox turn as one.' },
      { title: 'Friction zone', body: 'As you ease the lever out, the plates slip against each other and part of the torque gets through. This is how you pull away smoothly.' },
      { title: 'Lever in: disengaged', body: 'The pushrod lifts the pressure plate, the plates separate and the gearbox can stop while the engine keeps running.' },
    ],
    activeStep: (sim) => (sim.e > 0.97 ? 0 : sim.e < 0.03 ? 2 : 1),
    experiments: [
      'Pull the lever in slowly and find the friction zone. Watch the slip % climb and the friction plates start to glow.',
      'With the lever pulled all the way in, rev the engine. The output shaft does not follow.',
      'Switch on the exploded view to see how friction and steel plates alternate.',
    ],
    fact: 'Most motorcycles use a wet multi-plate clutch: a stack of small plates running in engine oil, compact enough to fit inside the engine cases.',
    controls: [
      { id: 'lever', type: 'slider', label: 'Clutch lever', min: 0, max: 1, step: 0.01, default: 0, format: (v) => (v < 0.02 ? 'Released' : pct(v)) },
      { id: 'rpm', type: 'slider', label: 'Engine speed', min: 1500, max: 9000, step: 50, default: 4000, format: (v) => `${fmt(v)} rpm` },
      { id: 'explode', type: 'switch', label: 'Exploded view', default: false, hint: 'Spread the plate stack' },
    ],
    parts: [
      { id: 'primary', label: 'PRIMARY GEAR', name: 'Primary drive', color: C.mustard, summary: 'The crank gear drives the large gear on the clutch basket.', detail: 'This first gear reduction (1.6 : 1 here, often 1.5–3 : 1 on real bikes) slows the drive down and multiplies torque before it reaches the clutch.' },
      { id: 'basket', label: 'BASKET', name: 'Clutch basket', color: C.steelDark, summary: 'An outer drum that always turns with the engine.', detail: 'Slots between its fingers lock onto the tabs of the friction plates. Over many years the tabs wear notches into the fingers, which can make the clutch feel notchy.' },
      { id: 'friction', label: 'FRICTION PLATES', name: 'Friction plates', color: C.tan, summary: 'Lined plates that spin with the basket.', detail: 'Each one is faced with a fibre or cork-based lining. When the clutch slips, they turn the speed difference into heat. Too much slipping glazes them.' },
      { id: 'steel', label: 'STEEL PLATES', name: 'Steel plates', color: C.steel, summary: 'Smooth plates splined to the hub, so they turn with the gearbox.', detail: 'They sit between the friction plates. Clamped together, the stack acts like one solid coupling. Separated by a fraction of a millimetre, the two sets spin freely.' },
      { id: 'hub', label: 'INNER HUB', name: 'Inner hub & shaft', color: C.teal, summary: 'Carries the steel plates and drives the gearbox input shaft.', detail: 'The hub is splined onto the gearbox input shaft. Whatever torque reaches the hub goes on through the gears and chain to the rear wheel.' },
      { id: 'pressure', label: 'PRESSURE PLATE', name: 'Pressure plate', color: C.blue, summary: 'Clamps the whole plate stack together.', detail: 'Spring force pushes it against the stack. Lifting it away, even by a millimetre or two, frees the plates.' },
      { id: 'springs', label: 'SPRINGS', name: 'Clutch springs', color: C.red, summary: 'Supply the clamping force and decide how heavy the lever feels.', detail: 'Stiffer springs grip more torque but make the lever heavier. Some sport bikes add a slipper ramp that eases the clamp when you change down hard.' },
      { id: 'pushrod', label: 'PUSHROD', name: 'Pushrod & release arm', color: C.charcoal, summary: 'Runs through the hollow gearbox shaft and pushes the pressure plate away.', detail: 'The cable turns a release arm, which pushes the rod. On a hydraulic clutch a small slave cylinder does the same job.' },
      { id: 'lever', label: 'CLUTCH LEVER', name: 'Lever & cable', color: C.charcoal, summary: 'On the left of the handlebar. Pull it in to disengage the clutch.', detail: 'A cable (or hydraulic line) carries your pull to the release arm. A few millimetres of free play at the lever makes sure the clutch fully engages.' },
    ],
    tips: [
      { title: 'Find the friction zone', body: 'In a car park, ease the lever out until the bike starts to creep. Remember that spot. Smooth starts all come from there.' },
      { title: 'Don’t ride the clutch', body: 'Resting fingers on the lever can keep the clutch slightly slipping. That cooks the plates and wears them out quickly.' },
      { title: 'Pull in to stop', body: 'Pull the clutch in before you stop, or the engine will stall as the rear wheel slows to zero.' },
      { title: 'Cover it in traffic', body: 'At walking pace, use the friction zone and a little rear brake for fine control. Keep the throttle steady.' },
      { title: 'Check free play', body: 'Too little free play can make the clutch slip, and too much can make gear changes crunch. Adjust it to your manual’s figure.' },
    ],
  },

  // ───────────────────────────────────────────── 06 · GEARBOX
  {
    id: 'gearbox',
    number: '06',
    group: 'drivetrain',
    title: 'The Gearbox',
    short: 'Gearbox',
    subtitle: 'Select · lock · multiply',
    accent: C.orange,
    scene: 'GearboxScene',
    diagram: 'GearboxDiagram',
    legend: [['Torque path', FLOW.torque]],
    camera: { y: 1.9, zoom: 1.1, x: 0, z: 0 },
    intro:
      'A motorcycle gearbox is “constant mesh”: every gear pair is always meshed and turning. Choosing a gear doesn’t slide gears into mesh. A dog ring locks one free-spinning gear to its shaft, and that pair carries the power.',
    steps: [
      { title: 'Always meshed', body: 'Each gear on the input shaft drives a partner on the output shaft. The output-shaft gears spin freely until one is locked.' },
      { title: 'Click the lever', body: 'Each press or lift turns the shift drum one step. Grooves in the drum steer the selector forks.' },
      { title: 'Dogs engage', body: 'A fork slides a dog ring sideways until its lugs lock into the chosen gear. Now that pair drives the output shaft.' },
      { title: 'Trade speed for torque', body: 'Low gears multiply torque for pulling away. High gears trade torque for road speed.' },
    ],
    activeStep: (sim) => (sim.gear === 0 ? 0 : sim.dogs[sim.gear] < 0.9 ? 2 : 3),
    experiments: [
      'In neutral, every gear on the output shaft spins, but the shaft itself and the sprocket stay still.',
      'Select 1st and watch the shift drum turn and one fork slide its dog ring across.',
      'Hold 6,000 rpm and step through the gears. Road speed rises while torque drops.',
      'Open the Diagram tab to see the speed-per-gear chart that riders call the “sawtooth”.',
    ],
    fact: 'Most bikes shift 1-N-2-3-4-5(-6): neutral sits half a click between 1st and 2nd, so you can’t find it by accident at speed.',
    controls: [
      {
        id: 'gear',
        type: 'segmented',
        label: 'Gear',
        default: 0,
        options: [
          { value: 1, label: '1' },
          { value: 0, label: 'N' },
          { value: 2, label: '2' },
          { value: 3, label: '3' },
          { value: 4, label: '4' },
          { value: 5, label: '5' },
        ],
      },
      { id: 'rpm', type: 'slider', label: 'Engine speed', min: 1500, max: 10000, step: 50, default: 5000, format: (v) => `${fmt(v)} rpm` },
    ],
    parts: [
      { id: 'input', label: 'INPUT SHAFT', name: 'Input (main) shaft', color: C.teal, summary: 'Driven by the clutch; carries one gear for each ratio.', detail: 'When the clutch is engaged it turns at engine speed divided by the primary reduction. All its gears turn with it.' },
      { id: 'output', label: 'OUTPUT SHAFT', name: 'Output (counter) shaft', color: C.blue, summary: 'Carries the partner gears and drives the front sprocket.', detail: 'Its gears spin freely on bearings until a dog ring locks one of them to the shaft.' },
      { id: 'gears', label: 'GEAR PAIRS', name: 'Gear pairs', color: C.mustard, summary: 'Five pairs, each a different ratio, always in mesh.', detail: 'In 1st, a small input gear drives a big output gear: a 2.8 : 1 torque multiplier. In top gear the two are almost the same size.' },
      { id: 'dogs', label: 'DOG RINGS', name: 'Dog rings', color: C.red, summary: 'Sliding collars with lugs that lock a gear to its shaft.', detail: 'Dogs engage instantly and can be shifted under load with the clutch, which is why bike gearboxes shift so quickly.' },
      { id: 'forks', label: 'SELECTOR FORKS', name: 'Selector forks', color: C.steelDark, summary: 'Slide the dog rings left or right.', detail: 'Bent forks from forced or half-finished shifts cause gears to jump out. Make every shift firm and complete.' },
      { id: 'drum', label: 'SHIFT DRUM', name: 'Shift drum', color: C.purple, summary: 'A grooved drum that turns one step per click.', detail: 'Each groove zig-zags around the drum. As it turns, the pin on each fork follows its groove and slides the fork into place.' },
      { id: 'pedal', label: 'GEAR LEVER', name: 'Gear lever', color: C.charcoal, summary: 'Under your left foot: press down for 1st, lift for 2nd and above.', detail: 'A ratchet mechanism turns the drum exactly one step per stroke, then springs back ready for the next shift.' },
      { id: 'sprocket', label: 'FRONT SPROCKET', name: 'Front sprocket', color: C.charcoal, summary: 'Sends the output shaft’s turn to the chain.', detail: 'This is where the drivetrain leaves the engine. See the Chain & Final Drive lesson.' },
    ],
    tips: [
      { title: 'Firm, complete shifts', body: 'Move the lever all the way with a confident stroke. Half-shifts are hard on the dogs.' },
      { title: 'Pre-load the lever', body: 'Light pressure on the lever before you roll off makes upshifts smooth and quick.' },
      { title: 'Match revs going down', body: 'A blip of throttle when changing down stops the rear wheel chirping and keeps the bike settled.' },
      { title: 'Find neutral when stopped', body: 'Neutral is easiest to find while the bike is still just rolling. Watch for the green N light.' },
      { title: 'Change down before the corner', body: 'Pick your gear before turning in, so you can drive out smoothly.' },
    ],
  },

  // ───────────────────────────────────────────── 07 · CHAIN & FINAL DRIVE
  {
    id: 'chain',
    number: '07',
    group: 'drivetrain',
    title: 'Chain & Final Drive',
    short: 'Final Drive',
    subtitle: 'Teeth · ratio · slack',
    accent: C.copper,
    scene: 'ChainScene',
    diagram: 'ChainDiagram',
    legend: [['Torque', FLOW.torque]],
    camera: { y: 1.9, zoom: 1.0, x: 0, z: 0 },
    intro:
      'The chain carries power from the small front sprocket to the large rear sprocket on the wheel. Their tooth counts set the final drive ratio, and how much the chain is allowed to sag matters more than most riders think.',
    steps: [
      { title: 'Ratio = rear ÷ front', body: 'A 15-tooth front and 45-tooth rear give 3 : 1. The front turns three times for each turn of the wheel.' },
      { title: 'Torque vs speed', body: 'A bigger rear sprocket or smaller front gives stronger acceleration and a lower top speed. The opposite gives more relaxed cruising.' },
      { title: 'Slack', body: 'The swingarm pivot isn’t level with the sprockets, so the chain tightens as the suspension compresses. It needs slack to allow for that.' },
    ],
    activeStep: (sim, c) => (c && (c.slack < 20 || c.slack > 45) ? 2 : c && c.rear / c.front > 3.1 ? 1 : 0),
    experiments: [
      'Remove a tooth from the front sprocket and watch the ratio, speed and torque change.',
      'Fit a big rear sprocket for stronger acceleration and watch the top speed drop.',
      'Tighten the chain too much: the warning shows why it would strain the bearings.',
      'Loosen it right off: the lower run whips and could jump the teeth.',
    ],
    fact: 'Swapping the front sprocket by one tooth changes the gearing about as much as three teeth at the rear.',
    controls: [
      { id: 'front', type: 'slider', label: 'Front sprocket', min: 13, max: 17, step: 1, default: 15, format: (v) => `${v} teeth` },
      { id: 'rear', type: 'slider', label: 'Rear sprocket', min: 38, max: 50, step: 1, default: 45, format: (v) => `${v} teeth` },
      { id: 'slack', type: 'slider', label: 'Chain slack', min: 8, max: 65, step: 1, default: 30, format: (v) => `${v} mm` },
      { id: 'rpm', type: 'slider', label: 'Engine (top gear)', min: 2000, max: 10000, step: 50, default: 5000, format: (v) => `${fmt(v)} rpm` },
    ],
    parts: [
      { id: 'front', label: 'FRONT SPROCKET', name: 'Front sprocket', color: C.charcoal, summary: 'The small driving sprocket on the gearbox output shaft.', detail: 'Small front sprockets wear faster and make the chain bend more sharply, so most bikes stay above about 14 teeth.' },
      { id: 'rear', label: 'REAR SPROCKET', name: 'Rear sprocket', color: C.mustard, summary: 'The large sprocket bolted to the wheel hub.', detail: 'Hooked or pointed teeth mean it’s worn. Always replace both sprockets and the chain together.' },
      { id: 'chain', label: 'CHAIN', name: 'Chain', color: C.steelDark, summary: 'Rollers and side plates, often with sealed O-ring or X-ring joints.', detail: 'A typical 520 chain has a 15.875 mm (5/8 in) pitch. Seals keep grease inside the pins, while you lube the outside to protect the rollers.' },
      { id: 'swingarm', label: 'SWINGARM', name: 'Swingarm', color: C.blue, summary: 'Pivots the rear wheel up and down.', detail: 'The pivot sits slightly off the line between the sprockets, so the distance between them changes as the suspension moves.' },
      { id: 'adjuster', label: 'ADJUSTER', name: 'Chain adjuster', color: C.red, summary: 'Slides the axle back or forward to set the slack.', detail: 'Adjust both sides equally and check the marks, or the wheel will sit crooked and wear the chain.' },
      { id: 'wheel', label: 'REAR WHEEL', name: 'Rear wheel', color: C.rubber, summary: 'Where torque finally becomes push on the road.', detail: 'A cush drive of rubber blocks between the sprocket carrier and the wheel softens shocks in the drivetrain.' },
      { id: 'guide', label: 'CHAIN SLIDER', name: 'Chain slider', color: C.white, summary: 'A plastic pad that protects the swingarm from the chain.', detail: 'A worn-through slider lets the chain eat into the swingarm. Check it when you check the slack.' },
    ],
    tips: [
      { title: 'Check slack regularly', body: 'Measure up-and-down movement midway along the lower run, typically 25–35 mm. Use your manual’s figure.' },
      { title: 'Lube when warm', body: 'Lube the inside of the chain after a ride so it soaks in, then let it set before riding again.' },
      { title: 'Replace as a set', body: 'A new chain on worn sprockets, or the other way round, wears out quickly. Change chain and sprockets together.' },
      { title: 'Watch for tight spots', body: 'Rotate the wheel and check slack at several points. A tight spot means a worn, kinked chain.' },
      { title: 'Gearing changes the speedo', body: 'Changing the sprockets also changes the speedometer reading unless it reads speed from the front wheel.' },
    ],
  },

  // ───────────────────────────────────────────── 08 · SUSPENSION
  {
    id: 'suspension',
    number: '08',
    group: 'chassis',
    title: 'Suspension',
    short: 'Suspension',
    subtitle: 'Spring · damp · grip',
    accent: C.green,
    scene: 'SuspensionScene',
    diagram: 'SuspensionDiagram',
    legend: [
      ['Damping oil', FLOW.oil],
      ['Road', C.ink],
      ['Wheel', C.blue],
      ['Body', C.red],
    ],
    camera: { y: 2.6, zoom: 1.0, x: 0, z: 0 },
    intro:
      'Suspension lets the wheel follow the road while the bike and rider glide over the top. A spring holds the weight and soaks up bumps. A damper uses oil forced through small holes to stop the spring bouncing.',
    steps: [
      { title: 'Spring', body: 'The spring compresses as the wheel hits a bump, storing its energy and supporting the bike.' },
      { title: 'Damper', body: 'Oil squeezed through valves turns that stored energy into heat, so the bike doesn’t keep bouncing.' },
      { title: 'Keep the tyre loaded', body: 'The real goal is grip: a tyre skipping over bumps isn’t steering or braking.' },
    ],
    activeStep: (sim) => (Math.abs(sim.speeds.oil) > 0.5 ? 1 : sim.impact > 0.3 ? 0 : 2),
    experiments: [
      'Turn the damping right down and hit the bumps. The bike keeps bouncing like a pogo stick.',
      'Max out the damping: the ride turns harsh and the wheel stops following the road.',
      'Try potholes at high speed and watch the wheel trace dip away from the body trace.',
      'A soft spring with medium damping usually gives the most comfortable ride.',
    ],
    fact: 'Sport bikes typically have around 120 mm of travel at each end, while adventure bikes can have well over 200 mm.',
    controls: [
      { id: 'stiffness', type: 'slider', label: 'Spring', min: 0, max: 1, step: 0.01, default: 0.35, format: (v) => (v < 0.33 ? 'Soft' : v < 0.66 ? 'Medium' : 'Stiff') },
      { id: 'damping', type: 'slider', label: 'Damping', min: 0, max: 1, step: 0.01, default: 0.4, format: (v) => (v < 0.15 ? 'Almost none' : v < 0.5 ? 'Light' : v < 0.8 ? 'Firm' : 'Very firm') },
      { id: 'speed', type: 'slider', label: 'Speed', min: 10, max: 100, step: 1, default: 40, format: (v) => `${v} km/h` },
      {
        id: 'road',
        type: 'segmented',
        label: 'Road',
        default: 'bumps',
        options: [
          { value: 'smooth', label: 'Smooth' },
          { value: 'bumps', label: 'Bumps' },
          { value: 'potholes', label: 'Holes' },
        ],
      },
    ],
    parts: [
      { id: 'spring', label: 'SPRING', name: 'Spring', color: C.red, summary: 'Holds the bike up and absorbs the energy of each bump.', detail: 'Spring rate is the force needed per mm of compression. A heavier rider needs a stiffer spring or more preload.' },
      { id: 'damper', label: 'DAMPER', name: 'Damper', color: C.mustard, summary: 'An oil-filled cylinder that controls how fast the suspension moves.', detail: 'Compression damping works as the wheel moves up, and rebound damping as the spring pushes it back down. Each is often adjustable separately.' },
      { id: 'valve', label: 'VALVE STACK', name: 'Damping valve', color: C.copper, summary: 'Thin shims and holes that the oil must squeeze through.', detail: 'Small holes control slow movements. The shims flex open for sharp hits, so a big pothole doesn’t feel like hitting a wall.' },
      { id: 'fork', label: 'FORK LEG', name: 'Fork legs', color: C.steel, summary: 'Telescopic tubes that slide inside each other.', detail: 'The polished stanchions slide through seals in the lower legs. Oil weeping down the tube means a seal needs replacing.' },
      { id: 'preload', label: 'PRELOAD', name: 'Preload adjuster', color: C.purple, summary: 'Pre-compresses the spring to set ride height and sag.', detail: 'Preload doesn’t make a spring stiffer. It sets where in its travel the bike sits, which riders call “sag”.' },
      { id: 'tyre', label: 'TYRE', name: 'Tyre', color: C.rubber, summary: 'Also a spring. Its pressure affects how it soaks up small bumps.', detail: 'Wrong tyre pressures undo good suspension. Check them cold, as often as you can.' },
      { id: 'frame', label: 'SPRUNG MASS', name: 'Frame & rider', color: C.blue, summary: 'Everything the spring supports: frame, engine and you.', detail: 'Suspension tries to keep this mass level while the light wheel below does the bouncing.' },
    ],
    tips: [
      { title: 'Set your sag', body: 'Set preload so the bike sinks about 30% of its travel with you aboard. Your manual or a suspension shop can help.' },
      { title: 'Small steps', body: 'Change one setting by one or two clicks at a time and ride the same road to compare.' },
      { title: 'Check tyre pressures', body: 'Pressure affects ride and grip more than many suspension tweaks. Check them weekly, cold.' },
      { title: 'Stand on big hits', body: 'Over potholes or rough ground, stand on the pegs so your legs become extra suspension.' },
      { title: 'Service the oil', body: 'Fork and shock oil wears out. If the bike feels wallowy, it may be overdue for a service.' },
    ],
  },

  // ───────────────────────────────────────────── 09 · STEERING & COUNTERSTEERING
  {
    id: 'steering',
    number: '09',
    group: 'chassis',
    title: 'Countersteering',
    short: 'Countersteering',
    subtitle: 'Push right · go right',
    accent: C.purple,
    scene: 'SteeringScene',
    diagram: 'SteeringDiagram',
    legend: [
      ['Path ahead', C.orange],
      ['Track behind', C.ink],
    ],
    camera: { y: 1.2, zoom: 1.05, x: 0, z: 0 },
    intro:
      'Above walking pace a motorcycle turns by leaning, and you lean it by briefly steering the other way. Push the right grip forward and the front wheel steers left for a moment. The bike falls to the right, and the lean carries you round to the right.',
    steps: [
      { title: 'Push', body: 'Press the grip on the side you want to turn toward. Push right to go right.' },
      { title: 'Wheel steers out', body: 'The front wheel steers briefly the other way, out from under the bike.' },
      { title: 'Bike leans in', body: 'With its contact patch pushed sideways, the bike falls into a lean toward the turn.' },
      { title: 'Lean turns', body: 'The lean carries the bike round the corner, and the front wheel settles pointing slightly into the turn.' },
    ],
    activeStep: (sim) => {
      if (Math.abs(sim.push) < 0.05 && Math.abs(sim.lean) < 0.05) return -1
      if (Math.abs(sim.push) > 0.05 && Math.abs(sim.lean) < 0.12) return 1
      if (Math.abs(sim.leanV) > 0.2) return 2
      return 3
    },
    experiments: [
      'At 60 km/h, push the right grip and hold it. The bike leans right and turns right.',
      'Drop to 10 km/h and do the same. Now it simply steers left, like a bicycle.',
      'Turn on the slalom and watch the push, lean and path stay just out of step.',
      'The faster you go, the same push makes a gentler, wider turn.',
    ],
    fact: 'Everyone who rides above walking pace countersteers, even riders who have never heard the word.',
    controls: [
      { id: 'push', type: 'slider', label: 'Push a grip forward', min: -1, max: 1, step: 0.01, default: 0, spring: true, ends: ['◀ left grip', 'right grip ▶'], format: (v) => (Math.abs(v) < 0.02 ? 'Hands relaxed' : `${v > 0 ? 'Right' : 'Left'} ${Math.round(Math.abs(v) * 100)}%`) },
      { id: 'speed', type: 'slider', label: 'Speed', min: 5, max: 110, step: 1, default: 60, format: (v) => `${v} km/h` },
      { id: 'slalom', type: 'switch', label: 'Auto slalom', default: false, hint: 'Rides left-right for you' },
    ],
    parts: [
      { id: 'bars', label: 'HANDLEBAR', name: 'Handlebar', color: C.steel, summary: 'Your input: a light forward push, not a pull.', detail: 'The push needed is surprisingly small. Relaxed arms let the bike steer itself once it is leaning.' },
      { id: 'fork', label: 'RAKE & TRAIL', name: 'Steering head (rake & trail)', color: C.mustard, summary: 'The forks are angled so the front tyre trails behind the steering axis.', detail: 'Trail is like a shopping-trolley caster. It makes the front wheel straighten up by itself, and it steers into a lean, which keeps the bike stable.' },
      { id: 'front', label: 'FRONT WHEEL', name: 'Front wheel', color: C.rubber, summary: 'Briefly steers out of the turn to start the lean.', detail: 'The spinning wheel also acts as a gyroscope, which adds to the leaning effect. Mostly, though, it is the contact patch moving sideways that tips the bike in.' },
      { id: 'tyre', label: 'TYRE PROFILE', name: 'Rounded tyres', color: C.charcoal, summary: 'Rounded tyres let the bike roll smoothly onto its side.', detail: 'As it leans, the contact patch moves onto the shoulder of the tyre. Sport tyres have softer, grippier edges.' },
      { id: 'rider', label: 'RIDER', name: 'Rider', color: C.blue, summary: 'Look where you want to go; your inputs follow your eyes.', detail: 'Shifting your body weight helps a little, but the bar push is what actually turns the bike.' },
      { id: 'frame', label: 'FRAME', name: 'Frame & mass', color: C.red, summary: 'Leans as one unit with you around the line between the tyre contacts.', detail: 'At a steady lean, the pull of gravity and the outward pull of the turn balance, and the bike holds its line.' },
    ],
    tips: [
      { title: 'Push to turn', body: 'Want to go right? Press the right grip gently forward. Practise on an empty road at about 40 km/h.' },
      { title: 'Look through the turn', body: 'Turn your head and look at the exit. The bike tends to go where you look.' },
      { title: 'Swerve, then brake', body: 'In an emergency swerve, a firm countersteer is the fastest way to change line. Don’t brake hard while swerving.' },
      { title: 'Stay loose', body: 'A death grip fights the bike’s self-steering. Relax your elbows and let the bars move.' },
      { title: 'Slow speed is different', body: 'Below about 15 km/h you steer directly. Use a little rear brake and the clutch for control.' },
    ],
  },

  // ───────────────────────────────────────────── 10 · BRAKES & ABS
  {
    id: 'brakes',
    number: '10',
    group: 'chassis',
    title: 'Disc Brakes & ABS',
    short: 'Brakes & ABS',
    subtitle: 'Squeeze · clamp · sense · release',
    accent: C.blue,
    scene: 'BrakesScene',
    diagram: 'BrakesDiagram',
    legend: [
      ['Brake fluid', FLOW.fluid],
      ['Speed signal', FLOW.signal],
      ['Clamp force', FLOW.force],
    ],
    camera: { y: 3.1, zoom: 1.08, x: 0.6, z: -0.6 },
    intro:
      'Squeezing the lever pushes brake fluid down the line to the pistons in the caliper, which clamp pads onto a spinning disc. ABS keeps watching the wheel speed and briefly releases pressure whenever the wheel starts to lock.',
    steps: [
      { title: 'Squeeze', body: 'The lever pushes the master cylinder piston and pressure builds in the brake fluid.' },
      { title: 'Clamp', body: 'The caliper pistons force the pads onto the disc, and friction turns the bike’s speed into heat.' },
      { title: 'Sense', body: 'A sensor counts the teeth on the tone ring as they pass, which tells the ABS how fast the wheel is turning.' },
      { title: 'Release & reapply', body: 'If the wheel slows much faster than the bike, the ABS modulator drops the pressure and then builds it again, many times a second.' },
    ],
    activeStep: (sim) => (sim.absActive > 0 ? 3 : sim.p > 0.05 ? 1 : 2),
    experiments: [
      'Set the road to Wet, turn ABS off and pull the lever hard. The wheel locks and skids.',
      'Turn ABS back on and do it again. The pressure pulses, the wheel keeps turning and the bike stops in a shorter distance.',
      'Open the Diagram tab: the chart shows wheel speed dipping and recovering with each ABS pulse.',
      'Brake gently and see how the brake fluid barely moves: brakes work by pressure, not by flow.',
    ],
    fact: 'Under hard braking, weight shifts onto the front wheel, so the front brake can do most of the stopping.',
    controls: [
      { id: 'lever', type: 'slider', label: 'Brake lever', min: 0, max: 1, step: 0.01, default: 0, format: (v) => (v < 0.02 ? 'Released' : pct(v)) },
      { id: 'abs', type: 'switch', label: 'ABS', default: true, hint: 'Anti-lock braking' },
      {
        id: 'surface',
        type: 'segmented',
        label: 'Road',
        default: 'dry',
        options: [
          { value: 'dry', label: 'Dry' },
          { value: 'wet', label: 'Wet' },
        ],
      },
      { id: 'restart', type: 'button', label: 'Ride again at 60 km/h', action: 'restart' },
    ],
    parts: [
      { id: 'disc', label: 'DISC', name: 'Brake disc', color: C.steel, summary: 'A steel rotor bolted to the wheel that the pads clamp onto.', detail: 'Drilled or wavy discs shed heat and water faster. Hard braking can heat a disc to several hundred °C, and its mass soaks up that energy.' },
      { id: 'caliper', label: 'CALIPER', name: 'Caliper', color: C.red, summary: 'Holds the pads and pistons and straddles the disc.', detail: 'Radial-mount calipers with four pistons are common on sport bikes. More piston area turns the same line pressure into a bigger clamping force.' },
      { id: 'pads', label: 'PADS', name: 'Brake pads', color: C.brown, summary: 'Friction blocks that the pistons press onto the disc.', detail: 'Sintered pads grip well wet or dry. Organic pads are gentler on the disc. Replace them before the friction material wears down to about 1–2 mm.' },
      { id: 'master', label: 'MASTER CYL.', name: 'Lever & master cylinder', color: C.charcoal, summary: 'Turns your squeeze on the lever into fluid pressure.', detail: 'A small piston at the master cylinder pushes on larger pistons at the caliper. Like a hydraulic jack, that multiplies the force of your fingers.' },
      { id: 'line', label: 'BRAKE LINE', name: 'Brake line', color: C.blue, summary: 'A hose full of incompressible fluid that carries the pressure.', detail: 'Braided-steel lines swell less than rubber ones, so the lever feels firmer. Brake fluid absorbs water over time, so it is usually changed every couple of years.' },
      { id: 'abs', label: 'ABS UNIT', name: 'ABS modulator', color: C.teal, summary: 'Valves and a pump that can dump and rebuild pressure in milliseconds.', detail: 'Its computer compares wheel speed with how fast the bike should be slowing. If the wheel is about to lock, it closes the inlet valve, opens the outlet valve and pumps the fluid back up the line.' },
      { id: 'tonering', label: 'TONE RING', name: 'Tone ring', color: C.mustard, summary: 'A toothed ring that turns with the wheel.', detail: 'Each tooth passing the sensor sends one pulse. Count the pulses per second and you know the wheel speed.' },
      { id: 'sensor', label: 'WHEEL SENSOR', name: 'Wheel-speed sensor', color: C.purple, summary: 'Reads the tone ring’s teeth without touching them.', detail: 'A magnetic sensor a millimetre or so from the ring sends a pulse for every tooth. Dirt or a bent ring can confuse it, so keep it clean.' },
      { id: 'tyre', label: 'TYRE', name: 'Tyre', color: C.rubber, summary: 'Every bit of braking finally happens at a contact patch about the size of a credit card.', detail: 'Grip peaks at a small amount of slip, around 10–20%. Once the wheel locks, the tyre slides and grip drops. ABS is designed to keep the tyre near that peak.' },
    ],
    tips: [
      { title: 'Squeeze, don’t grab', body: 'Squeeze the brake progressively: a light first touch lets the weight move onto the front tyre, then add more force.' },
      { title: 'Brake while upright', body: 'Do most of your braking before the turn while the bike is upright. Leaning uses up grip the tyre would otherwise have for stopping.' },
      { title: 'Use both brakes', body: 'The front brake does most of the work, but adding the rear steadies the bike, especially at low speed.' },
      { title: 'Trust the ABS', body: 'In an emergency, keep squeezing firmly even when the lever pulses. That pulsing is the ABS doing its job.' },
      { title: 'Check pads & fluid', body: 'Look at pad thickness and the fluid colour in the reservoir. Dark fluid means it is due for a change.' },
    ],
  },
]

export const getLesson = (id) => LESSONS.find((l) => l.id === id) || LESSONS[0]
export const groupLabel = (id) => GROUPS.find((g) => g.id === id)?.label ?? id
