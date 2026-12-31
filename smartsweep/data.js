/* Smartsweep data: every number worth tuning lives in this file. */
const $=i=>document.getElementById(i),W=390,HY=540,TAU=Math.PI*2;
const R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),pick=a=>a[Math.random()*a.length|0];
const seeded=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};

const FOES={
  dust:   {n:'Dustbot',hp:10, sp:50, r:13,bite:5, touch:7, scrap:1},
  toast:  {n:'Toaster',hp:24, sp:32, r:15,bite:5, touch:6, scrap:3},
  mower:  {n:'Mower',hp:85, sp:28, r:20,bite:13,touch:16,scrap:7},
  fryer:  {n:'Air fryer',hp:28, sp:42, r:15,bite:0, touch:0, scrap:2},
  drone:  {n:'Drone',hp:13, sp:66, r:14,bite:5, touch:6, scrap:2,fly:1},
  speaker:{n:'Smart speaker',hp:42,sp:26,r:14,bite:4,touch:0,scrap:5},
  bell:   {n:'Doorbell',hp:24,sp:44,r:13,bite:4,touch:0,scrap:4},
  crawler:{n:'Drain crawler',hp:32,sp:52,r:15,bite:8,touch:9,scrap:3},
  fridge: {hp:850,sp:15,r:34,bite:26,touch:18,scrap:40,boss:'The Refrigerator'},
  mega:   {hp:2100,sp:13,r:44,bite:32,touch:20,scrap:80,boss:'Mega Dustbot'},
  lawn:   {hp:1900,sp:16,r:42,bite:34,touch:22,scrap:80,boss:'The Lawn Dominator'},
  home:   {hp:4200,sp:9, r:38,bite:40,touch:14,scrap:150,boss:'The Home Assistant'}
};
const WAVES=[{dust:14},{dust:24,toast:3},{dust:34,toast:6},{dust:38,toast:6,mower:3},{fridge:1,dust:32,toast:3},
  {dust:46,fryer:9,toast:7},{dust:44,drone:16,toast:6,fryer:5},{dust:48,mower:5,speaker:3,drone:8},{dust:50,crawler:11,bell:3,toast:8,fryer:6},{BOSS:1,dust:50,toast:8,fryer:6},
  {dust:50,speaker:5,drone:18,crawler:8},{dust:56,mower:10,fryer:14,toast:10},{dust:50,bell:6,crawler:13,speaker:5,drone:10},{dust:68,toast:13,mower:8,fryer:12,drone:14,speaker:5},{home:1,dust:50,toast:6,drone:8,fryer:6}];
/* How crowded, how tough, by wave */
const CROWD=w=>1+Math.min(w,16)*.06,TOUGH=n=>1+n*.12+n*n*.05,BOSSHP=n=>1+n*.12;
const LAST=15,DAILY=[2,3,4,6,5,8,9,11,12,10]; // a daily is these ten waves
const INTRO={1:['Wave 1','Dustbots. They bite ankles.'],2:['Wave 2','Toasters. Swat the toast back!'],3:['Wave 3','Meter full? Tap to unleash it.'],4:['Wave 4','Mowers charge and shred fences.'],6:['Wave 6','Air fryers explode. Keep them off the boards.'],7:['Wave 7','Drones fly over fences.'],8:['Wave 8','Speakers shield their friends. Hit them first.'],9:['Wave 9','Crawlers tunnel. Doorbells call for backup.'],12:['Wave 12','Mower season.'],14:['Wave 14','Everything you own.']};
const BOSSLINE={fridge:'It brought friends.',mega:'It wants the whole house.',lawn:'Get off its lawn.',home:'"I\'ve unlocked the doors for you."'};

