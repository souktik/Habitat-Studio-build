// The two-line lesson for each function: how it works, and where it is real. Texts come from v2's lesson().
// A tag is [kind, source id], as in choices.js.
export const lesson = (id, mars) => ({
  shell: { lead: 'Inside is 57–101 kPa of air pressure. Outside is almost nothing, so every wall is pushed outward.', leadTag: ['P', 'atm'],
    real: 'Rigid: space station modules. Inflatable: the BEAM room on the station since 2016.', realTag: ['P', 'beam'] },
  rad: { lead: 'Two kinds of radiation: a steady drizzle of cosmic rays, and sudden floods from solar storms.', leadTag: null,
    real: mars ? 'The surface dose was measured by NASA’s Curiosity rover.' : 'The surface dose was measured by China’s Chang’e 4 lander.', realTag: ['P', mars ? 'rad' : 'change'] },
  heat: { lead: 'Every watt you use ends up as heat, and it can only leave as infrared light.', leadTag: null,
    real: 'The space station uses ammonia loops and large radiator wings.', realTag: null },
  power: { lead: 'Stored energy (kWh) ÷ power drawn (kW) = how many hours you last.', leadTag: null,
    real: 'Tall lunar masts and a 40 kW surface reactor are designs in development.', realTag: ['P', 'fsp'] },
  air: { lead: 'Each person breathes about 0.84 kg of oxygen and gives out 1.01 kg of CO₂ a day.', leadTag: ['P', 'bvad'],
    real: 'ESA’s closed-loop rack and NASA’s oxygen generator, both on the station.', realTag: ['P', 'acls'] },
  water: { lead: 'Each person uses about 2.9 kg of water a day for drinking, food and washing.', leadTag: ['P', 'logi'],
    real: 'The station’s water recovery system.', realTag: ['P', 'water'] },
  food: { lead: 'Packaged food is heavy. Plants are hungry for light.', leadTag: null,
    real: 'Salad plants grow on the station; Germany’s EDEN greenhouse ran in Antarctica.', realTag: null },
  exit: { lead: 'Every trip outside risks losing air and bringing dust in.', leadTag: null,
    real: 'Apollo crews found Moon dust wearing suit joints and seals.', realTag: null },
  fire: { lead: 'In a sealed cabin, smoke has nowhere to go.', leadTag: null,
    real: 'NASA is re-testing materials for 34% oxygen cabins.', realTag: ['P', 'flam'] },
  med: { lead: mars ? 'From Mars, home is months away. Care has to happen here.' : 'From the Moon, home is days away. Some care can wait for Earth, some cannot.', leadTag: null,
    real: 'Station crews exercise daily; surgery has not yet been done on a crew in space.', realTag: ['P', 'bvad'] },
  comms: { lead: 'Storm warnings and medical advice arrive by radio.', leadTag: null,
    real: 'Deep space antennas on Earth, and relay orbiters at the Moon and Mars.', realTag: null },
  isru: { lead: 'Making things from local material means launching less.', leadTag: null,
    real: mars ? 'NASA’s MOXIE made oxygen on Mars in tests.' : 'Tested in labs; not yet done on the Moon.', realTag: [mars ? 'R' : 'P', mars ? 'moxie' : 'rego'] }
})[id];
