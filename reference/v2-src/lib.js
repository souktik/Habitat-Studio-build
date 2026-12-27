// ================= Component library (from version 1): data, drawings and sizing =================
const LIB = (() => {
const P = 'published', C = 'maker claim', R = 'reported', E = 'estimate', G = 'game value', K = 'calculated';
const W = 'https://en.wikipedia.org/wiki/';
const NT = 'https://ntrs.nasa.gov/api/citations/';
const TT = 'https://ttu-ir.tdl.org/';

const CATS = [
  ['core', 'Core', 'Core modules', 'M9 9H23a7 7 0 0 1 0 14H9a7 7 0 0 1 0-14ZM11 16h.1M21 16h.1'],
  ['inflatable', 'Inflatable', 'Inflatables', 'M3 16c0-7 6-10 13-10s13 3 13 10-6 10-13 10S3 23 3 16ZM11 7v18M21 7v18'],
  ['airlock', 'Airlock', 'Airlocks', 'M7 5h18v22H7ZM16 11a5 5 0 1 0 0 10a5 5 0 1 0 0-10'],
  ['air', 'Air', 'Air systems', 'M4 11h16a4 4 0 1 0-4-4M4 17h22a4 4 0 1 1-4 4M4 23h10'],
  ['water', 'Recycler', 'Water recyclers', 'M16 5c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14Z'],
  ['o2', 'Oxygen', 'Oxygen tanks', 'M11 10a5 5 0 0 1 10 0v15a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3ZM14 4h4'],
  ['n2', 'Nitrogen', 'Nitrogen tanks', 'M16 6a10 10 0 1 0 0 20a10 10 0 1 0 0-20M12 20v-8l8 8v-8'],
  ['wtank', 'Water tank', 'Water tanks', 'M8 6h16v20H8ZM8 14c4-3 8 3 16 0'],
  ['food', 'Food', 'Food', 'M5 12h22v14H5ZM5 19h22M12 6h8v6'],
  ['solar', 'Solar', 'Solar arrays', 'M9 4h14v18H9ZM9 10h14M9 16h14M16 22v7M11 29h10'],
  ['battery', 'Battery', 'Batteries and fuel cells', 'M4 10h22v12H4ZM26 14h3v4h-3M8 14v4M13 14v4'],
  ['radiator', 'Radiator', 'Radiators', 'M5 5v22M11 5v22M17 5v22M23 5v22M5 16h22'],
  ['fission', 'Fission', 'Fission power', 'M16 13a3 3 0 1 0 0 6a3 3 0 1 0 0-6M16 4v5M16 23v5M5 10l4 3M23 19l4 3M5 22l4-3M23 13l4-3'],
  ['suit', 'Spacesuit', 'Spacesuits', 'M16 4a5 5 0 1 0 0 10a5 5 0 1 0 0-10M9 16h14v8H9ZM12 24v5M20 24v5'],
  ['rover', 'Rover', 'Rovers', 'M5 12h22v8H5ZM9 22a3 3 0 1 0 0 6a3 3 0 1 0 0-6M23 22a3 3 0 1 0 0 6a3 3 0 1 0 0-6'],
  ['lander', 'Lander', 'Landers', 'M11 6h10v15H11ZM11 17l-6 10M21 17l6 10M13 21l-1 4h8l-1-4'],
  ['isru', 'Regolith', 'Regolith and local resources', 'M3 26a13 13 0 0 1 26 0ZM8 26a8 8 0 0 1 16 0']
];

const tech = (id, cats, kind, shape, name, maker, status, key, b, facts, src, srcName) => ({ id, cats: cats.split(' '), kind, shape, name, maker, status, key, b, facts, src, srcName });

const TECH = [
  tech('destiny', 'core', 'module', 'cyl', 'Destiny lab', 'Boeing · NASA', 'Flown', '104.8 m³ · 14.5 t', { L: 8.5, D: 4.3, mass: 14.5, mt: P, vol: 104.8, vt: P, type: 'cyl' }, [['Launched', '2001', P], ['Size', '8.5 × 4.3 m', P]], W + 'Destiny_(ISS_module)', 'Wikipedia'),
  tech('zarya', 'core', 'module', 'cyl', 'Zarya (FGB)', 'Khrunichev · Russia', 'Flown', '71.5 m³ · 25 t', { L: 13, D: 4.1, mass: 25, mt: P, vol: 71.5, vt: P, type: 'cyl' }, [['Launched', '1998 on Proton', P], ['Size', '13.0 × 4.1 m', P]], 'https://nss.org/wp-content/uploads/2017/07/ISS-International-Space-Station-03-Elements.pdf', 'NSS ISS elements'),
  tech('haven1', 'core', 'module', 'cyl', 'Haven-1', 'Vast · USA', 'In development', '80 m³ · 14 t', { L: 10.1, D: 4.4, mass: 14, mt: R, vol: 80, vt: C, type: 'cyl' }, [['Launch', '2027 target', C], ['Habitable', '45 m³', C], ['Size', '10.1 × 4.4 m', R]], 'https://vastspace.com/roadmap', 'Vast roadmap'),
  tech('mph', 'core', 'module', 'cyl', 'Surface habitat (MPH)', 'Thales Alenia Space · Italy', 'In development', '6 × 3 m · 15 t', { L: 6, D: 3, mass: 15, mt: R, vol: 42, vt: E, type: 'cyl' }, [['Built for', 'Italian Space Agency', R], ['Where', 'Lunar surface', R], ['Volume', 'from outer size', E]], 'https://europeanspaceflight.com/thales-program-manager-shares-italian-lunar-habitat-details/', 'European Spaceflight'),
  tech('ihab', 'core', 'module', 'cyl', 'Lunar I-Hab', 'Thales Alenia · ESA + JAXA', 'Paused', '36 m³ · ≤10 t', { L: 6, D: 3.2, mass: 10, mt: P, vol: 36, vt: P, type: 'cyl' }, [['Habitable', '10 m³', P], ['Plan', 'Gateway paused 2026', P], ['Size', 'assumed for drawing', E]], W + 'Lunar_I-Hab', 'Wikipedia'),
  tech('halo', 'core', 'module', 'cyl', 'HALO', 'Northrop Grumman', 'Paused', '41.1 m³ · 8–9 t', { L: 6.1, D: 3, mass: 8.5, mt: R, vol: 41.1, vt: P, type: 'cyl' }, [['Size', '6.1 × 3.0 m', P], ['Mass', '8 to 9 t', R], ['Plan', 'Gateway paused 2026', P]], W + 'Habitation_and_Logistics_Outpost', 'Wikipedia'),
  tech('tiangong', 'core', 'module', 'cyl', 'Tiangong module', 'CAST · China', 'Flown', '≈113 m³ each', { L: 15, D: 4.2, mass: 33, mt: E, vol: 113, vt: E, type: 'cyl' }, [['Station', '3 modules, about 100 t', P], ['Station volume', '340 m³ (122 habitable)', P], ['Per module', 'station ÷ 3', E]], 'https://www.wikipedia.org/wiki/China_Space_Station', 'Wikipedia'),
  tech('starlab', 'core', 'module', 'cyl', 'Starlab', 'Voyager + Airbus', 'In development', '≈400 m³ · 8 m wide', { L: 8, D: 8, mass: null, mt: E, vol: 400, vt: C, type: 'cyl' }, [['Launch', '2029 on Starship', C], ['Diameter', '8 m', C], ['Mass', 'not published', '']], 'https://www.aol.com/articles/private-space-station-companies-offer-102600732.html', 'AOL'),
  tech('lunark', 'core', 'origami', 'origami', 'LUNARK origami', 'SAGA Space Architects', 'Concept', '2.8 → 17 m³ · 1.7 t', { type: 'origami' }, [['Prototype', 'Tested in Greenland 2020', R], ['Unfolds', '2.8 to 17 m³', R], ['Mass', '1.7 t', R]], 'https://www.sciencetimes.com', 'sciencetimes.com (site)'),

  tech('beam', 'inflatable core', 'inflatable', 'inflat', 'BEAM', 'Bigelow Aerospace', 'Flown', '16 m³ · 1.4 t', { L: 4.01, D: 3.23, mass: 1.413, mt: P, vol: 16, vt: P, type: 'inflatable' }, [['On ISS since', '2016', P], ['Size', '4.0 × 3.2 m', P]], W + 'Bigelow_Expandable_Activity_Module', 'Wikipedia'),
  tech('life285', 'inflatable core', 'inflatable', 'inflat', 'LIFE 285', 'Sierra Space', 'In development', '285 m³', { L: 6, D: 9, mass: null, vol: 285, vt: C, type: 'inflatable' }, [['Size', '6 × 9 m', C], ['Rocket fairing', '5 m', C], ['Mass', 'not published', '']], 'https://www.sierraspace.com/commercial-space-stations/life-space-habitat/', 'Sierra Space'),
  tech('life1400', 'inflatable', 'inflatable', 'inflat', 'LIFE 1400', 'Sierra Space', 'Concept', '1,400 m³', { L: 16.2, D: 11, mass: null, vol: 1400, vt: C, type: 'inflatable' }, [['Size', '16.2 × 11 m', C], ['Rocket fairing', '7 m', C], ['Mass', 'not published', '']], 'https://www.sierraspace.com/commercial-space-stations/life-space-habitat/', 'Sierra Space'),
  tech('b330', 'inflatable', 'inflatable', 'inflat', 'B330', 'Bigelow Aerospace', 'Cancelled', '330 m³ · 23 t', { L: 13.7, D: 6.7, mass: 23, mt: C, vol: 330, vt: C, type: 'inflatable' }, [['Status', 'Never flown', P], ['Size', 'assumed for drawing', E]], W + 'B330', 'Wikipedia'),
  tech('transhab', 'inflatable', 'inflatable', 'inflat', 'TransHab', 'NASA', 'Cancelled', '340 m³ · 13.2 t', { L: 11, D: 8, mass: 13.2, mt: P, vol: 340, vt: P, type: 'inflatable' }, [['Ended', '2000', P], ['Length', '11 m', P], ['Width', 'assumed for drawing', E]], 'https://www.eoportal.org', 'eoportal.org (site)'),
  tech('maxspace', 'inflatable', 'inflatable', 'inflat', 'Max Space family', 'Max Space · USA', 'In development', '20 to 1,000 m³', { L: 5, D: 4, mass: null, vol: 50, vt: E, type: 'inflatable' }, [['Range planned', '20 to 1,000 m³', C], ['Shown here', 'a 50 m³ size', E]], 'https://www.space.com/max-space-expandable-habitats-moon-mars', 'Space.com'),

  tech('quest', 'airlock', 'airlock', 'lock', 'Quest airlock', 'Boeing · NASA', 'Flown', '34 m³ · 6.1 t', { L: 5.5, D: 4, mass: 6.064, mt: P, vol: 34, vt: P }, [['Launched', '2001', P], ['Size', '5.5 × 4.0 m', P], ['Mass conflict', 'NASA page says 9.9 t', P], ['Suits', 'US and Russian Orlan', P]], W + 'Quest_Joint_Airlock', 'Wikipedia'),
  tech('bishop', 'airlock', 'airlock', 'lock', 'Bishop airlock', 'Voyager · Thales · Boeing', 'Flown', '≈4 m³ · 1.06 t', { L: 1.8, D: 2, mass: 1.059, mt: P, vol: 4, vt: P }, [['Use', 'Equipment only, no crew', P], ['Max payload', '322 kg', C], ['Envelope', '112 × 112 × 127 cm', C]], 'https://voyagertechnologies.com/space-solutions/bishop-airlock/', 'Voyager'),
  tech('hlslock', 'airlock', 'airlock', 'lock', 'Starship airlocks', 'SpaceX', 'In development', '2 airlocks', { L: 3, D: 3, mass: null, vol: 0, pair: true }, [['Where', 'Built into the lander', P], ['Cabin', 'over 600 m³', P], ['Size', 'assumed for drawing', E]], NT + '20260008717/downloads/HLS%20IAC%202026%20FINAL.pdf', 'NASA paper, IAC 2026'),

  tech('acls', 'air', 'airsys', 'rack', 'ACLS', 'Airbus · ESA', 'Flown', '2.5 kg O₂/day', { o2: 2.5, kw: 2.1, water: 3, mass: null }, [['CO₂ removed', '3 kg a day', P], ['Water made', '1.2 kg a day', P], ['Peak power', 'under 4.5 kW', P]], 'https://www.dglr.de/publikationen/2018/480090.pdf', 'DGLR paper'),
  tech('oga', 'air', 'airsys', 'rack', 'Oxygen generator (OGA)', 'Collins · NASA', 'Flown', '5.4 kg O₂/day', { o2: 5.4, kw: null, water: null, mass: 0.5, mt: E }, [['Method', 'Splits water', P], ['Range', '2.3 to 9.2 kg a day', R], ['Mass', '360 to 676 kg', R], ['Made 2007–2023', '11,903 kg of O₂', P]], 'https://ntrs.nasa.gov/citations/20230008013', 'NASA NTRS'),

  tech('wpa', 'water', 'water', 'rack', 'Urine + water processors', 'NASA · Collins', 'Flown', '75–90% from urine', { rec: 90, mass: null }, [['Method', 'Vapour distillation', P], ['Urine recovery', '75 to 90%', P]], 'https://ttu-ir.tdl.org', 'ICES-2017-225 (library site)'),
  tech('bpa', 'water', 'water', 'rack', 'Brine processor', 'Paragon SDC', 'Flown', 'Loop up to 98%', { rec: 98, mass: 0.12, mt: E }, [['Batch', '22.5 L brine in 26 days', P], ['Recovered', '741 kg of water', P], ['Mass', 'from “6× own mass”', E]], TT + 'items/49679f60-2ebc-48d7-913e-4e828d0defe6', 'ICES paper'),

  tech('hpgt', 'o2', 'tank', 'tank', 'ISS gas tank (HPGT)', 'NASA', 'Flown', '94 kg O₂', { gas: 94.3, empty: null, v: 0.43, o2: true, n: 3 }, [['Volume', '0.43 m³', P], ['On ISS', '3 oxygen tanks', P], ['Empty mass', 'not checked', '']], NT + '20200001084/downloads/20200001084.pdf', 'NASA NTRS'),
  tech('nors', 'o2', 'tank', 'tank', 'NORS recharge tank', 'NASA · Orbital ATK', 'Flown', '38 kg O₂', { gas: 38.1, empty: 55.5, v: 0.076, o2: true, n: 4 }, [['Empty mass', '55.5 kg', P], ['Volume', '0.076 m³', P], ['Max pressure', '7,000 psi', P]], NT + '20200001084/downloads/20200001084.pdf', 'NASA NTRS'),
  tech('gametank', 'o2', 'tank', 'tank', 'Training gas tank', 'Game part', 'Game', '100 kg O₂ · $1M', { gas: 100, empty: 40, v: 0.45, o2: true, n: 2, game: true }, [['Filled mass', '0.14 t', G], ['Cost', '$1M each', G]], '', ''),
  tech('hpgtn', 'n2', 'tank', 'tank', 'ISS gas tank (HPGT)', 'NASA', 'Flown', '84 kg N₂', { gas: 84.4, empty: null, v: 0.43, o2: false, n: 2 }, [['Volume', '0.43 m³', P], ['On ISS', '2 nitrogen tanks', P], ['Empty mass', 'not checked', '']], NT + '20200001084/downloads/20200001084.pdf', 'NASA NTRS'),
  tech('norsn', 'n2', 'tank', 'tank', 'NORS recharge tank', 'NASA · Orbital ATK', 'Flown', '28.6 kg N₂', { gas: 28.6, empty: 55.5, v: 0.076, o2: false, n: 4 }, [['Empty mass', '55.5 kg', P], ['Volume', '0.076 m³', P], ['Max pressure', '7,000 psi', P]], NT + '20200001084/downloads/20200001084.pdf', 'NASA NTRS'),

  tech('isswater', 'wtank', 'wtank', 'wtank', 'ISS water reserve', 'NASA', 'Flown', '818 L kept spare', { litres: 818 }, [['Stored in', 'Bags and resupply tanks', P], ['Minimum held', '818 L', P]], TT + 'bitstream/handle/2346/84720/ICES-2019-36.pdf', 'ICES 2019'),
  tech('rodnik', 'wtank', 'unit', 'wtank', 'Rodnik tank', 'Russia · ISS', 'Flown', '35 kg tank', { mass: 0.035, mt: P, litres: 200, n: 4 }, [['Tank mass', '35 kg', P], ['Capacity', 'not checked', ''], ['Drawn as', '200 L', E]], NT + '20150003005/downloads/20150003005.pdf', 'NASA NTRS'),
  tech('wall', 'wtank', 'wtank', 'wtank', 'Water wall', 'Game part', 'Game', 'Water as shielding', { litres: 2000 }, [['Idea', 'Tanks around the bunks', G], ['Tank shell', '+10% mass', E]], '', ''),

  tech('food', 'food', 'food', 'crates', 'Packaged crew food', 'NASA', 'Flown', '1.83 kg a day', {}, [['Planning value', '1.83 kg, with packaging', P]], NT + '20150003005/downloads/20150003005.pdf', 'NASA NTRS'),
  tech('plants', 'food', 'plants', 'plants', 'Plant growth racks', 'NASA · CNSA', 'In development', 'Fresh crops', {}, [['Flown', 'Veggie and APH on ISS', P], ['Planned', 'Chang’e 8 mini ecosystem', P], ['Full diet', 'about 45 m² a person', E]], W + 'Chang%27e_8', 'Wikipedia'),

  tech('irosa', 'solar', 'solar', 'rosa', 'iROSA roll-out wing', 'Redwire', 'Flown', '20 kW · 340 kg', { kw: 20, kt: R, mass: 0.34, mt: R }, [['On ISS since', '2021', R], ['Wing size', 'assumed for drawing', E]], 'https://alistairschofield.substack.com', 'alistairschofield.substack.com (site)'),
  tech('vsat', 'solar', 'solar', 'mast', 'Upright solar mast (VSAT)', 'Astrobotic', 'In development', '10 kW', { kw: 10, kt: C, mass: 0.4, mt: R }, [['Type', 'Upright, sun-tracking', C], ['Mass', '120 to 400 kg', R]], 'https://www.astrobotic.com/astrobotic-awarded-lunar-power-study-with-vsat-xl/', 'Astrobotic'),
  tech('vsat2', 'solar', 'solar', 'mast', 'Lunar mast prototypes', 'Lockheed Martin · Honeybee (Blue Origin)', 'In development', '10 kW', { kw: 10, kt: P, mass: null }, [['Tested', 'Vacuum chamber, 2024', P], ['Mass', 'not published', '']], 'https://ntrs.nasa.gov/citations/20230012849', 'NASA VSAT review'),
  tech('vsatxl', 'solar', 'solar', 'mast', 'VSAT-XL', 'Astrobotic', 'Concept', '50 kW · 34 m tall', { kw: 50, kt: C, mass: null, tall: 34, wide: 12.5 }, [['Size', '34 × 12.5 m', C], ['Mass', 'not published', '']], 'https://www.astrobotic.com/astrobotic-awarded-lunar-power-study-with-vsat-xl/', 'Astrobotic'),

  tech('lion', 'battery', 'battery', 'batt', 'ISS lithium-ion battery', 'NASA · Boeing', 'Flown', '≈15 kWh each', { kwh: 15, kg: 200 }, [['Energy', 'about 15 kWh', P], ['Mass', 'about 200 kg', E]], NT + '20170004112/downloads/20170004112.pdf', 'NASA NTRS'),
  tech('rfc', 'battery', 'rfc', 'rack', 'Regenerative fuel cell', 'NASA', 'In development', 'H₂ + O₂ storage', {}, [['How', 'Recharged by solar', P], ['With VSAT', '10 kW into shadow', P], ['Mass', 'not published', '']], 'https://www.nasa.gov/lunar-surface-technology/', 'NASA'),

  tech('hrs', 'radiator', 'radiator', 'radiator', 'ISS radiator wing', 'NASA', 'Flown', '≈11.7 kW each', { kw: 11.7, area: 79, kg: 10 }, [['Size', '23.3 × 3.4 m', R], ['Six wings', '70 kW in total', R], ['Mass per m²', '10 kg (you can edit)', E]], 'https://www.vlsi.kr/en/odc-03-vacuum-thermal-radiators-en/', 'vlsi.kr'),
  tech('fsprad', 'radiator', 'reactorRad', 'radiator', 'Reactor radiator', 'NASA design study', 'Concept', '140–180 m²', { area: 160, kg: 10 }, [['For', 'A surface reactor', P], ['Area', '140 to 180 m²', P], ['Mass per m²', '10 kg (you can edit)', E]], 'https://ntrs.nasa.gov/citations/20250000841', 'NASA NETS 2025'),

  tech('fsp40', 'fission', 'reactor', 'reactor', 'Fission unit, 40 kW', 'Lockheed · Westinghouse · IX', 'Concept', '40 kW · under 6 t', { kw: 40, kt: P, mass: 6, mt: P }, [['IX is', 'Intuitive Machines + X-energy', P], ['Design life', '10 years', P]], 'https://arxiv.org/pdf/2408.05823', 'arXiv review'),
  tech('fsp100', 'fission', 'reactor', 'reactor', 'Moon reactor, 100 kW', 'NASA + US Energy Dept', 'In development', '100 kW by 2030', { kw: 100, kt: P, mass: 15, mt: E }, [['Target', 'Ready to launch by 2030', P], ['Fits', 'a 15 t class lander', R], ['Mass', '15 t upper bound', E]], 'https://www.neimagazine.com/news/nasa-act-mandates-moon-reactor/', 'NEI Magazine'),
  tech('lmfsp', 'fission', 'reactor', 'reactor', 'Small reactor', 'Lockheed Martin', 'Concept', '5–10 kW', { kw: 10, kt: C, mass: null }, [['Start', '5 to 10 kW', C], ['Mass', 'not published', '']], 'https://newspaceeconomy.ca/2026/04/07/nasas-fission-surface-power-project/', 'New Space Economy'),
  tech('sr1', 'fission', 'reactor', 'reactor', 'SR-1 Freedom', 'NASA · reuses Gateway power module', 'In development', 'over 20 kW, in space', { kw: 20, kt: P, mass: null }, [['Use', 'Deep space, not surface', P], ['Announced', 'March 2026', P]], W + 'Space_Reactor%E2%80%911_Freedom', 'Wikipedia'),

  tech('axemu', 'suit', 'suit', 'suit', 'AxEMU', 'Axiom Space', 'In development', 'Up to 8 h outside', { hrs: 8 }, [['First Moon use', 'about 2028', R], ['Weight', '9 kg lighter than Apollo', C], ['Walk length', 'up to 8 h', C]], 'https://www.digitaltrends.com/space/next-gen-lunar-spacesuit-redefines-mobility/', 'Digital Trends'),
  tech('wangyu', 'suit', 'suit', 'suit', 'Wangyu', 'CMSA · China', 'In development', 'China’s Moon suit', { hrs: 8 }, [['Named', 'February 2025', R], ['Specs', 'not published', '']], 'https://www.space.com/china-names-spacesuit-moon-rover-wangyu-tansuo', 'Space.com'),
  tech('orlan', 'suit', 'suit', 'suit', 'Orlan', 'Zvezda · Russia', 'Flown', 'Orbit only', { hrs: 6 }, [['Used with', 'Quest and Russian airlocks', P], ['Specs', 'not checked', '']], 'https://www.nasa.gov/international-space-station/quest-airlock/', 'NASA'),

  tech('cruiser', 'rover', 'rover', 'rover', 'Lunar Cruiser', 'Toyota · JAXA', 'In development', 'Pressurised · 2 crew', { mass: 15, mt: P, speed: 15, seats: 2, L: 6, H: 3.8 }, [['Size', '6 m long, 5 m wide', P], ['Height', '3.8 to 5 m, sources differ', R], ['Mass', '15 t or more', P], ['Top speed', '15 km/h', P]], 'https://toyotatimes.jp/en/toyota_news/1039.html', 'Toyota Times'),
  tech('clv1', 'rover', 'rover', 'ltv', 'CLV-1 (FLEX)', 'Astrolab · Axiom', 'In development', 'Open · ≈0.9 t', { mass: 0.9, mt: R, speed: 10, seats: 2, L: 3.5, H: 2 }, [['NASA award', '$219M', R], ['Speed', 'over 6 mph', R], ['Size', 'assumed for drawing', E]], 'https://shuttertothestars.com', 'shuttertothestars.com (site)'),
  tech('outpost', 'rover', 'rover', 'ltv', 'Lunar Outpost rover', 'Lunar Outpost · USA', 'In development', 'Open terrain vehicle', { mass: null, speed: null, seats: 2, L: 3.5, H: 2 }, [['NASA award', '$220M', R], ['Specs', 'not published', '']], 'https://shuttertothestars.com', 'shuttertothestars.com (site)'),
  tech('tansuo', 'rover', 'rover', 'ltv', 'Tansuo', 'CMSA · China', 'In development', 'Open · 200 kg', { mass: 0.2, mt: R, speed: null, seats: 2, L: 3, H: 1.7 }, [['Range', '10 km', R], ['Mass', '200 kg', R]], 'https://space.com/china-moon-lander-rover-spacesuit-astronauts', 'Space.com'),

  tech('mk1', 'lander', 'lander', 'lander', 'Blue Moon Mk1', 'Blue Origin', 'In development', '3 t to the Moon', { cap: 3, ct: C, H: 8 }, [['Rocket', 'New Glenn', C], ['Height', 'assumed for drawing', E]], 'https://www.blueorigin.com/blue-moon', 'Blue Origin'),
  tech('mk2', 'lander', 'lander', 'lander', 'Blue Moon Mk2 cargo', 'Blue Origin', 'In development', '30 t one way', { cap: 30, ct: C, H: 16 }, [['Reusable', '20 t', C], ['One way', '30 t', C], ['Height', 'assumed for drawing', E]], 'https://www.blueorigin.com/blue-moon', 'Blue Origin'),
  tech('hls', 'lander', 'lander', 'lander', 'Starship HLS cargo', 'SpaceX', 'In development', '15 t contract', { cap: 15, ct: P, H: 50, alt: 100, altTag: C }, [['NASA cargo need', '15 t', P], ['SpaceX figure', 'up to 100 t', C], ['Height', 'assumed for drawing', E]], NT + '20260008717/downloads/HLS%20IAC%202026%20FINAL.pdf', 'NASA paper, IAC 2026'),
  tech('argonaut', 'lander', 'lander', 'lander', 'Argonaut', 'Thales Alenia · ESA', 'In development', '1.5 t to the Moon', { cap: 1.5, ct: P, H: 6 }, [['Launch mass', '9.9 t', P], ['Height', 'assumed for drawing', E]], W + 'Argonaut_(lunar_lander)', 'Wikipedia'),
  tech('ghost', 'lander', 'lander', 'lander', 'Blue Ghost', 'Firefly Aerospace', 'Flown', '150 kg', { cap: 0.15, ct: P, H: 2 }, [['Payload', '150 kg', P], ['Height', 'assumed for drawing', E]], W + 'Firefly_Aerospace_Blue_Ghost', 'Wikipedia'),
  tech('lanyue', 'lander', 'crewlander', 'lander', 'Lanyue', 'CAST · China', 'In development', '2 crew · 26 t', { mass: 26, H: 7 }, [['Crew', '2', R], ['Launch mass', '26 t', R], ['Height', 'assumed for drawing', E]], W + 'Lanyue', 'Wikipedia'),

  tech('olympus', 'isru core', 'shield', 'dome', 'Olympus printed shell', 'ICON', 'In development', 'Laser-melted regolith', { type: 'regolith' }, [['How', 'Lasers melt the soil', R], ['NASA contract', '$57.2M', R]], 'https://www.spaceinvestments.io', 'spaceinvestments.io (site)'),
  tech('dshape', 'isru core', 'shield', 'dome', 'Printed dome', 'ESA · Foster + Partners', 'Concept', '1.5 t test block', { type: 'regolith' }, [['Study', '2013', P], ['Built', '1.5 t demo block', P]], 'https://orbitcodex.com', 'orbitcodex.com (site)'),
  tech('carbo', 'isru', 'isru', 'isru', 'Carbothermal reactor', 'Sierra Space · NASA', 'In development', 'O₂ from soil', { y: 20, yt: R }, [['Heat', 'Concentrated sunlight', P], ['Yield', 'over 20% of soil mass', R], ['Readiness', 'TRL 6', R]], 'https://www.lyon-industries.no', 'lyon-industries.no (site)'),
  tech('alchemist', 'isru', 'isru', 'isru', 'Blue Alchemist', 'Blue Origin', 'In development', 'O₂, metal, solar cells', { y: 20, yt: E }, [['How', 'Molten regolith electrolysis', P], ['Makes', 'Oxygen, metals, solar cells', C], ['Design review', 'passed 2025', C]], 'https://phys.org/news/2025-09-blue-alchemist-closer-sustainable-infrastructure.html', 'Phys.org'),
  tech('moxie', 'isru air', 'unit', 'rack', 'MOXIE (Mars)', 'MIT · NASA', 'Flown', '122 g of O₂', { mass: null, n: 1 }, [['Where', 'On Mars, on a rover', P], ['Made in total', '122 g of oxygen', R]], 'https://stateofthefuture.io', 'stateofthefuture.io (site)')
];

/* Rough estimates for figures nobody has published, so every part can be totalled. Masses in tonnes. */
const FILL = {
  starlab: { mass: 70, mt: E },
  hlslock: { mass: 5, mt: E, vol: 24, vt: E },
  acls: { mass: 0.75, mt: E },
  oga: { kw: 1.5, water: 6.1, kwEst: true, waterEst: true },
  wpa: { mass: 1.4, mt: E },
  hpgt: { empty: 240, emptyEst: true },
  hpgtn: { empty: 240, emptyEst: true },
  vsat2: { mass: 0.4, mt: E },
  vsatxl: { mass: 2, mt: E },
  lmfsp: { mass: 3, mt: E },
  sr1: { mass: 8, mt: E },
  axemu: { kg: 150 }, wangyu: { kg: 130 }, orlan: { kg: 120 },
  outpost: { mass: 1, mt: E, speed: 12, speedEst: true },
  tansuo: { speed: 10, speedEst: true },
  moxie: { mass: 0.017, mt: E }
};
const GUESS = {
  starlab: '≈70 t', life285: '≈17 t', life1400: '≈84 t', hpgt: '≈240 kg', hpgtn: '≈240 kg', rodnik: '≈200 L',
  vsat2: '≈400 kg', vsatxl: '≈2 t', rfc: '≈2.5 kg per kWh', lmfsp: '≈3 t', wangyu: '≈130 kg, 8 h walks',
  orlan: '≈120 kg, 6 h walks', outpost: '≈1 t, 12 km/h'
};
TECH.forEach((t) => {
  Object.assign(t.b, FILL[t.id] || {});
  t.facts = t.facts.map((f) => /^not (published|checked)$/.test(f[1]) && GUESS[t.id] ? [f[0], GUESS[t.id], E] : f);
});

const TONE = { 'Flown': '#A9D18E', 'In development': '#D0E3FF', 'Concept': '#8E99AE', 'Paused': '#FFB86B', 'Cancelled': '#FFB86B', 'Game': '#F6F6F6' };
const TAGTONE = { 'published': '#A9D18E', 'maker claim': '#D0E3FF', 'reported': '#D0E3FF', 'estimate': '#FFB86B', 'game value': '#C9D3D6', 'calculated': '#C9D3D6' };

const num = (n, d) => Number(n.toFixed(d === undefined ? 1 : d)).toLocaleString('en-US');
const tn = (t) => t >= 1 ? num(t, 1) + ' t' : num(t * 1000, 0) + ' kg';
const r2 = (n) => Math.round(n * 100) / 100;

/* ---------- drawings: units are metres, ground at y = 0 ---------- */
const box = (x, y, w, h) => 'M' + r2(x) + ' ' + r2(y) + 'h' + r2(w) + 'v' + r2(h) + 'h' + r2(-w) + 'Z';
const circ = (x, y, r) => 'M' + r2(x - r) + ' ' + r2(y) + 'a' + r2(r) + ' ' + r2(r) + ' 0 1 0 ' + r2(2 * r) + ' 0a' + r2(r) + ' ' + r2(r) + ' 0 1 0 ' + r2(-2 * r) + ' 0Z';
const seg = (x1, y1, x2, y2) => 'M' + r2(x1) + ' ' + r2(y1) + 'L' + r2(x2) + ' ' + r2(y2);
const rbox = (x, y, w, h, r) => 'M' + r2(x + r) + ' ' + r2(y) + 'h' + r2(w - 2 * r) + 'a' + r2(r) + ' ' + r2(r) + ' 0 0 1 ' + r2(r) + ' ' + r2(r) + 'v' + r2(h - 2 * r) + 'a' + r2(r) + ' ' + r2(r) + ' 0 0 1 ' + r2(-r) + ' ' + r2(r) + 'h' + r2(2 * r - w) + 'a' + r2(r) + ' ' + r2(r) + ' 0 0 1 ' + r2(-r) + ' ' + r2(-r) + 'v' + r2(2 * r - h) + 'a' + r2(r) + ' ' + r2(r) + ' 0 0 1 ' + r2(r) + ' ' + r2(-r) + 'Z';
const many = (n, max) => Math.max(1, Math.min(n, max));

function draw(t, v) {
  const b = t.b;
  let body = '', lines = '', acc = '', w = 1, h = 1;
  const s = t.shape;
  if (s === 'cyl') {
    const L = v.len || b.L, D = v.dia || b.D, q = many(v.qty || 1, 6), g = 0.5, r = Math.min(D * 0.28, L * 0.2);
    for (let i = 0; i < q; i++) {
      const x = i * (L + g), y = -D - 0.35;
      body += rbox(x, y, L, D, r);
      for (let k = 1; k < 4; k++) lines += seg(x + L * k / 4, y, x + L * k / 4, y + D);
      lines += seg(x + L * 0.2, -0.35, x + L * 0.16, 0) + seg(x + L * 0.8, -0.35, x + L * 0.84, 0) + circ(x + L * 0.12, y + D / 2, Math.min(0.65, D * 0.18));
      acc += circ(x + L * 0.62, y + D * 0.4, Math.min(0.3, D * 0.08));
    }
    w = q * (L + g) - g; h = D + 0.35;
  } else if (s === 'inflat') {
    const L = b.L, D = b.D, q = many(v.qty || 1, 6), g = 0.6;
    for (let i = 0; i < q; i++) {
      const x = i * (L + g);
      body += 'M' + r2(x) + ' ' + r2(-D / 2) + 'C' + r2(x) + ' ' + r2(-D * 0.92) + ' ' + r2(x + L * 0.18) + ' ' + r2(-D) + ' ' + r2(x + L / 2) + ' ' + r2(-D) + 'S' + r2(x + L) + ' ' + r2(-D * 0.92) + ' ' + r2(x + L) + ' ' + r2(-D / 2) + 'S' + r2(x + L * 0.82) + ' 0 ' + r2(x + L / 2) + ' 0S' + r2(x) + ' ' + r2(-D * 0.08) + ' ' + r2(x) + ' ' + r2(-D / 2) + 'Z';
      [0.22, 0.4, 0.6, 0.78].forEach((f) => { lines += 'M' + r2(x + L * f) + ' ' + r2(-D * 0.97) + 'Q' + r2(x + L * (f + (f - 0.5) * 0.25)) + ' ' + r2(-D / 2) + ' ' + r2(x + L * f) + ' ' + r2(-D * 0.03); });
      lines += seg(x, -D / 2, x + L, -D / 2);
      acc += circ(x + L / 2, -D * 0.68, Math.min(0.4, D * 0.07));
    }
    w = q * (L + g) - g; h = D;
  } else if (s === 'origami') {
    const o = (v.open === undefined ? 100 : v.open) / 100, q = many(v.qty || 1, 6), wd = 1.2 + 2 * o, ht = 3.3;
    for (let i = 0; i < q; i++) {
      const x = i * (3.8), c = x + 1.6;
      const pts = [[c - wd * 0.28, -0.4], [c - wd / 2, -1.4], [c - wd * 0.4, -2.6], [c, -ht - 0.4], [c + wd * 0.4, -2.6], [c + wd / 2, -1.4], [c + wd * 0.28, -0.4]];
      body += 'M' + pts.map((p) => r2(p[0]) + ' ' + r2(p[1])).join('L') + 'Z';
      lines += seg(pts[1][0], pts[1][1], pts[5][0], pts[5][1]) + seg(pts[2][0], pts[2][1], pts[4][0], pts[4][1]) + seg(pts[0][0], -0.4, c, -1.4) + seg(c, -1.4, pts[6][0], -0.4) + seg(pts[1][0], -1.4, c, -2.6) + seg(c, -2.6, pts[5][0], -1.4) + seg(pts[2][0], -2.6, c, -ht - 0.4) + seg(c, -ht - 0.4, pts[4][0], -2.6) + seg(c, -0.4, c, -ht - 0.4) + seg(pts[0][0], -0.4, pts[0][0] - 0.2, 0) + seg(pts[6][0], -0.4, pts[6][0] + 0.2, 0);
      acc += box(c - 0.25, -2.2, 0.5, 0.35);
    }
    w = q * 3.8 - 0.6; h = 3.7;
  } else if (s === 'lock') {
    const L = b.L, D = b.D, q = many(b.pair ? 2 * (v.qty || 1) : (v.qty || 1), 8), g = 0.6;
    for (let i = 0; i < q; i++) {
      const x = i * (L + g);
      body += rbox(x, -D - 0.2, L, D, D * 0.18);
      lines += seg(x + L * 0.62, -D - 0.2, x + L * 0.62, -0.2) + circ(x + L * 0.3, -D / 2 - 0.2, Math.min(D * 0.3, L * 0.22));
      acc += circ(x + L * 0.3, -D / 2 - 0.2, Math.min(0.14, D * 0.08));
    }
    w = q * (L + g) - g; h = D + 0.2;
  } else if (s === 'tank') {
    const n = many(v.count || b.n, 20), r = Math.cbrt(3 * b.v / (4 * Math.PI)), per = 7, f = Math.sqrt((v.fill || 100) / 100);
    for (let i = 0; i < n; i++) {
      const x = (i % per) * r * 2.4, row = Math.floor(i / per), y = -row * r * 3.2;
      body += rbox(x, y - r * 2.8, r * 2, r * 2.8, r * 0.95);
      acc += circ(x + r, y - r * 1.4, r * 0.55 * f);
      lines += seg(x + r, y - r * 2.8, x + r, y - r * 3.05);
    }
    w = Math.min(n, per) * r * 2.4; h = Math.ceil(n / per) * r * 3.2;
  } else if (s === 'wtank') {
    if (t.kind === 'unit') {
      const n = many(v.qty || b.n, 12);
      for (let i = 0; i < n; i++) { const x = (i % 6) * 0.7, y = -Math.floor(i / 6) * 0.75; body += rbox(x, y - 0.65, 0.6, 0.65, 0.2); acc += box(x + 0.08, y - 0.3, 0.44, 0.22); }
      w = Math.min(n, 6) * 0.7; h = Math.ceil(n / 6) * 0.75;
    } else {
      const lit = v.litres || b.litres, d = Math.cbrt(4 * (lit / 1000) / Math.PI);
      body = rbox(0, -d * 1.08, d, d * 1.08, d * 0.15);
      acc = box(d * 0.08, -d * 0.82, d * 0.84, d * 0.74);
      lines = 'M' + r2(d * 0.08) + ' ' + r2(-d * 0.82) + 'q' + r2(d * 0.21) + ' ' + r2(-d * 0.1) + ' ' + r2(d * 0.42) + ' 0t' + r2(d * 0.42) + ' 0';
      w = d; h = d * 1.08;
    }
  } else if (s === 'crates') {
    const kg = (v.crew || 4) * (v.days || 90) * 1.83, n = many(Math.ceil(kg / 80), 48), cols = 12;
    for (let i = 0; i < n; i++) { const x = (i % cols) * 0.55, y = -Math.floor(i / cols) * 0.45; body += box(x, y - 0.4, 0.5, 0.4); lines += seg(x, y - 0.24, x + 0.5, y - 0.24); if (i % 5 === 0) acc += box(x + 0.18, y - 0.16, 0.14, 0.1); }
    w = Math.min(n, cols) * 0.55; h = Math.ceil(n / cols) * 0.45;
  } else if (s === 'plants') {
    const area = v.area || 20, n = many(Math.ceil(area / 4), 12);
    for (let i = 0; i < n; i++) {
      const x = i * 1.3;
      lines += seg(x, 0, x, -2.1) + seg(x + 1.1, 0, x + 1.1, -2.1);
      [0.3, 0.9, 1.5].forEach((y) => { body += box(x, -y, 1.1, 0.12); for (let k = 0; k < 4; k++) acc += 'M' + r2(x + 0.15 + k * 0.26) + ' ' + r2(-y - 0.12) + 'q-0.14 -0.28 0.04 -0.36q0.2 0.1 -0.04 0.36Z'; });
      lines += seg(x, -2.1, x + 1.1, -2.1);
    }
    w = n * 1.3 - 0.2; h = 2.1;
  } else if (s === 'rack') {
    let n = v.qty || 1;
    if (t.kind === 'airsys') n = Math.ceil((v.crew || 4) * 0.84 / b.o2) + (v.spare === undefined ? 1 : v.spare);
    if (t.kind === 'rfc') n = 2;
    n = many(n, 10);
    for (let i = 0; i < n; i++) {
      const x = i * 1.25;
      body += rbox(x, -2.0, 1.05, 2.0, 0.08);
      lines += seg(x, -1.35, x + 1.05, -1.35) + seg(x, -0.7, x + 1.05, -0.7) + circ(x + 0.3, -1.02, 0.18) + circ(x + 0.75, -1.02, 0.18) + seg(x + 0.3, -1.2, x + 0.75, -1.2);
      acc += box(x + 0.12, -1.85, 0.5, 0.14) + circ(x + 0.85, -1.78, 0.07);
    }
    w = n * 1.25 - 0.2; h = 2;
  } else if (s === 'mast') {
    const n = many(v.count || 1, 8), tall = b.tall || 14, wide = b.wide || 5, g = wide * 0.35;
    for (let i = 0; i < n; i++) {
      const x = i * (wide + g), c = x + wide / 2;
      body += box(x, -tall - 3, wide, tall);
      for (let k = 1; k < 8; k++) lines += seg(x, -tall - 3 + tall * k / 8, x + wide, -tall - 3 + tall * k / 8);
      lines += seg(c, 0, c, -tall - 3) + seg(c, -1.6, c - 1.4, 0) + seg(c, -1.6, c + 1.4, 0);
      acc += box(c - 0.3, -2, 0.6, 0.5);
    }
    w = n * (wide + g) - g; h = tall + 3;
  } else if (s === 'rosa') {
    const n = many(v.count || 1, 8);
    for (let i = 0; i < n; i++) {
      const x = i * 7.4;
      body += box(x, -21, 6, 19);
      for (let k = 1; k < 10; k++) lines += seg(x, -21 + k * 1.9, x + 6, -21 + k * 1.9);
      lines += seg(x + 3, 0, x + 3, -21);
      acc += circ(x + 3, -1.6, 0.6);
    }
    w = n * 7.4 - 1.4; h = 21;
  } else if (s === 'batt') {
    const n = many(Math.ceil((v.load || 10) * (v.hours || 100) / (b.kwh * 0.8)), 96), cols = 16;
    for (let i = 0; i < n; i++) { const x = (i % cols) * 1.05, y = -Math.floor(i / cols) * 0.55; body += box(x, y - 0.5, 0.95, 0.5); acc += box(x + 0.1, y - 0.4, 0.3, 0.1); lines += seg(x + 0.55, y - 0.35, x + 0.82, y - 0.35); }
    w = Math.min(n, cols) * 1.05; h = Math.ceil(n / cols) * 0.55;
  } else if (s === 'radiator') {
    const n = t.kind === 'reactorRad' ? many((v.qty || 1) * 2, 8) : many(Math.ceil((v.heat || 25) / b.kw), 26);
    const tall = t.kind === 'reactorRad' ? 11.4 : 23.3, wide = t.kind === 'reactorRad' ? 7 : 3.4;
    for (let i = 0; i < n; i++) {
      const x = i * (wide + 1);
      body += box(x, -tall - 1, wide, tall);
      for (let k = 1; k < 8; k++) lines += seg(x, -1 - tall * k / 8, x + wide, -1 - tall * k / 8);
      lines += seg(x + wide / 2, 0, x + wide / 2, -1);
      acc += box(x + wide * 0.45, -tall - 1, wide * 0.1, tall);
    }
    lines += seg(wide / 2, -0.5, (n - 1) * (wide + 1) + wide / 2, -0.5);
    w = n * (wide + 1) - 1; h = tall + 1;
  } else if (s === 'reactor') {
    const q = many(v.qty || 1, 4), wing = Math.sqrt(b.kw * 4.5 / 2), one = wing * 2 + 3;
    for (let i = 0; i < q; i++) {
      const x = i * (one + 2), c = x + one / 2, wh = wing;
      body += box(c - 1.5 - wing, -wh - 1.5, wing, wh) + box(c + 1.5, -wh - 1.5, wing, wh) + rbox(c - 0.9, -3.4, 1.8, 3.4, 0.4);
      for (let k = 1; k < 4; k++) lines += seg(c - 1.5 - wing, -1.5 - wh * k / 4, c - 1.5, -1.5 - wh * k / 4) + seg(c + 1.5, -1.5 - wh * k / 4, c + 1.5 + wing, -1.5 - wh * k / 4);
      lines += seg(c - 1.5, -2, c - 0.9, -2) + seg(c + 0.9, -2, c + 1.5, -2);
      acc += circ(c, -1.3, 0.5);
    }
    w = q * (one + 2) - 2; h = Math.max(wing + 1.5, 3.4);
  } else if (s === 'suit') {
    const n = many(v.suits || 2, 8);
    for (let i = 0; i < n; i++) {
      const c = i * 1.4 + 0.6;
      body += circ(c, -1.72, 0.27) + rbox(c - 0.36, -1.45, 0.72, 0.72, 0.16) + rbox(c - 0.3, -0.73, 0.25, 0.73, 0.08) + rbox(c + 0.05, -0.73, 0.25, 0.73, 0.08) + rbox(c - 0.58, -1.38, 0.2, 0.75, 0.08) + rbox(c + 0.38, -1.38, 0.2, 0.75, 0.08);
      lines += box(c + 0.2, -1.55, 0.3, 0.8);
      acc += rbox(c - 0.17, -1.84, 0.34, 0.2, 0.08) + box(c - 0.2, -1.25, 0.4, 0.22);
    }
    w = n * 1.4; h = 2;
  } else if (s === 'rover') {
    const q = many(v.qty || 1, 4), L = b.L, H = b.H;
    for (let i = 0; i < q; i++) {
      const x = i * (L + 1);
      body += rbox(x, -H, L, H - 1.0, 0.8);
      [0.14, 0.5, 0.86].forEach((f) => { body += circ(x + L * f, -0.6, 0.6); lines += circ(x + L * f, -0.6, 0.22); });
      lines += seg(x + L * 0.3, -H, x + L * 0.3, -1) + seg(x + L * 0.55, -H - 0.1, x + L * 0.95, -H - 0.1);
      acc += box(x + 0.4, -H + 0.5, L * 0.18, 0.7);
    }
    w = q * (L + 1) - 1; h = H + 0.2;
  } else if (s === 'ltv') {
    const q = many(v.qty || 1, 4), L = b.L, H = b.H;
    for (let i = 0; i < q; i++) {
      const x = i * (L + 1);
      body += box(x + 0.1, -0.95, L - 0.2, 0.3) + circ(x + 0.45, -0.45, 0.45) + circ(x + L - 0.45, -0.45, 0.45);
      lines += seg(x + L * 0.42, -0.95, x + L * 0.36, -1.55) + seg(x + L * 0.62, -0.95, x + L * 0.56, -1.55) + seg(x + L * 0.85, -0.95, x + L * 0.85, -H) + circ(x + 0.45, -0.45, 0.14) + circ(x + L - 0.45, -0.45, 0.14);
      acc += box(x + L * 0.85 - 0.25, -H - 0.12, 0.5, 0.25) + box(x + L * 0.08, -1.3, L * 0.2, 0.3);
    }
    w = q * (L + 1) - 1; h = H + 0.2;
  } else if (s === 'lander') {
    const H = b.H, tall = H > 30, wd = tall ? 9 : H * 0.55, c = wd;
    if (tall) {
      body = 'M' + r2(c - 4.5) + ' -3V' + r2(-H + 10) + 'Q' + r2(c - 4.5) + ' ' + r2(-H + 2) + ' ' + r2(c) + ' ' + r2(-H) + 'Q' + r2(c + 4.5) + ' ' + r2(-H + 2) + ' ' + r2(c + 4.5) + ' ' + r2(-H + 10) + 'V-3Z';
      lines = seg(c - 4.5, -6, c - 7, 0) + seg(c + 4.5, -6, c + 7, 0) + seg(c - 4.5, -H * 0.45, c + 4.5, -H * 0.45) + seg(c - 4.5, -H * 0.7, c + 4.5, -H * 0.7);
      acc = circ(c, -H * 0.8, 1) + box(c - 1, -H * 0.66, 2, 3);
    } else {
      body = rbox(c - wd / 2, -H, wd, H * 0.68, H * 0.1) + 'M' + r2(c - wd * 0.14) + ' ' + r2(-H * 0.32) + 'L' + r2(c - wd * 0.24) + ' ' + r2(-H * 0.14) + 'h' + r2(wd * 0.48) + 'L' + r2(c + wd * 0.14) + ' ' + r2(-H * 0.32) + 'Z';
      lines = seg(c - wd / 2, -H * 0.5, c - wd * 0.8, 0) + seg(c + wd / 2, -H * 0.5, c + wd * 0.8, 0) + seg(c - wd * 0.95, 0, c - wd * 0.65, 0) + seg(c + wd * 0.65, 0, c + wd * 0.95, 0) + seg(c - wd / 2, -H * 0.68, c + wd / 2, -H * 0.68);
      acc = circ(c, -H * 0.84, H * 0.06);
    }
    w = wd * 2; h = H;
  } else if (s === 'dome') {
    const th = v.thick || 2, D = v.dia || 4.3, R0 = D / 2, R1 = R0 + th;
    body = 'M0 0A' + r2(R1) + ' ' + r2(R1) + ' 0 0 1 ' + r2(2 * R1) + ' 0L' + r2(R1 + R0) + ' 0A' + r2(R0) + ' ' + r2(R0) + ' 0 0 0 ' + r2(th) + ' 0Z';
    [0.33, 0.66].forEach((f) => { const r = R0 + th * f; lines += 'M' + r2(R1 - r) + ' 0A' + r2(r) + ' ' + r2(r) + ' 0 0 1 ' + r2(R1 + r) + ' 0'; });
    lines += circ(R1, -R0 * 0.55, R0 * 0.55);
    acc = circ(R1, -R0 * 0.55, R0 * 0.16);
    w = 2 * R1; h = R1;
  } else if (s === 'isru') {
    body = rbox(2.4, -3.2, 2, 2.6, 0.5) + 'M0.2 -3.6h1.6l-0.5 0.9h-0.6Z' + 'M5.6 -4.6q1.8 1.2 0 2.8Z';
    lines = seg(1, -2.7, 2.4, -2.2) + seg(2.7, -0.6, 2.5, 0) + seg(4.1, -0.6, 4.3, 0) + seg(6.1, -3.2, 4.4, -2.6) + seg(6.1, -3.2, 6.3, 0) + seg(1, -2.7, 1, 0) + box(6.8, -1.6, 0.9, 1.6);
    acc = circ(3.4, -1.9, 0.45) + box(6.95, -1.2, 0.6, 1.05);
    w = 7.7; h = 4.6;
  }
  return { body: body, lines: lines, acc: acc, w: w, h: h };
}

const person = (x) => circ(x, -1.63, 0.16) + seg(x, -1.47, x, -0.75) + seg(x, -0.75, x - 0.27, 0) + seg(x, -0.75, x + 0.27, 0) + seg(x - 0.35, -0.95, x, -1.32) + seg(x, -1.32, x + 0.35, -0.95);

/* ---------- parameters and results ---------- */
const prm = (key, label, def, min, max, step, show) => ({ key, label, def, min, max, step, show: show || ((x) => String(x)) });
const units = (u) => (x) => num(x, 1) + ' ' + u;

function paramsFor(t) {
  const b = t.b, crew = (d) => prm('crew', 'Crew', d, 1, 12, 1);
  const qty = (label, d) => prm('qty', label || 'How many', d || 1, 1, label ? 12 : 6, 1);
  switch (t.kind) {
    case 'module': return [qty(), prm('len', 'Length', b.L, Math.max(1, r2(b.L - 4)), r2(b.L + 8), 0.5, units('m')), prm('dia', 'Diameter', b.D, 2, 10, 0.2, units('m')), crew(4)];
    case 'inflatable': return [qty(), crew(4)].concat(b.mass === null ? [prm('dens', 'Guess: kg per m³', 60, 30, 100, 5, units('kg'))] : []);
    case 'origami': return [qty(), prm('open', 'Unfolded', 100, 0, 100, 25, units('%')), crew(2)];
    case 'airlock': return [prm('qty', 'How many', 1, 1, 4, 1)];
    case 'airsys': return [crew(4), prm('spare', 'Spare units', 1, 0, 3, 1)];
    case 'water': return [crew(4), prm('use', 'Water per person a day', 3.5, 1, 30, 0.5, units('L')), prm('rec', 'Recovered', b.rec, 0, 98, 2, units('%'))];
    case 'tank': return [prm('count', 'Tanks', b.n, 1, 20, 1), prm('fill', 'Fill', 100, 10, 100, 10, units('%'))].concat(b.o2 ? [crew(2)] : []);
    case 'wtank': return [prm('litres', 'Water', b.litres, 100, 6000, 100, units('L')), crew(4), prm('use', 'Water per person a day', 3.5, 1, 30, 0.5, units('L'))];
    case 'unit': return [prm('qty', 'How many', b.n, 1, 12, 1)];
    case 'food': return [crew(4), prm('days', 'Days', 90, 10, 1000, 10)];
    case 'plants': return [prm('area', 'Growing area', 20, 4, 200, 4, units('m²')), crew(4)];
    case 'solar': return [prm('count', 'Arrays', 1, 1, 8, 1), prm('sun', 'Time in sunlight', 80, 0, 100, 5, units('%'))];
    case 'battery':
    case 'rfc': return [prm('load', 'Power to keep on', 10, 1, 100, 1, units('kW')), prm('hours', 'Hours in the dark', 100, 10, 360, 10, units('h'))];
    case 'radiator': return [prm('heat', 'Heat to dump', 25, 5, 300, 5, units('kW')), prm('kgm2', 'Guess: kg per m²', b.kg, 5, 20, 1, units('kg'))];
    case 'reactorRad': return [prm('qty', 'Reactors', 1, 1, 4, 1), prm('kgm2', 'Guess: kg per m²', b.kg, 5, 20, 1, units('kg'))];
    case 'reactor': return [prm('qty', 'Reactors', 1, 1, 4, 1)];
    case 'suit': return [prm('suits', 'Suits', 2, 1, 8, 1), prm('hrs', 'Hours per walk', Math.min(6, b.hrs), 1, b.hrs, 1, units('h')), prm('walks', 'Walks a week', 3, 1, 6, 1)];
    case 'rover': return [prm('qty', 'Rovers', 1, 1, 4, 1), prm('km', 'Trip out and back', 20, 2, 200, 2, units('km'))];
    case 'lander': return [prm('cargo', 'Cargo to deliver', 30, 1, 300, 1, units('t'))].concat(b.alt ? [prm('big', 'Capacity used', 0, 0, 1, 1, (x) => x ? b.alt + ' t' : b.cap + ' t')] : []);
    case 'crewlander': return [prm('qty', 'How many', 1, 1, 4, 1)];
    case 'shield': return [prm('thick', 'Soil thickness', 2, 0.5, 4, 0.5, units('m')), prm('len', 'Habitat length', 8.5, 4, 30, 0.5, units('m')), prm('dia', 'Habitat diameter', 4.3, 2, 10, 0.2, units('m'))];
    case 'isru': return [prm('soil', 'Soil processed a day', 200, 50, 5000, 50, units('kg')), prm('yield', 'Oxygen yield', b.y, 5, 40, 1, units('%'))];
    default: return [];
  }
}

function solve(t, v) {
  const b = t.b, out = [], o = (label, value, tag) => out.push([label, value, tag]);
  let mass = null, vol = 0, kw = 0, count = v.qty || v.count || 1;
  if (t.kind === 'module') {
    const same = v.len === b.L && v.dia === b.D;
    const v1 = b.vol * Math.pow(v.dia / b.D, 2) * (v.len / b.L);
    vol = v1 * v.qty;
    mass = b.mass === null ? null : b.mass * (v.dia * v.len) / (b.D * b.L) * v.qty;
    o('Mass', mass === null ? 'not published' : tn(mass), mass === null ? '' : same ? b.mt : E);
    o('Pressurised volume', num(vol, 0) + ' m³', same ? b.vt : E);
    o('Volume per person', num(vol / v.crew, 1) + ' m³', K);
    o('Air to fill it', tn(vol * 1.18 / 1000), K);
  } else if (t.kind === 'inflatable') {
    vol = b.vol * v.qty;
    mass = (b.mass === null ? b.vol * v.dens / 1000 : b.mass) * v.qty;
    o('Mass', tn(mass), b.mass === null ? E : b.mt);
    o('Pressurised volume', num(vol, 0) + ' m³', b.vt);
    o('Volume per person', num(vol / v.crew, 1) + ' m³', K);
    o('Air to fill it', tn(vol * 1.18 / 1000), K);
  } else if (t.kind === 'origami') {
    vol = (2.8 + 14.2 * v.open / 100) * v.qty;
    mass = 1.7 * v.qty;
    o('Mass', tn(mass), R);
    o('Volume', num(vol, 1) + ' m³', v.open === 0 || v.open === 100 ? R : E);
    o('Volume per person', num(vol / v.crew, 1) + ' m³', K);
    o('Grows by', num(vol / (2.8 * v.qty), 1) + ' ×', K);
  } else if (t.kind === 'airlock') {
    vol = b.vol * v.qty;
    mass = b.mass === null ? null : b.mass * v.qty;
    o('Mass', mass === null ? 'not published' : tn(mass), mass === null ? '' : b.mt);
    o('Volume', b.vol ? num(vol, 0) + ' m³' : 'not published', b.vol ? b.vt : '');
    count = v.qty;
  } else if (t.kind === 'airsys') {
    const need = v.crew * 0.84, run = Math.ceil(need / b.o2);
    count = run + v.spare;
    mass = b.mass === null ? null : b.mass * count;
    o('Units to fly', run + ' running + ' + v.spare + ' spare', K);
    o('Oxygen made a day', num(run * b.o2, 1) + ' kg', K);
    o('Crew needs a day', num(need, 2) + ' kg', K);
    o('Power drawn', num(run * b.kw, 1) + ' kW', b.kwEst ? E : K);
    o('Water fed in a day', num(run * b.water, 1) + ' kg', b.waterEst ? E : K);
    o('Mass', mass === null ? 'not checked' : tn(mass), mass === null ? '' : b.mt);
  } else if (t.kind === 'water') {
    const used = v.crew * v.use, lost = used * (1 - v.rec / 100);
    mass = b.mass === null ? null : b.mass;
    o('Water used a day', num(used, 1) + ' L', K);
    o('Lost a day', num(lost, 2) + ' L', K);
    o('Resupply, 90 days', tn(lost * 90 / 1000), K);
    o('With no recycling', tn(used * 90 / 1000), K);
  } else if (t.kind === 'tank') {
    const gas = v.count * b.gas * v.fill / 100;
    mass = (gas + (b.empty === null ? 0 : v.count * b.empty)) / 1000;
    o('Gas carried', num(gas, 0) + ' kg', b.game ? G : K);
    o('Fills cabin', num(gas / (b.o2 ? 0.28 : 0.9), 0) + ' m³', K);
    if (b.o2) o('Crew breathes for', num(Math.floor(gas / (v.crew * 0.84)), 0) + ' days', K);
    o('Mass with tanks', tn(mass), b.game ? G : b.emptyEst ? E : K);
    count = v.count;
  } else if (t.kind === 'wtank') {
    mass = v.litres * 1.1 / 1000;
    o('Mass', tn(mass), E);
    o('Lasts, no recycling', num(Math.floor(v.litres / (v.crew * v.use)), 0) + ' days', K);
    o('Lasts at 98% recycling', num(Math.floor(v.litres / (v.crew * v.use * 0.02)), 0) + ' days', K);
    o('10 cm wall covers', num(v.litres / 100, 1) + ' m²', K);
    count = 1;
  } else if (t.kind === 'unit') {
    mass = b.mass === null ? null : b.mass * v.qty;
    o('Units', String(v.qty), K);
    o('Mass (empty)', mass === null ? 'not published' : tn(mass), mass === null ? '' : b.mt);
  } else if (t.kind === 'food') {
    const kg = v.crew * v.days * 1.83;
    mass = kg / 1000;
    o('Food to carry', tn(mass), K);
    o('Per person', num(kg / v.crew, 0) + ' kg', K);
    count = 1;
  } else if (t.kind === 'plants') {
    o('Feeds about', num(v.area / 45, 1) + ' of ' + v.crew + ' people', E);
    o('Racks drawn', String(many(Math.ceil(v.area / 4), 12)), K);
    mass = v.area * 0.05;
    o('Mass', tn(mass), E);
    count = 1;
  } else if (t.kind === 'solar') {
    const rated = v.count * b.kw;
    kw = rated * v.sun / 100;
    mass = b.mass === null ? null : b.mass * v.count;
    o('Rated power', num(rated, 0) + ' kW', b.kt);
    o('Average power', num(kw, 1) + ' kW', K);
    o('Mass', mass === null ? 'not published' : tn(mass), mass === null ? '' : b.mt);
    o('Covers ACLS units', num(Math.floor(kw / 2.1), 0), K);
    count = v.count;
  } else if (t.kind === 'battery') {
    const need = v.load * v.hours;
    count = Math.ceil(need / (b.kwh * 0.8));
    mass = count * b.kg / 1000;
    o('Energy needed', num(need, 0) + ' kWh', K);
    o('Batteries', num(count, 0), E);
    o('Mass', tn(mass), E);
    o('Usable per battery', num(b.kwh * 0.8, 0) + ' kWh', E);
  } else if (t.kind === 'rfc') {
    o('Energy to store', num(v.load * v.hours, 0) + ' kWh', K);
    o('Same in ISS batteries', num(Math.ceil(v.load * v.hours / 12), 0), E);
    mass = v.load * v.hours * 2.5 / 1000;
    o('Mass', tn(mass), E);
    count = 1;
  } else if (t.kind === 'radiator') {
    count = Math.ceil(v.heat / b.kw);
    const area = count * b.area;
    mass = area * v.kgm2 / 1000;
    o('Wings', num(count, 0), K);
    o('Area', num(area, 0) + ' m²', K);
    o('Mass', tn(mass), E);
  } else if (t.kind === 'reactorRad') {
    const area = v.qty * b.area;
    mass = area * v.kgm2 / 1000;
    o('Area', num(area, 0) + ' m²', P);
    o('Mass', tn(mass), E);
  } else if (t.kind === 'reactor') {
    kw = v.qty * b.kw;
    mass = b.mass === null ? null : b.mass * v.qty;
    o('Power, day and night', num(kw, 0) + ' kW', b.kt);
    o('Mass', mass === null ? 'not published' : tn(mass), mass === null ? '' : b.mt);
    o('Radiator area', num(kw * 4.5, 0) + ' m²', E);
    if (t.id === 'sr1') kw = 0;
  } else if (t.kind === 'suit') {
    const each = v.hrs * v.walks * 90 / 7;
    o('Outside per person, 90 days', num(each, 0) + ' h', K);
    o('All suits together', num(each * v.suits, 0) + ' h', K);
    mass = b.kg * v.suits / 1000;
    o('Mass', tn(mass), E);
    count = v.suits;
  } else if (t.kind === 'rover') {
    mass = b.mass === null ? null : b.mass * v.qty;
    o('Drive time', b.speed === null ? 'speed not published' : num(v.km / b.speed, 1) + ' h', b.speedEst ? E : K);
    o('Seats', String(b.seats * v.qty), K);
    o('Mass', mass === null ? 'not published' : tn(mass), mass === null ? '' : b.mt);
  } else if (t.kind === 'lander') {
    const cap = v.big ? b.alt : b.cap;
    o('Flights needed', num(Math.ceil(v.cargo / cap - 1e-9), 0), K);
    o('Per flight', tn(cap), v.big ? b.altTag : b.ct);
  } else if (t.kind === 'crewlander') {
    o('Seats', String(2 * v.qty), R);
    o('Launch mass', tn(b.mass * v.qty), R);
  } else if (t.kind === 'shield') {
    const R0 = v.dia / 2, R1 = R0 + v.thick;
    const soil = (Math.PI / 2 * (R1 * R1 - R0 * R0) * v.len + Math.PI * R1 * R1 * v.thick) * 1.5;
    o('Soil to move', num(soil, 0) + ' t', E);
    o('Soil volume', num(soil / 1.5, 0) + ' m³', K);
    o('Launched from Earth', 'none of the soil', K);
    mass = 2;
    o('Mass of printer', tn(mass), E);
    count = 1;
  } else if (t.kind === 'isru') {
    const oxy = v.soil * v.yield / 100;
    o('Oxygen a day', num(oxy, 0) + ' kg', v.yield === b.y ? b.yt : E);
    o('People it supplies', num(Math.floor(oxy / 0.84), 0), K);
    mass = 1.5;
    o('Mass of plant', tn(mass), E);
    count = 1;
  }
  return { out: out, mass: mass, vol: vol, kw: kw, count: count };
}

return { CATS: CATS, TECH: TECH, draw: draw, paramsFor: paramsFor, solve: solve, TONE: TONE, TAGTONE: TAGTONE, person: person, tn: tn, num: num, r2: r2, seg: seg };
})();