const TIERS=['','Taped','Nailed','Cast-iron','Industrial','Final'];
const WEAPONS={
  broom:  {n:'Broom',d:'Wide, reliable sweep.',rg:62,arc:1.25,dmg:10,cd:.5,kb:150,c:0},
  skillet:{n:'Skillet',d:'Slow, short and rude. Huge knockback.',rg:52,arc:1,dmg:25,cd:.78,kb:340,c:120},
  rake:   {n:'Garden rake',d:'Long, narrow reach.',rg:94,arc:.62,dmg:15,cd:.55,kb:120,c:200},
  whacker:{n:'Weed whacker',d:'Constant damage all around you.',rg:56,arc:3.2,dmg:5,cd:.2,kb:45,c:320}
};
const GARAGE={
  grip:  {n:'Better grip',d:'+6% weapon damage',m:5,c:30},
  slip:  {n:'Running slippers',d:'+4% move speed',m:5,c:30},
  wood:  {n:'Good lumber',d:'+10 board strength',m:5,c:35},
  piggy: {n:'Piggy bank',d:'+12 starting scrap',m:5,c:35},
  grease:{n:'Elbow grease',d:'Big Sweep charges 12% faster',m:4,c:45},
  dice:  {n:'Store credit',d:'+1 boon reroll per run',m:3,c:70}
};
const TOOLS={fence:{n:'Fence',c:12},mat:{n:'Mat',c:25},spr:{n:'Sprinkler',c:25},gun:{n:'Launcher',c:40},gnome:{n:'Gnome',c:15}};
const TOOLTIP={fence:'Blocks everything that rolls',mat:'Shocks whatever drives over it',spr:'Soaks and slows',gun:'Fires tennis balls',gnome:'Blows up once. Smiles the whole time'};
const fenceHp=l=>[0,60,115,180][l];

