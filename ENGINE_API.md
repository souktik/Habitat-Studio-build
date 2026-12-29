# Engine API (core/engine.js)

`import * as E from '../core/engine.js'`. Never open engine.js and never re-code its sums in the screens.

## The context object
`c = { site, crew, days, design, off, flights }`
site: 'pole' | 'equator' | 'mars'. crew: 2–8. days: 30|90|180|365|500. off: {eventId: true} switches an event off. flights: mission list.

## design (flat object; start from `E.emptyDesign()` or `E.presets(site,crew,days)` → {empty, half, flawed, good})
shell none|rigid|inflatable|telescopic · orient lying|standing · dia 2.5–10, len 3–18 (m) · extra 0–8 (spare modules) · pattern line|cross|triangle|racetrack|raft · link tunnel|node · exit2 bool · mobile bool · hv 10–80 (m³ per person) · atm earth|low · shelter bool · cover 0|7|30|60 (cm of soil) · mli bool · cooling pumped|passive · area 0–800 (radiator m²) · masts 0–30, batt 0–40, rfc 0–20, rtg 0–40, fission 0–8 · air none|stored|regen · capture sieve|amine · reduce none|sabatier|bosch · airDays · rec none|r93|r98 · waterT 0–60 (t) · crop none|salad|half|full · foodDays · exit none|airlock|suitport · fire none|kit|hard · med none|first|bay · comms none|earth|relay · o2isru, ice bool · design: null (automatic layout) or a layout object (below)

## Simulation
- `simulate(c)` → {plan, D, fail: null|{fn,day,why,fix}, warn:[str], events:[{id,day,text,dur}], notes:{eventId:str}, series:{o2,water,food,batt,cool,dose}: number[days+1], max:{o2,water,food}, dose}
- plan: {total, ess, supply (kW), solar, fis, Q (heat kW), cap (cooling kW), E (battery), PV (m³), rec, area, …}
- `mass(c)` → {total (t), by:{fnId:t}, pieces:[{fn,name,t,bulk}]}
- `FUNCTIONS` → [{id,name,color}] (12). `status(fnId,c,result)` → {k:'ok'|'short'|'part'|'miss'|'opt', label, color, sum, why (only for 'part': what is lacking)}
- `review(c,result)` → [{ok,name,detail}] · `failureTest(c)` → {rows, passed, base} · `lifeSupportLoop(c,result)` → {nodes, arrows, out} (SVG-ready) · `marsFlightDose(days)`

