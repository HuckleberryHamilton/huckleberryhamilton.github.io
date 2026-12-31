# The mission kit
One file per place: `missions/<id>.js`, plain script, sets `window.FV_SITES.<id>={...}` (`(window.FV_SITES??={}).<id>={...}`). It never edits `index.html`.
Try it at once: `farvoid-vii/?trip=<id>&seed=1&danger=1&twist=<twist id>` (add `&test` for `station.ev('...')` in the console: it can read anything, `AW.trip`, `AW.K`).
Everything on `t` takes **layout metres** (as in your data, the kit does the mirroring). Everything on `K` takes **world metres**. `t.at(x,z)` turns layout into world, `t.loc(wx,wz)` back. Angles for `face`: `t.turn(a)` mirrors one.

## The data
`{id,title,pal,col,air,tank,creep,mirror,start:[x,z],dark:[[x0,x1,z0,z1]x4],rooms,doors,props,marks:{name:[x,z]},solid,falls:['Room'],extra,things,twists,loaded}`, or put the layout under `build`.
- `pal` metal, warm, rock, moon, flesh. `air:true` = the whole place has air. `tank` = seconds of suit air. `mirror:false` = never mirrored (else the seed decides). `lit:true` = starts lit.
- rooms: box `b:[x0,x1,z0,z1]`, `k:'disc'` x z r, `k:'tun'` p:[x0,z0,x1,z1] w, `k:'arc'` r0 r1 a0 a1 end0 end1. Flags `air hold open noroof st('glass','rock','metal','flesh') pal floor c`. A tunnel opens into discs and arcs by itself; into a box it needs a door.
- doors `[x,z,ax('x','z' or degrees),w,len,name]`, or `{n,of:'Room it falls with',shut,locked}` as the 6th field.
- props `[type,x,z,degrees,options]`: any station furniture, plus reactor, lift, seat, helm, board, boulder. Your own: `extra:{name(b,g,o,R,K){K.bx(b,colour,w,h,d,x,y,z);return{foot:[w,d],round,tall,spots}}}` (b solid, g glowing, R seeded dice).
- One room has `hold:1` (the shuttle), 4.4 x 8 with the helm at the far end from the door.
- Never use Math.random while building: a guest builds the same place from the seed. Use `t.rng()` for layout choices in `begin`.

## Hooks (all optional)
| hook | when |
|---|---|
| `begin(K,t)` | host, once |
| `step(K,t,dt)` | host, every step |
| `view(K,t,dt)` | every screen, every frame, after the figures are posed. Add meshes to `t.root` (it sits at world 0, give it world metres) |
| `net(K,t)` / `apply(K,t,data)` | small state for guests; apply runs right after the place is built and on every change. Leave clocks out: use `t.clock`, the same everywhere |
| `can(K,t,p)` / `act(K,t,p,id)` | the big button: null or `{id,text,icon?,hold?}`. With `hold`, act runs every step while it is held |
| `noise(K,t,x,z,r,who)` | shots 12, a crate put down 5, `K.noise`. If you have this hook the kit does not wake sleepers for you |
| `fell(K,t,p)` | a player is knocked out or leaves the floor, before they are moved |
| `struck(K,t,a,dmg,by)` | someone made with K.person is hit; return true to handle it |
| `loaded(K,t,b,p)` | something reached the hold |
| `map(K,t,m)` | after the rooms are drawn. m = `{big,blink,at,poly(shape,fill,line,width),dot(x,z,r,fill,edge),text(str,x,z),g,U}`. Shapes: `t.room[name].shape` |
| `list(K,t)` | lines for the big map's list: `[{s:'Section',c:colour,t:'text',x,z}]` |
| `done(K,t)` | host, when the place closes |

## t
`id seed danger twist crew clock mirror rng() start data{}` (data is yours) · `at loc turn` · `door[name]` · `room[name]` · `mark[name]` (world) · `root`
- `dark(i,0..1)` 1 = pitch dark, `light(i)` reads the level · `red(on)` alarm light
- `breach({name,hole:[x,z],dir:[dx,dz],has(x,z),open,lead,reach,pull,onSealed})`, `windOff()`, `wind`
- `drop(['Room'],{quick})` for rooms listed in `falls` · a room that is gone has `shape===null`
- `pay(n)` salvage into the hold · `find(id)` true if it is new this trip (one a trip), `owned(id)`
- `say(text,hot)` to everyone · `ask(p,text,fn,{icon,hold})` call it every step the offer stands · `timer({text,left,of,hot})` or null, call from view, this screen only
- `count(key,n,label)` a report card line · `join({name,look})` stays as crew · `over(text)` nothing left out there
- `use(type,on)` makes furniture work (medbed) · `save(a)` seats someone in the shuttle · `aboard(a)`
- `crates` and `foes`: how much more to bring for this crew size (1, 1.5, 1.9, 2.2 and 1, 1.35, 1.7, 2). `worth`: danger's pay factor, used by the kit at payout, do not use it yourself

## doors: `t.door.bridge`
`.shut() .open() .lock() .set(true|false)` · `.isShut .locked` · `.at` layout metres, `.x .z` world. Setting the same thing twice does nothing. Late joiners get the state.