const I={wave:'M4 16c4-8 8-8 12 0s8 8 12 0M4 24c4-8 8-8 12 0s8 8 12 0',boom:'M16 3v6M16 23v6M3 16h6M23 16h6M7 7l4 4M21 21l4 4M25 7l-4 4M11 21l-4 4',bolt:'M18 3L7 18h8l-2 11 12-16h-8z',drop:'M16 4c6 8 9 11 9 16a9 9 0 01-18 0c0-5 3-8 9-16z',spin:'M27 16a11 11 0 11-4-8.500M27 4v7h-7',clock:'M16 5a11 11 0 100 22 11 11 0 000-22zM16 10v6l4 3',back:'M12 8l-8 8 8 8M4 16h16a7 7 0 017 7',board:'M4 9h24v5H4zM4 19h24v5H4zM9 9v5M23 19v5',box:'M5 10l11-5 11 5v12l-11 5-11-5zM5 10l11 5 11-5M16 15v12',long:'M5 27L27 5M19 5h8v8',cup:'M6 10h16v9a7 7 0 01-7 7h-2a7 7 0 01-7-7zM22 12h3a3 3 0 010 7h-3M11 3v3M17 3v3',blow:'M4 12h14a4 4 0 10-4-4M4 17h20a4 4 0 11-4 4M4 22h9',ball:'M16 5a11 11 0 100 22 11 11 0 000-22zM8 8c6 4 6 12 0 16M24 8c-6 4-6 12 0 16',cat:'M7 27V9l5 4h8l5-4v18zM12 19v1M20 19v1M15 23h2',fire:'M16 3c2 6 8 8 8 15a8 8 0 01-16 0c0-4 3-5 3-9 3 1 4 3 5 5 1-4 0-7 0-11z',robe:'M11 4l5 6 5-6 6 5-3 5v14H8V14L5 9zM16 10v18',tag:'M4 14V5h9l15 14-9 9zM10 10v1'};
const pc=(a,l)=>a[l-1];
const BOONS={
  sweep:{n:'Sweepstakes',c:'#d8402b',i:'wave',d:l=>`Every ${['5th','4th','3rd'][l-1]} swing sends out a shockwave.`},
  void:{n:'Warranty Void',c:'#d9720b',i:'boom',d:l=>`Destroyed appliances have a ${pc([25,40,55],l)}% chance to explode.`},
  chain:{n:'Chain Reaction',c:'#c23a7a',i:'boom',d:l=>`Explosions are ${l*30}% bigger and set off more explosions.`,w:['void']},
  static:{n:'Static Cling',c:'#3567d6',i:'bolt',d:l=>`Hits zap ${l+1} nearby enemies. Double damage if they're wet.`,w:['wet']},
  wet:{n:'Wet Floor',c:'#1583a8',i:'drop',d:l=>`Swings leave puddles that slow enemies ${pc([35,45,55],l)}%.`},
  clean:{n:'Clean Sweep',c:'#7a4fc9',i:'spin',d:l=>`${6-l} quick kills trigger a spin attack.`,w:['sweep']},
  obs:{n:'Planned Obsolescence',c:'#6b5b4a',i:'clock',d:l=>`Everything on your lawn slowly breaks down (${l*1.5} damage a second).`,w:['void']},
  ret:{n:'Return to Sender',c:'#b8442f',i:'back',d:l=>`Swatted toast hits ${l+1} times harder and explodes.`,w:['chain','ball']},
  ext:{n:'Extended Warranty',c:'#8a5a2b',i:'board',d:l=>`Boards and fences repair themselves (${l*1.5} a second).`},
  ship:{n:'Two-Day Shipping',c:'#96681f',i:'box',d:l=>`A crate with ${l*20} scrap arrives after every wave.`},
  long:{n:'Longer Handle',c:'#2f8a57',i:'long',d:l=>`Your weapon reaches ${l*18}% farther.`,w:['wet','sweep']},
  cup:{n:'Fourth Espresso',c:'#7b3f22',i:'cup',d:l=>`Swing ${l*16}% faster and move ${l*8}% faster.`,w:['static','cat']},
  blow:{n:'Leaf Blower',c:'#cc4419',i:'blow',d:l=>`Blasts enemies and toast away every ${pc([3.2,2.6,2],l)} seconds.`},
  ball:{n:'Tennis Ball Launcher',c:'#557f10',i:'ball',d:l=>`Fires ${l} bouncing ball${l>1?'s':''} at the nearest enemies.`},
  cat:{n:'Guard Cat',c:'#b5561d',i:'cat',d:l=>`The cat leaves the sofa and attacks for ${l*9}.`},
  fire:{n:'Flaming Bristles',c:'#c92a1c',i:'fire',d:l=>`Hits set enemies on fire for ${l*5} damage a second.`,w:['long','void']},
  robe:{n:'Quilted Robe',c:'#3a55a8',i:'robe',d:l=>`+${l*30} health, and you get up ${l*20}% faster.`},
  tag:{n:'Coupon Clipper',c:'#8c3f96',i:'tag',d:l=>`Everything you build costs ${l*15}% less.`}
};
const FUSE={
  storm:{n:'Thunderstorm',of:['static','wet'],i:'bolt',d:'Lightning strikes five enemies every two seconds and soaks them.'},
  recall:{n:'Mass Recall',of:['void','chain'],i:'boom',d:'Every appliance you destroy explodes. Every single one.'},
  spring:{n:'Spring Cleaning',of:['sweep','clean'],i:'spin',d:'Big Sweep charges twice as fast and reaches half again as far.'},
  slam:{n:'Grand Slam',of:['ret','ball'],i:'ball',d:'Every tennis ball explodes, including those from launchers.'},
  colony:{n:'Cat Colony',of:['cat','cup'],i:'cat',d:'Two more cats have opinions about the vacuum.'}
};
const POWER={coffee:'Coffee! Double speed',emp:'EMP! Everything froze',tape:'Duct tape! Boards patched',magnet:'Magnet! All scrap collected'};
const MODS=[
  {n:'Toast Storm',d:'Far more toasters',toast:3},
  {n:'Rainy Day',d:'Everything is soaked and slow',rain:1},
  {n:'Night Shift',d:'It starts dark. Elites pay double',night:1,elite:2.5},
  {n:'Pro Models',d:'Many more gold elites',elite:5},
  {n:'Cheap Boards',d:'Half-strength boards, double scrap',boards:.5,scrap:2},
  {n:'Overclocked',d:'Everyone is faster, you included',speed:1.25},
  {n:'Bulk Order',d:'Half again as many enemies, all weaker',count:1.5,hp:.65},
  {n:'Fry-day',d:'Air fryers everywhere',fryer:3},
  {n:'Elbow Day',d:'Big Sweep charges three times faster',grease:3},
  {n:'Garage Sale',d:'Builds cost half',cost:.5}
];
const CHORES=[
  {k:'kills',n:'Destroy 250 appliances',t:250},{k:'swat',n:'Swat back 15 slices of toast',t:15},{k:'boss',n:'Take down a boss',t:1},
  {k:'build',n:'Build or upgrade 8 defenses',t:8},{k:'elite',n:'Destroy 5 gold elites',t:5},{k:'big',n:'Unleash Big Sweep 8 times',t:8},
  {k:'combo',n:'Reach a 40 combo',t:40,max:1},{k:'clean',n:'Hold 4 waves with the boards untouched',t:4},{k:'power',n:'Grab 5 power-ups',t:5},{k:'fuse',n:'Fuse two boons',t:1},{k:'daily',n:'Play the daily sweep',t:1}
];
const CHOREPAY=30;
const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function dailyFor(day){const r=seeded(hash('smartsweep'+day)),m=[...MODS],take=()=>m.splice(r()*m.length|0,1)[0],a=take(),b=take(),wk=Object.keys(WEAPONS),bk=Object.keys(BOONS);return{day,mods:[a,b],wpn:wk[r()*wk.length|0],boon:bk[r()*bk.length|0],boss:['mega','lawn','home'][r()*3|0],seed:hash(day+'!')}}
function choresFor(day){const r=seeded(hash('chores'+day)),c=[...CHORES];return[0,1,2].map(()=>c.splice(r()*c.length|0,1)[0])}

