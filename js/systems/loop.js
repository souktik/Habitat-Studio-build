// The air and water loop in words: every box, what it does (two lines), what is lost and what must be resupplied.
// The amounts come from E.lifeSupportLoop. This file adds the boxes for losses and resupply, and their arrows.
import * as E from '../../core/engine.js';
import { choices } from './choices.js';
import { dailyWater, stayWater } from './sums.js';

const OFF = '#3B4459', ABSENT = '#5A647C'; // the engine's colours for an arrow and a box that are not in use
const LOST = '#A85B00', WATER = '#1F5FBF', OXYGEN = '#0A86A8', CO2 = '#2F7D6B', NEW = '#3F6F28';
// The engine draws for a dark screen. These are the same colours, dark enough for a light one.
const INKS = { '#D0E3FF': '#12202E', '#7FC8C0': CO2, '#C9A57A': '#8A5A2B', '#6FA0E0': WATER, '#8FC1FF': OXYGEN, '#C3B5FF': '#6B55C0' };
const ink = (color) => INKS[color] || color;
const IDS = ['crew', 'capture', 'reactor', 'tank', 'recycler', 'oxygen']; // the order of the engine's boxes
const RESUPPLY = /^(Water to make up|Oxygen carried)/;

const kg = (text) => E.format.number(Math.round(text)) + ' kg';
const outside = (text) => text.replace('vented to space', 'vented outside'); // Mars has air