## Layout (design studio)
- `layout(c)` → {mods:[{id:'M1',type,o,d,len,x,y,a,…}], links:[{a,b,t}], exits, hatches, ways, items:[{id,t,m,dk,x,y,r}], structure:[{id:'S1',t,m,dk,to?,x,y,r,w,h}] (ways between decks: dk is the lower deck, to the highest deck of an elevator, r 0 to 3 quarter turns, w and h the opening in metres before it is turned; walls {id,t,m,dk,x,y,x2,y2}; doors in a wall {id,t,m,dk,on: wall id,at: metres from the wall's start to the middle of the door,w,h,r}; doors at a connector {id,t,m,link: the other module,w,h,r}; r of a door: 1 hinge at the other end, 2 opens to the other side, 3 both; windows {id,t,m,dk,x,y: their middle on the edge of the floor plan (upright module: only the direction counts),up: metres from the floor to the middle, 0.3 to 2.4,w,h}; 200 parts at most), kit, pos, auto, m:spec}
- `editableLayout(c)` → {v,sync,mods,links,items,structure,kit,pos,seq}. To let the user edit: store it in `design.design` and change that copy.
- `moduleSpec(c)` / `oneModule(mod)` → {vol, hull, chassis (t), packD, packL, decks, head, fits:[lander names]}
- `exits(c)` → {ok, why, kind: 'none'|'one'|'cut' (only if not ok), and for 'cut': sealed (module id), cut (ids without a way out)} · `outsideItems(c)` → [{key,kind,x,y,label,n,top}], kind: mast, fission, battery, rfc, rtg, radiator, comms, crop, isru, rover, lander, library (a part of the component library, with part (its id), a (degrees), each (how many stand together) and a step of buildSteps). Move one by setting design.design.pos[key]=[x,y]; a library part by its entry in `kit` (next line).
- design.design.kit: [{id, n, at}]. at has one place for each piece: [x, y, angle] outside, {m, dk, x, y, r} on a deck, or null (no deck has room). It changes no sum. `libraryUnits(kit)` → [{key:'lib-<id>-<i>', id, name, i, units, each, whole (the base counts the set once), deck (stands inside), step, at}]
- `floorOf(mod)` → {round, L, W, decks} (metres, origin at the centre) · `itemRect(item)` → {x,y,w,h} · `fitsFloor(floor,item)`, `inWalkway(floor,item)` → bool
- `deckStep(module)` → metres from one deck to the next · `wallHeight(module)` → metres · `structureMass(part, module, structure)` → tonnes, estimate; with the whole list a wall is counted without its doors. All of them are cargo called "Interior structure", in pieces of 0.5 t at most.
- `autoArrange(c)` → {items, left} · `layoutScore(c)` → {score 0–100, rows, bad:{itemId:…}} · `interiorNeeds(c)` · `buildSteps(c)` → [{key,label,days,eva}]
- Constants: STRUCTURE {ladder, stair, spiral, lift, panel, fabric, waterwall, hinged, sliding, hatch, zip, curtain, round, pane: {id, is: 'way', 'wall', 'door' or 'window', name; ways, doors and windows: w,h,low:[w,h],high:[w,h]; walls: thick; walls, doors and windows: kg per m²; hatch: seals}} · INTERIOR {id:{id,name,w,h,color,rgb}} (sleep, galley, ward, rec, exercise, hygiene, toilet, medical, lab, command, shelter, airlock, o2, co2, water, power, fire, store, crop) · SHELL_TYPES {type:[name, kg/m³]} · CONNECTORS {type:[name, tonnes, length m]} · BASE_PATTERNS · LANDERS [name, tonnes, max diameter, max length] · MARS_FLIGHTS

## Mission (bat chart)
- `FLEET` {key:{name,color,cap (t),need (tankers),crew,land,ascend,ret,…}} keys: starship, bm2, bm1, argonaut, lupex, vikram, sls, china, tanker, gtank · `STOPS` {key:[label,…]} leo, refuel, orbit, dock, land, unload, ascend, earth · `VEHICLES` {key:{rocket,engines,thrust,height,…}}
- flight: {id, v, route:[stop], cargo:{itemName:count}, crew, n (tanker launches)}
- `missionTemplate(c,'artemis'|'commercial'|'mixed'|'blank')` → flights (Mars: artemis or blank)
- `addFlight(c,flights,vehicle)`, `fillFlight(c,flights,id)` → new flights · `nextStops(flight,site)` · `usualRoute(vehicle,crewed,site)` · `capacity(vehicle,site)` · `tankersNeeded(vehicle,site)` → launches · `stranded(c)` → [{name, id (of a module), why}], what no lander can bring to this site
- `cargo(c)` → {groups:[{name,fn,t,units:[t],module?}], by, total} · `flightLoad(flight,cargo)` · `stillWaiting(flights,cargo)`
- `missionChecks(c,flights)` → {rows:[{ok,name,detail}], passed, launches, landed, total}

## Data
SITES {id:{name,line,coords,img,alt,credit,days,…}} · SOURCES {id:{title,says,url}} · LIBRARY {categories:[[id,…]] (17), tech:[{id,cats,kind,shape,name,maker,status,key,b,facts:[[label,value,tag]],src,srcName}] (62), params(tech), size(tech,values) → {out:[[label,value,tag]],mass,vol,kw,count}, draw(tech,values) → {body,lines,acc (SVG path strings),w,h}, tone, tagTone} · format.tonnes(t), format.number(n)

## Files and reports
- `saveData(c,name,note)` → object to JSON.stringify · `openData(obj)` → {site,crew,days,design,name,note,flights} or null (rejects unknown values)
- `makePdf(blocks)` → PDF as a string of bytes (charCode 0–255). blocks: {t:'title'|'sub'|'head'|'text'|'note', s} or {t:'image', img:{w,h,data: JPEG bytes as string}}
