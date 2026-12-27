// The choices for each of the 12 functions, and the figures behind them. Texts come from v2's panel().
// Each figure carries a kind (P, M, R, E, K) and a source id. No sums here: they are in sums.js and the engine.
import * as E from '../../core/engine.js';
import { added, areaNeeded, dailyWater, foodNeeded, oxygenPlantPower, racksText, steadyDose, waterNeeded } from './sums.js';

const { tonnes, number: f } = E.format;
const needs = (value, unit, why) => (value === null ? 'More than one base can carry here' : `Needs ${f(value)} ${unit} or more ${why}`);

// option: [value, label, line under it, kind, source]
const list = (title, key, options) => ({ type: 'list', title, key, options });
const row = (title, key, options) => ({ type: 'row', title, key, options });
const step = (title, key, inc, max, unit, sub, big, tag, min = 0) => ({ type: 'step', title, key, inc, max, unit, sub, big, tag, min });
const note = (text, kind, src) => ({ type: 'note', text, tag: kind ? [kind, src] : null });
const fig = (text, value, kind, src) => ({ text, value, tag: [kind, src] });

// c is the engine context, result is app.result(). Returns { controls, figures }.
export function choices(id, c, result) {
  const { site, crew: N, days: D, design: b } = c, p = result.plan, R = result, mars = site === 'mars';
  let controls = [], figures = [];
  if (id === 'shell') {
    controls = [list('Type of shell', 'shell', [['rigid', 'Rigid modules', 'Metal and proven. Heavier.'], ['inflatable', 'Inflatable', 'Packs small. Lighter per room.'], ['telescopic', 'Telescoping', 'Slides open. Shorter to launch.']]),
      step('Room per person', 'hv', 1, 80, 'm³', b.design ? 'You placed your own modules, so the room now follows the Design studio.' : 'Your choice. Suggested: ' + (D > 180 ? '50 m³ or more for a stay this long' : 'at least 29 m³'), 10, b.design ? null : D > 180 ? ['E', 'est'] : ['P', 'bvad'], 10),
      note('Add, move and join modules in the Design studio tab.'),
      list('Air inside', 'atm', [['earth', '101 kPa · 21% oxygen', 'Like home. Long wait before spacewalks.', 'P', 'preb'], ['low', '57 kPa · 34% oxygen', 'Quick spacewalks. Higher fire risk.', 'P', 'atm']])];
    figures = [fig('Rigid shell', '66.7 kg/m³', 'P', 'bvad'), fig('Inflatable shell', '28.1 kg/m³', 'P', 'bvad'), fig('Telescoping shell', E.SHELL_TYPES.telescopic[1] + ' kg/m³', 'E', 'est'), fig('Minimum room, crew of 4', '29 m³ each', 'P', 'bvad'), fig('Pressurised vs free room', '÷ 0.6', 'E', 'est'), fig('Exploration air', '57 kPa · 34%', 'P', 'atm')];
  }
  if (id === 'rad') {
    controls = [list('Storm shelter', 'shelter', [[false, 'None'], [true, 'Water wall around the bunks', tonnes(added(c, 'rad', { shelter: false }, { shelter: true })) + ' of water', 'K', 'bvad']]),
      row('Soil on the roof', 'cover', [[0, 'None'], [7, '7 cm'], [30, '30 cm'], [60, '60 cm']]),
      note('Steady dose now: ' + steadyDose(c).toFixed(2) + ' mSv a day, about ' + f(R.dose) + ' mSv over ' + D + ' days.', 'K', mars ? 'rad' : 'gcr')];
    figures = mars ? [fig('Mars surface, no cover', '0.64 mSv/day', 'P', 'rad'), fig('With soil cover (Moon ratios)', '0.42–0.49', 'E', 'est'), fig('Career limit', '600 mSv', 'P', 'limit'), fig('Shelter water, crew of 4', '2.3 t', 'P', 'bvad')]
      : [fig('No cover', '0.84 mSv/day', 'P', 'gcr'), fig('7 / 30 / 60 cm of soil', '0.60 / 0.65 / 0.55', 'P', 'gcr'), fig('Soil that stops storms', 'over 1.3 cm', 'P', 'gcr'), fig('Career limit', '600 mSv', 'P', 'limit'), fig('Shelter water, crew of 4', '2.3 t', 'P', 'bvad'), fig('Measured on the Moon (another unit)', '1.37 mSv/day', 'P', 'change')];
  }
  if (id === 'heat') {
    controls = [step('Radiator area', 'area', 10, 800, 'm²', needs(areaNeeded(c), 'm²', 'here'), 50, ['K', 'calc']),
      list('Cooling', 'cooling', [['pumped', 'Pumped fluid loop', 'Full radiator output. Pumps draw 0.5 kW and can fail.', 'E', 'est'], ['passive', 'Passive: heat pipes', 'No pumps. Sheds about 60% as much.', 'E', 'est']]),
      list('Insulation blankets (heat shield)', 'mli', [[false, 'Off'], [true, 'On', 'Keeps the Sun out and warmth in']]),
      note('Heat now: ' + p.Q.toFixed(1) + ' kW. Radiators shed ' + p.cap.toFixed(1) + ' kW.', 'K', 'calc')];
    figures = [fig('Radiator sheds here', Math.round(p.rej * 1000) + ' W/m²', 'E', 'est'), fig('Radiator mass', '10 kg/m²', 'E', 'est'), fig('Body heat per person', '137 W', 'K', 'calc'), fig('Every watt you use', 'becomes heat', 'K', 'calc')];
  }
  if (id === 'power') {
    controls = [step('Solar masts', 'masts', 1, 30, '', mars ? 'About 2 kW each, averaged over day and night' : '10 kW each, when the Sun is up', 0, mars ? ['E', 'est'] : ['R', 'vsat']),
      step('Battery units', 'batt', 1, 40, '', '250 kWh each, about 2.2 t', 5, ['K', 'bvad']),
      step('Fission units', 'fission', 1, 8, '', '40 kW each, under 6 t. Works in the dark.', 0, ['P', 'fspm']),
      step('Regenerative fuel cells', 'rfc', 1, 20, '', '500 kWh each, about 2.4 t. Stores sunlight as hydrogen and oxygen; returns about half.', 0, ['E', 'est']),
      step('Radioisotope generators', 'rtg', 1, 40, '', '0.11 kW each, 45 kg. Steady, day and night.', 0, ['E', 'est']),
      note('Everything draws ' + p.total.toFixed(1) + ' kW. Life support alone: ' + p.ess.toFixed(1) + ' kW.', 'K', 'calc')];
    figures = [fig('Solar mast, 10 kW', '0.4 t', 'R', 'vsat'), fig('Fission unit', '40 kW', 'P', 'fsp'), fig('Fission unit mass', 'under 6 t', 'P', 'fspm'), fig('Battery cells', '100–150 Wh/kg', 'P', 'bvad'), fig('Longest dark here', mars ? '12 h + storms' : site === 'pole' ? '3–5 days' : '354 h', 'P', site === 'pole' ? 'light' : 'night'), fig('Base loads', p.ess.toFixed(1) + ' kW', 'E', 'est')];
    if (mars) figures.push(fig('Mars mast output', '2 kW average', 'E', 'est'));
  }
  if (id === 'air') {
    controls = [list('How the air is cleaned and refilled', 'air', [['none', 'None'], ['stored', 'Tanks and CO₂ canisters', 'Simple. Everything is carried.'], ['regen', 'Regenerating racks', racksText(c), 'K', 'acls']]),
      ...(b.air === 'regen' ? [list('CO₂ capture', 'capture', [['sieve', 'Molecular sieve', 'Keeps CO₂ for a reactor. 2.1 kW a rack.', 'P', 'acls'], ['amine', 'Amine swing bed', 'Lighter, 1.6 kW a rack. Vents CO₂ and water.', 'E', 'est']]),
        ...(b.capture === 'amine' ? [] : [list('CO₂ reactor', 'reduce', [['none', 'None', 'All electrolysis water is lost'], ['sabatier', 'Sabatier', 'Gets back about half. Vents methane.', 'P', 'o2rec'], ['bosch', 'Bosch', 'Gets back most. Makes carbon. Not flown.']])])] : []),
      step(b.air === 'regen' ? 'Reserve oxygen' : 'Oxygen and canisters carried', 'airDays', 30, 540, 'days', b.air === 'regen' ? 'For when the racks stop: 30 or more' : 'Needs ' + (D + 30) + ' or more (stay + margin)', 90, ['E', 'est'])];
    figures = [fig('Oxygen breathed', '0.84 kg/person/day', 'P', 'bvad'), fig('CO₂ breathed out', '1.01 kg/person/day', 'P', 'bvad'), fig('One rack makes', '2.5 kg O₂/day, 2.1 kW', 'P', 'acls'), fig('Oxygen won back from CO₂', 'about 47%', 'P', 'o2rec'), fig('Canisters, per person', '1.5 kg/day', 'E', 'est'), fig('Rack mass', '0.75 t', 'E', 'est')];
  }
  if (id === 'water') {
    controls = [list('Recycling', 'rec', [['none', 'None', 'Use once'], ['r93', '93%', 'Distiller and filters', 'P', 'water'], ['r98', '98%', 'Adds a brine processor', 'P', 'water']]),
      step('Water stored', 'waterT', 0.5, 60, 't', p.ice ? 'The ice plant covers daily use' : needs(waterNeeded(c), 't', '(with a 20-day breakdown)'), 5, p.ice ? null : ['K', 'logi']),
      note('Net use now: ' + f(dailyWater(c)) + ' kg a day.' + (b.air === 'regen' ? ' The air racks split some of it into oxygen.' : ''), 'K', 'logi')];
    figures = [fig('Water used', '2.9 kg/person/day', 'P', 'logi'), fig('Station recovery', '93–94%, then 98%', 'P', 'water'), fig('Hygiene supplies', '0.59 kg/person/day', 'P', 'logi'), fig('Recycler mass', '1.4 t', 'E', 'est')];
  }
  if (id === 'food') {
    controls = [list('Grow food (area per person)', 'crop', [['none', 'No crops'], ['salad', 'Salad bed, 2 m²', 'Fresh greens. About 4% of food.', 'K', 'wheeler'], ['half', 'Half your food, 25 m²', '', 'P', 'wheeler'], ['full', 'Nearly all your food, 50 m²', '', 'P', 'wheeler']]),
      step('Packaged food carried', 'foodDays', 30, 540, 'days', needs(foodNeeded(c), 'days', p.area ? '(with a crop failure)' : 'for this stay'), 90, ['K', 'logi']),
      note(p.area ? p.area + ' m² of crops draws ' + p.P.crop.toFixed(0) + ' kW and weighs ' + tonnes(added(c, 'food', { crop: 'none' }, {})) + '.' : 'Packaged food for this stay weighs ' + tonnes(added(c, 'food', { foodDays: 0 }, { foodDays: D })) + '.', 'K', p.area ? 'dlr' : 'logi')];
    figures = [fig('Packaged food as shipped', '2.36 kg/person/day', 'P', 'logi'), fig('Area for one person’s oxygen', '20–25 m²', 'P', 'wheeler'), fig('Area for one person’s food', 'about 50 m²', 'P', 'wheeler'), fig('Lights and pumps', '0.69 kW/m²', 'K', 'dlr'), fig('Growing hardware', '101.5 kg/m²', 'P', 'bvad')];
  }
  if (id === 'exit') {
    controls = [list('Way outside', 'exit', [['none', 'None'], ['airlock', 'Airlock', '6.1 t. Some dust comes in.', 'P', 'quest'], ['suitport', 'Suitport', 'About 1.5 t. Suits stay outside.', 'E', 'est']])];
    figures = [fig('Station airlock', '6,064 kg · 34 m³', 'P', 'quest'), fig('Suitport mass', '1.5 t', 'E', 'est'), fig('Spacesuit', '150 kg each', 'E', 'est'), fig('Prebreathe from Earth air', 'about 4 h', 'P', 'preb')];
  }
  if (id === 'fire') {
    controls = [list('Fire protection', 'fire', [['none', 'None'], ['kit', 'Detectors, extinguishers, masks'], ['hard', 'The kit plus flame-resistant fit-out', 'Needed with 34% oxygen', 'P', 'atm']])];
    figures = [fig('Exploration air', '34% oxygen', 'P', 'atm'), fig('Subsystems needing new materials', 'about 70%', 'P', 'flam'), fig('Kit / full fit-out mass', '0.1 / 0.35 t', 'E', 'est')];
  }
  if (id === 'med') {
    controls = [list('Medical care', 'med', [['none', 'None'], ['first', 'First aid and exercise machines', mars ? 'Cannot operate' : 'Serious cases fly home'], ['bay', 'Medical bay that can do surgery', '1.8 t and 0.8 kW', 'E', 'est']])];
    figures = [fig('Exercise a day', '0.5 h cardio + 1 h strength', 'P', 'bvad'), fig('Kit / medical bay mass', '0.3 / 1.8 t', 'E', 'est'), fig('Signal delay to Earth', mars ? '3–22 minutes' : '1.3 seconds', 'K', 'calc')];
  }
  if (id === 'comms') {
    controls = [list('Link to Earth', 'comms', [['none', 'None'], ['earth', 'Antenna to Earth', 'Storm warnings and doctors'], ['relay', 'Antenna plus relay satellite', 'Covers times Earth is hidden']])];
    figures = [fig('One-way delay', mars ? '3–22 minutes' : '1.3 seconds', 'K', 'calc'), fig('Antenna / with relay', '0.1 / 0.6 t', 'E', 'est')];
  }
  if (id === 'isru') {
    controls = [list(mars ? 'Oxygen from Mars air' : 'Oxygen from Moon soil', 'o2isru', [[false, 'Off'], [true, 'On', '1.5 t, ' + oxygenPlantPower(c).toFixed(1) + ' kW', 'E', 'est']]),
      site === 'equator' ? note('No water ice has been found to mine at this equator site.') : list('Water from ice', 'ice', [[false, 'Off'], [true, 'On', '2 t, 5 kW', 'E', 'est']])];
    figures = mars ? [fig('MOXIE test on Mars', '122 g O₂', 'R', 'moxie'), fig('Plant mass and power', '1.5–2 t', 'E', 'est')] : [fig('Oxygen in lunar soil', 'about 45%', 'P', 'rego'), fig('Water in one polar crater', '5.6 ± 2.9%', 'P', 'lcross'), fig('Plant power', '25 kWh per kg O₂', 'E', 'est'), fig('Plant mass', '1.5–2 t', 'E', 'est')];
  }
  return { controls, figures };
}