## K
- foes: `foe(role,x,z,{nap,post,patrol:[[x,z]],face,sense,hp,mind(a,dt)})` (skitter lurcher grey raider), `sentry(x,z,o)`, `noise(x,z,r,who)`, `wake(a)`. `a.mind(a,dt)` returning true has decided this step. `t.feud(true)`: raiders and aliens fight each other
- people: `person(look|null,x,z,{name,speed,face})`, `follow(a,p|null)`, `hurtPerson(a)`, `up(a)`, `gone(a,puff)`
- things: `crate(kind,n,x,z)`, `special(id,x,z,{name,col,shape:'box'|'core'|'case'|'log',load})`, `take(box)`, `held(p)`, `give(box,p)` (into their hands, and the gun goes away if it must). `load:1` = the hold takes it (then it is in `t.got`), else you keep carrying it
- work: `fix({x,z,r,secs,verb,icon,can(p),done(p),again})` a spot to work at; `fix(p,{seconds,verb,done})` starts that player now. Both give `{left,part,off()}`. `crank(t.door.x,seconds)`
- `blowOut(p,[dx,dz])` (layout direction) · `open(x,z) sight(x0,z0,x1,z1) room(x,z) route(a,x,z) near(x,z,r) far(a,b) hurt(a,dmg,by) tell(p,text,hot) slide(a,dx,dz) fire(a,foe,shot)`
- `people players me boxes stock guest calm low grit scan clock rnd pick hyp` · drawing `T C bx cy ball Build mat{floor wall low tall glow person flame holo} FX bit burst shake scene cam gl`

Also: `t.see=[x,z]` in `view` (world metres, null to stop) leans the camera up to 6 m toward something the player must see.
Also: `K.speak(a,text,seconds)` is a speech bubble over a person, on this screen only (send which line it is through net). Goods of your own are `things:{seeds:{name,col,shape,load:1,draw(b,K)}}` plus `K.special('seeds',x,z,{...})`: they go in the hold like a crate and into `t.got`, never into the stores.
Also: `K.reach(x0,z0,x1,z1)` is there a way, `K.clearShot`, `t.roomAt(x,z)`, `t.local` (same as `t.loc`), `def.mapReach` (metres the map shows), `def.ownNames:true` (the kit writes no room names on the map and no People lines in the list).
The shuttle room (`hold:1`) is dressed by `shuttle.js`: engines stick out 1.3 m each side, the racks and seats stand inside along both walls. Keep furniture and spawns out of it.
Two ring rooms that only touch along a line are not joined: put a door on the joint.

## Finds, twists and the contact board
- Contacts are listed in `CONTACTS` in `index.html` (title, one line, what it pays). `twists={id:{n:'Still warm',line:'One sentence.'}}`: every contact has one; its line only shows on the board once the player owns the Captain's log.
- Find ids the finds room knows: `log cat coldbox` (Dead Weight), `seedcase clinickit trimwheel` (Last Call). Pass exactly those to `t.find(id)`. It returns false when the player has it or one was already found this trip.
  Also `turret icecore drillhead` (Cold Harbor) and `flag transponder repeater` (Finders Keepers). A new find is one line in `FINDS` and a small shape in `findDraw`; the finds room makes space by itself, up to 18.
- An achievement of the mission's own: a line in `words.js` with a key, and `t.data.deed='key'` in the rules, or `(t.deeds||=[]).push('key')` when there can be several. Everyone who flies home gets it. People brought home count by themselves from `t.data.saved`.
- `K.stolen` is how many crates raiders have made off with at home. `t.back=n` takes n of them back when the shuttle lands, `t.calm=seconds` keeps raids away for that long. `a.nap=true` on a raider: he does nothing by himself and is no target, so the mission's `mind` can walk him about.
- `t.join({name,look})`: at most two a trip, four in all, move in as crew.
- Loaded stores are multiplied by the danger factor when the shuttle lands. Do not multiply yourself.
- `CONTACTS` can carry `need:()=>…`: not on the board until it is true, or until somebody has been there.
- Everybody back in the shuttle and out of rescues flies home by itself. Flying home is always possible from the helm.

## Sound
Most of it comes by itself, on every screen: guns and hits, footsteps, dashes, suits, aliens, crates, the kit's doors (`t.door.x`), `t.dark` going up or down, `t.breach`, `t.red(true)` (alarm), `t.drop`, and work started with `K.fix`.
- One line for anything else: `K.sound('rail',x,z)` from the rules (`step`, `act`, `begin`, a `done`). World metres. The host plays it and every guest hears it. Leave out x and z and it is in everybody's ears.
- From `view` or `apply` (they run on every screen) use `K.sound.here('rail',x,z)`, or every player would hear it twice. A loop: call `K.sound.loop('weld',x,z,gain)` every frame while it should sound; stop calling and it fades out.
- Fourth value, all optional: `{gain:1,rate:1}` (rate .6 is bigger and lower, 1.4 smaller), and for `here` also `{reach:metres}`.
- Your place sounds gritty. For a clean, well kept place put `sound:'clean'` in the data, or set `t.sound='clean'` in `view`. With a helmet on it is always the suit recording.
- Names: groan door_open door_close breach_door button power_down power_up step step_suit dash hurt suit_on suit_off blaster scatter rail phaser raider_gun flyer_gun hit_metal hit_skitter skitter_run skitter_scream skitter_bite skitter_die breach repair repair_done salvage crate flyer_launch flyer_dock. Loops: hull breach_wind alarm weld suit_breath flyer_engine. A wrong name is silent, never an error. `t.door.x.hush=true` (in `view`) stops a door's own clank, for a door that isn't metal.
- Lurchers and greys use the skitter sounds at another pitch for now. A new sound is made with the scripts in `/mnt/project-files/farvoid-vii/sound/`, so that it matches the rest.