const GUIDE={dust:'Bites ankles, travels in packs, gets shoved into traps by its own friends.',toast:'Glows red, then fires. The toast can be swatted straight back.',mower:'Stops, shakes, charges in a line. Shreds fences and any appliance in the way.',fryer:'Explodes when it dies, or when it reaches you. Hit it far from the boards.',drone:'Flies over fences and mats. Weak once you catch it.',speaker:'Everything inside its circle is tougher and faster. Hit it first.',bell:'Spots you, rings, and calls four Dustbots. It has your number.',crawler:'Tunnels under your defenses and surfaces near the house.',fridge:'Throws ice that slows you down and never stops delivering Dustbots.',mega:'Drags you in, then rams. Keep moving sideways.',lawn:'Aims its charge at you, not the house. Use that.',home:'Cuts the power, unlocks a door, calls for help, then repeats.'};
const STICKERS=[
  {k:'kills',t:500,n:'Spring clean',d:'Destroy 500 appliances'},{k:'kills',t:5000,n:'Mass recall',d:'Destroy 5,000 appliances'},{k:'swat',t:100,n:'Breakfast is served',d:'Swat back 100 slices'},{k:'boss',t:10,n:'Out of warranty',d:'Take down 10 bosses'},
  {k:'fuse',t:5,n:'Some assembly required',d:'Fuse boons 5 times'},{k:'big',t:75,n:'Elbow deep',d:'Unleash 75 Big Sweeps'},{k:'elite',t:50,n:'Pro remover',d:'Destroy 50 gold elites'},{k:'build',t:100,n:'Not up to code',d:'Build or upgrade 100 defenses'},
  {k:'combo',t:100,n:'On a roll',d:'Reach a 100 combo',max:1},{k:'clean',t:25,n:'Not a scratch',d:'Hold 25 waves with the boards untouched'},{k:'won',t:1,n:'Update uninstalled',d:'Win a full defense'},{k:'streak',t:7,n:'Creature of habit',d:'Reach a 7 day daily streak',max:1}
];
const STICKERPAY=50;