export function airWaterLoop(c, result) {
  const { crew, days, design: b } = c, p = result.plan, data = E.lifeSupportLoop(c, result);
  const regen = b.air === 'regen', stored = b.air === 'stored', reactor = !data.nodes[2].title.startsWith('No '), bosch = reactor && b.reduce === 'bosch';
  const missed = 100 - Math.round((p.rec || 0) * 100);
  const [co2, o2, , back, , drink, , cleaned, split] = data.arrows.map((a) => a.label.replace(/^\D+/, '')); // only the amount
  const gone = data.out.filter((x) => !RESUPPLY.test(x.k)), water = data.out.find((x) => x.k.startsWith('Water')).v;

  const boxes = data.nodes.map((n, i) => ({ id: IDS[i], x: n.x, y: n.y, title: n.title, lines: n.val ? [n.val] : [], color: ink(n.color), off: n.color === ABSENT }));
  const arrows = data.arrows.map((a) => ({ d: a.d, label: a.label, lx: a.lx, ly: a.ly, color: ink(a.color), off: a.color === OFF }));
  Object.assign(arrows[2], { lx: 96 }); // clear of the hydrogen arrow
  if (back) arrows[3].label = back; // the short gap has no room for the word water
  if (split) arrows[8].label = `water ${split}`;
  const add = (id, x, title, lines, color) => boxes.push({ id, x, y: 360, tall: 76, title, lines, color, off: !color });
  const pipe = (d, color, label = '', lx = 0, ly = 0) => arrows.push({ d, color, label, lx, ly, at: 'start' });

  // Bottom left: what leaves with the air.
  if (reactor) {
    add('vent', 40, bosch ? 'Solid carbon' : 'Vented outside', bosch ? [gone[0].v] : gone.map((x) => `${x.k.split(' ')[0]} ${x.v}`), LOST);
    pipe('M115 310 L115 360', LOST);
  } else if (regen || stored) {
    add('vent', 40, regen ? 'Vented outside' : 'Used canisters', regen ? [`CO₂ ${co2}`, 'and hydrogen'] : [`hold CO₂ ${co2}`], LOST);
    pipe('M40 60 L20 60 L20 398 L40 398', CO2);
  } else add('vent', 40, 'Nothing leaves', ['CO₂ stays in the cabin']);

  // Bottom middle: what must come in. Bottom right: used water that is not won back.
  add('supply', 285, p.ice ? (stored ? 'Ice and resupply' : 'Ice plant') : 'Resupply', [p.ice ? 'covers lost water' : `water ${water}`, stored && `oxygen ${o2}`].filter(Boolean), NEW);
  pipe('M360 360 L360 310', WATER);
  if (stored) pipe('M360 436 L360 449 L704 449 L704 60 L680 60', OXYGEN);
  add('waste', 530, 'Water lost', [p.rec ? `${missed}% of used water` : 'all used water'], LOST);
  pipe(p.rec ? 'M605 310 L605 360' : 'M435 180 L466 180 L466 398 L530 398', LOST, p.rec ? '' : 'used water', 474, 345);

  const makeUp = p.ice ? 'Your ice plant melts enough ice to replace it.' : `Your base must replace ${water} from its stores.`;
  // Two lines for each box: what it does, and what that means in this base. Then the function to open under Systems.
  const says = {
    crew: [['They breathe oxygen, drink and wash, and give off CO₂ and used water.', `Your crew of ${crew} uses ${drink} of water${o2 ? ` and ${o2} of oxygen` : '. Nothing gives them oxygen yet'}.`]],
    capture: [[b.air === 'none' ? 'It would take CO₂ out of the cabin air.' : 'It takes CO₂ out of the cabin air, so the crew can breathe.',
      b.air === 'none' ? 'You have none, so CO₂ builds up in the cabin.' : `It must catch ${co2} here. ${stored ? 'Each canister works once.' : reactor ? 'The reactor uses it next.' : 'It is then vented outside.'}`], 'air'],
    reactor: [reactor ? [`It joins CO₂ with hydrogen to win back water${bosch ? ' and leaves solid carbon' : '. Methane is left over'}.`, `It gives back ${back} of water, which saves resupply.`]
      : ['It would turn CO₂ and hydrogen back into water.', regen ? 'You have none, so both gases are vented.' : 'You have none. It needs regenerating racks first.'], 'air'],
    tank: [['It feeds the crew' + (regen ? ' and the oxygen maker' : '') + ', and takes clean water back.', `You store ${E.format.number(b.waterT || 0)} t. ${makeUp}`], 'water'],
    recycler: [p.rec ? ['It cleans sweat, wash water and urine until it is fit to drink.', `It gives back ${cleaned}. The other ${missed}% is lost.`]
      : ['It would clean used water until it is fit to drink.', `You have none, so all ${drink} is used once and lost.`], 'water'],
    oxygen: [regen ? ['It splits water with electricity into oxygen and hydrogen.', `It makes ${o2} of oxygen from ${split} of water.`]
      : ['Oxygen brought from Earth in tanks. It cannot be used twice.', stored ? `The crew breathes ${o2}. You carry ${b.airDays || 0} days for a stay of ${days}.` : 'You have none, so the crew has nothing to breathe.'], 'air'],
    vent: [reactor && bosch ? ['The reactor turns CO₂ into solid carbon, like soot.', `It must be cleaned out and stored: ${gone[0].v}.`]
      : reactor ? ['Methane and spare CO₂ leave the base through a valve.', 'They carry away hydrogen and oxygen, so water must be added.']
        : regen ? ['CO₂ and hydrogen leave the base through a valve.', 'A CO₂ reactor would turn part of them back into water.']
          : stored ? ['The canisters hold the CO₂ for good and become waste.', 'New ones must be carried for every day of the stay.']
            : ['No machine takes gas out of the cabin yet.', 'CO₂ stays inside until it harms the crew.'], 'air'],
    supply: [[p.ice ? 'It digs up ice and melts it, so lost water need not come from Earth.' : 'This must come from stores, a new delivery or local ice.',
      stored ? `Oxygen still comes from Earth: ${o2}.` : p.ice ? 'The water tank stays full while the plant runs.' : `Your base needs ${water} of new water.`], p.ice ? 'isru' : 'water'],
    waste: [p.rec ? ['Some water stays behind in salty brine and cannot be won back.', `That is ${missed}% of the used water. ${b.rec === 'r98' ? 'This is the best recycler you can pick.' : 'A brine processor cuts it to 2%.'}`]
      : ['Used water is thrown away, because nothing cleans it.', 'A water recycler would win back 93% or 98% of it.'], 'water']
  };

  const air = choices('air', c, result).figures, wet = choices('water', c, result).figures;
  const lost = [...gone.map((x) => ({ text: outside(x.k), value: x.v, tag: ['K', 'calc'] })),
    { text: 'Used water not won back', value: missed + '%', tag: p.rec ? ['P', 'water'] : ['K', 'calc'] }];
  const supply = [{ text: p.ice ? 'Water from stores (the ice plant makes the rest)' : 'Water', value: water, tag: ['K', 'calc'] },
    !p.ice && { text: `Water over ${days} days, in Simulate`, value: kg(stayWater(c)), tag: ['K', 'calc'] },
    stored && { text: 'Oxygen', value: o2, tag: ['K', 'calc'] },
    stored && air.find((x) => x.text.startsWith('Canisters'))].filter(Boolean);

  // The simulation lets crops and the oxygen plant make oxygen. The engine's loop leaves them out, so say so when it matters.
  const others = [b.crop !== 'none' && 'crops', b.o2isru && 'oxygen plant'].filter(Boolean).join(' and '), [full, next] = result.series.o2;
  let note = '';
  if (regen && others && Math.abs(dailyWater(c) - parseFloat(water)) > 0.06) note = `With it, the base would need only ${dailyWater(c).toFixed(2)} kg of water a day.`;
  if (stored && others && full - next < parseFloat(o2) - 0.06) note = 'With it, the oxygen tanks last longer in Simulate.';
  if (note) note = `This picture leaves out the oxygen from your ${others}. ${note}`;

  return { boxes, arrows, says, lost, supply, note, figures: [...air.slice(0, 2), ...wet.slice(0, 2)] };
}
