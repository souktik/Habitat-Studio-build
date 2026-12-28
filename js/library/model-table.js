// One table for the 62 library models: family, size in metres (length, width, height), and where each size comes from.
// tools/build-library.mjs builds the models from it and the component library shows it. `null` is a height that follows from the stand.
import { MODEL_SOURCES } from './model-sources.js';

const row = (kind) => (name, value, from, why) => ({ name, value, kind, from, why });
const known = row('published'), claim = row('maker claim'), told = row('reported');
const guess = (name, value, why, from) => ({ name, value, kind: 'estimate', from, why }); // `from`: a page that the estimate leans on
const game = (name, value) => ({ name, value, kind: 'game value' });
const OWN = 'own'; // the source that the part already has in the library
const USUAL = 'No size is published. This is the usual size of this part in the library, set from similar hardware.';
const LEGS = 'Not published. Set from the pictures, in proportion to the body.';
const m = (family, size, ...rows) => ({ family, size, rows });

export const MODELS = {
  destiny: m('Rigid modules', [8.5, 4.3, null], known('Length and diameter', '8.5 × 4.3 m', OWN)),
  zarya: m('Rigid modules', [13, 4.1, null], known('Length and diameter', '13.0 × 4.1 m', OWN)),
  haven1: m('Rigid modules', [10.1, 4.4, null], told('Length and diameter', '10.1 × 4.4 m', OWN)),
  mph: m('Rigid modules', [6, 3, null], told('Length and diameter', '6 × 3 m', OWN)),
  ihab: m('Rigid modules', [6, 3.2, null], guess('Length and diameter', '6 × 3.2 m', USUAL)),
  halo: m('Rigid modules', [6.1, 3, null], known('Length and diameter', '6.1 × 3.0 m', OWN)),
  tiangong: m('Rigid modules', [15, 4.2, null], guess('Length and diameter', '15 × 4.2 m', USUAL)),
  starlab: m('Rigid modules', [8, 8, null], claim('Diameter', '8 m', OWN), guess('Length', '8 m', 'Not published. Set about as long as it is wide, as in the maker’s pictures.')),
  lunark: m('Folding and soft modules', [3.2, 3.2, 4], told('Height', '4 m', 'designwanted'), guess('Width', '3.2 m', 'Not published. Worked back from the 17.2 m³ inside and the 4 m height.', 'saga')),
  beam: m('Folding and soft modules', [4.01, 3.23, null], known('Length and diameter', '4.0 × 3.2 m', OWN)),
  life285: m('Folding and soft modules', [6, 9, null], claim('Length and diameter', '6 × 9 m', OWN)),
  life1400: m('Folding and soft modules', [16.2, 11, null], claim('Length and diameter', '16.2 × 11 m', OWN)),
  b330: m('Folding and soft modules', [13.7, 6.7, null], guess('Length and diameter', '13.7 × 6.7 m', USUAL)),
  transhab: m('Folding and soft modules', [11, 8, null], known('Length', '11 m', OWN), guess('Diameter', '8 m', USUAL)),
  maxspace: m('Folding and soft modules', [5, 4, null], guess('Length and diameter', '5 × 4 m', USUAL)),
  quest: m('Airlocks', [5.5, 4, null], known('Length and diameter', '5.5 × 4.0 m', OWN)),
  bishop: m('Airlocks', [1.8, 2.014, null], known('Length and diameter', '1.80 × 2.01 m', 'bishop')),
  hlslock: m('Airlocks', [6.6, 3, 3.2], guess('Two chambers', '6.6 × 3 × 3.2 m', USUAL)),
  acls: m('Air and water racks', [1.05, 0.859, 2], known('One station rack', '1.0 × 0.86 × 2.0 m', 'acls')),
  oga: m('Air and water racks', [1.05, 0.859, 2], known('One station rack', '1.05 × 0.86 × 2.0 m', 'rack', 'The size of a station rack. The oxygen generator fills one.')),
  wpa: m('Air and water racks', [2.11, 0.859, 2], known('Two station racks', '2.11 × 0.86 × 2.0 m', 'eclss', 'The two water racks stand side by side.')),
  bpa: m('Air and water racks', [1.16, 0.4, 0.3], guess('Case', '1.16 × 0.40 × 0.30 m', 'The flight unit’s size is not published. Set from the housing of its test unit.', 'brine')),
  hpgt: m('Gas and water tanks', [1.2, 1.15, 1.2], known('Tank diameter', '0.96 m', 'hpgt'), guess('Frame', '1.2 × 1.15 × 1.2 m', 'Not published. Set to clear the tank inside it.')),
  nors: m('Gas and water tanks', [0.47, 0.47, 0.79], known('Tank', '0.47 × 0.79 m', 'nors')),
  gametank: m('Gas and water tanks', [0.67, 0.7, 1.6], game('Diameter and height', '0.67 × 1.6 m')),
  hpgtn: m('Gas and water tanks', [1.24, 1.24, 1.2], known('Tank diameter', '0.96 m', 'hpgt'), guess('Cradle', '1.24 × 1.2 m', 'Not published. Set to clear the tank inside it.')),
  norsn: m('Gas and water tanks', [0.79, 0.47, 0.53], known('Tank', '0.79 × 0.47 m', 'nors'), guess('Cradle height', '0.53 m', 'Not published. Set to clear the tank inside it.')),
  isswater: m('Gas and water tanks', [2.2, 1.15, 1], known('One 44-litre bag', '0.41 × 0.55 m', 'bag'), guess('Rack of 20 bags', '2.2 × 1.15 × 1.0 m', 'Worked out from the size of one bag.', 'bag')),
  rodnik: m('Gas and water tanks', [0.98, 0.6, 0.71], guess('Tank on its stand', '0.98 × 0.6 × 0.71 m', 'The size is not published. Set so that the tank holds its known 210 litres.', 'rodnik')),
  wall: m('Gas and water tanks', [2.45, 0.45, 2.05], game('Wall', '2.45 × 0.45 × 2.05 m')),
  food: m('Food', [1.02, 0.88, 0.88], known('One cargo bag', '0.50 × 0.43 × 0.25 m', 'cargobag'), guess('Stack of 12 bags', '1.02 × 0.88 × 0.88 m', 'Worked out from the size of one bag.', 'cargobag')),
  plants: m('Food', [1.05, 0.86, 2], guess('One rack', '1.05 × 0.86 × 2.0 m', 'A Moon version has no published size. NASA’s plant habitat fits a station rack, so that size is used.', 'aph')),
  irosa: m('Solar power', [6, 2.9, 19.5], known('Wing', '18.2 × 6 m', 'irosa'), guess('Height on a ground stand', '19.5 m', 'The wing flies on the station. The stand is an addition, to show it upright on the ground.')),
  vsat: m('Solar power', [3.6, 2.4, 19.8], claim('Height', '19.8 m', 'vsat'), guess('Width', '3.6 m', 'Not published. The maker says that the base is the size of a small van.', 'vsat')),
  vsat2: m('Solar power', [4.4, 3.2, 20], claim('Height', '20 m', 'lamps'), guess('Width of the sails', '4.4 m', 'Not published. Set from pictures of the test unit.', 'lamps')),
  vsatxl: m('Solar power', [12.5, 7.2, 34], claim('Height and width', '34 × 12.5 m', OWN)),
  lion: m('Batteries and fuel cells', [1.04, 0.94, 0.53], known('Battery', '1.04 × 0.94 × 0.53 m', 'lion')),
  rfc: m('Batteries and fuel cells', [2.4, 1.6, 2.2], guess('Unit', '2.4 × 1.6 × 2.2 m', 'No flight unit exists yet. Set from the layout of NASA’s test article.', 'rfc')),
  hrs: m('Radiators', [23.3, 1.7, null], known('Wing', '23.3 × 3.4 m', 'atcs')),
  fsprad: m('Radiators', [15, 4.7, 9.5], known('Area', '140 to 180 m²', OWN), guess('Two wings', '15 × 9.5 m', 'Set so that both sides of the two wings give an area inside the published range.')),
  fsp40: m('Reactors', [4.7, 3.2, 17.6], guess('Radiator up', '4.7 × 3.2 × 17.6 m', 'The companies have published no size. Set from NASA’s own 40 kW design.', 'fsp40')),
  fsp100: m('Reactors', [36.6, 36.6, 7.8], guess('Radiators open', '36.6 m across, 7.8 m high', 'The new reactor has no published size. Set from NASA’s 1992 study of one this strong.', 'fsp100')),
  lmfsp: m('Reactors', [4, 4, 4.5], guess('Across and high', '4 × 4.5 m', 'Not published. Set from the maker’s pictures and smaller NASA reactors.')),
  sr1: m('Reactors', [17.6, 7.9, 4], guess('Spacecraft', '17.6 × 7.9 m', 'Not published. Set from pictures and the size of the Gateway power module.')),
  axemu: m('Spacesuits', [0.93, 0.81, 1.95], guess('Height', '1.95 m', 'A suit fits its wearer. Set for a person 1.8 m tall, with a helmet and boots.')),
  wangyu: m('Spacesuits', [0.86, 0.65, 1.9], guess('Height', '1.9 m', 'A suit fits its wearer. Set for a person 1.8 m tall, with a helmet and boots.')),
  orlan: m('Spacesuits', [0.82, 0.5, 1.8], known('Suit', '0.82 × 0.50 × 1.80 m', 'orlan')),
  cruiser: m('Rovers', [6, 5.2, 3.8], known('Length, width and height', '6.0 × 5.2 × 3.8 m', OWN)),
  clv1: m('Rovers', [4, 2.3, 2.6], claim('Length, width and height', '4.0 × 2.3 × 2.6 m', 'flex')),
  outpost: m('Rovers', [3.5, 1.9, 2], guess('Length, width and height', '3.5 × 1.9 × 2.0 m', 'Not published. Set from pictures, beside the Apollo rover, 3.1 m long.')),
  tansuo: m('Rovers', [3, 1.7, 1.75], guess('Length, width and height', '3.0 × 1.7 × 1.75 m', 'Not published. Set from pictures with crew aboard.')),
  mk1: m('Landers', [5.4, 5.4, 8.05], known('Height and diameter', '8.05 × 3.08 m', 'mk1'), guess('Leg span', '5.4 m', LEGS)),
  mk2: m('Landers', [9, 9, 16], known('Height', '16 m', 'mk2'), guess('Diameter', '6.9 m', 'Set to fit the 7 m nose cone of its rocket.', 'fairing'), guess('Leg span', '9 m', LEGS)),
  hls: m('Landers', [10.9, 12.4, 52], known('Height', '52 m', 'hls'), known('Diameter', '9 m', 'starship'), guess('Leg span', '12.4 m', LEGS)),
  argonaut: m('Landers', [4.5, 4.5, 6], known('Height and width', '6 × 4.5 m', 'argonaut')),
  ghost: m('Landers', [3.5, 3.5, 2], known('Height and width', '2 × 3.5 m', 'ghost')),
  lanyue: m('Landers', [6.6, 4.4, 7], told('Cabin diameter', '2.7 m', 'lanyue'), guess('Height', '7 m', LEGS), guess('Width over the solar wings', '6.6 m', LEGS)),
  olympus: m('Printed shells', [16, 16, 9], guess('Across and high', '16 × 9 m', 'Not published. Set from the 16 m circle dug out for it in the design paper.', 'olympus')),
  dshape: m('Printed shells', [16.6, 9.8, 6.6], guess('Dome and entrance', '16.6 × 9.8 × 6.6 m', 'Worked out from the study: a 10 × 5 m inflatable under 0.8 to 1.5 m of printed soil.', 'dshape')),
  carbo: m('Oxygen from soil', [3.4, 1.9, 2.9], known('Main mirror', '1.71 m across', 'carbo'), guess('Unit', '3.4 × 1.9 × 2.9 m', 'Not published. Set around the mirror.', 'carbo')),
  alchemist: m('Oxygen from soil', [3.2, 2, 2.6], guess('Unit', '3.2 × 2.0 × 2.6 m', 'Not published. Set from pictures of the workshop equipment.')),
  moxie: m('Oxygen from soil', [0.24, 0.24, 0.31], known('Unit', '0.24 × 0.24 × 0.31 m', 'moxie'))
};

// The rows for one part, each with the source box that its tag opens: [name, value, kind, { title, says, url }].
export function modelRows(part, name) {
  return MODELS[part.id].rows.map((r) => {
    const value = r.value.replaceAll(' ', '\u00a0'), [title, url] = MODEL_SOURCES[r.from] || [part.srcName || name, r.kind === 'estimate' ? '' : part.src];
    if (r.kind === 'game value') return [r.name, value, r.kind, { title: name, says: 'Made up for the training game. It is not a real product.' }];
    if (r.kind === 'estimate') return [r.name, value, r.kind, MODEL_SOURCES[r.from] ? { title, says: r.why, url } : { title: 'Our estimate', says: r.why }];
    return [r.name, value, r.kind, { title, says: r.why || `The size of ${name}, from the source below.`, url }];
  });
}
