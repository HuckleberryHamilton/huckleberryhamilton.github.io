/* ================= helpers and the village ================= */
const $=id=>document.getElementById(id),TAU=Math.PI*2,R=Math.random,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,pick=a=>a[R()*a.length|0],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a},angd=(a,b)=>{let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
const HW=36,HH=18,N=43,K=N/36,iso=(x,y)=>({x:(x-y)*HW,y:(x+y)*HH}),uniso=(x,y)=>({x:(x/HW+y/HH)/2,y:(y/HH-x/HW)/2});
const calmMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ================= the towns =================
   Every town is drawn on a 36-unit plan and stretched by K; change N at the top to resize them all.
   b: id, name, x, y, w, d, wall height, door side (s or e, the two sides the camera sees).
   roads: x1, y1, x2, y2, half width. Lamps, hides and posts are nudged to the nearest open ground by setTown. */
const LOOK={osric:['#5d4a3a','#473d36'],dorn:['#6d4338','#2f2825'],wren:['#4b4a68','#8d6a42'],tobin:['#5b5a35','#77492c'],maren:['#3f5a69','#a68658'],sera:['#3f6150','#b9b3a7'],isolde:['#6d4259','#3c2a24'],bram:['#6e5a33','#5b4a39']};
const TOWNS=[
{name:'Blackfen',sub:'A bog village where the rain never stops',style:{},plaza:[18,14.6,5.2],well:[18,15.3],bell:[22.2,16.6],
 dark:['shed','barn','store','hall','cotl'],
 b:[
 ['tavern','The Bent Nail',3,4,6,4.5,86,'s'],['cot1','thatch cottage',15,4,3.5,3.5,73,'s'],['loft','net loft',20.3,3.5,3.6,4,77,'s'],['smoke','smokehouse',27,4,5,4,78,'s'],
 ['shed','woodshed',4,11,3.5,2.6,70,'s'],['cotm','tallow cottage',2.8,16,3.6,3.4,73,'e'],['cott','tinker’s house',8.2,14.2,3,4,75,'s'],['store','grain store',8,20.5,3.4,3,72,'s'],
 ['mill','weaver’s house',25.2,11,3.2,3.6,75,'e'],['barn','barn',30.2,12.5,3.4,4.5,80,'s'],['cotl','lean-to',25.4,17,3.2,3.6,72,'s'],['herb','herb-wife’s cottage',30,19.5,3.2,3,73,'s'],
 ['hall','market shelter',15.4,19.4,4.4,2,70,'s'],['coop','cooper’s house',14,24.5,3.6,3.8,75,'s'],['cots','low cottage',19.4,25,3.6,3.8,73,'s'],['chand','chandlery',3.5,25.5,5,4,77,'s'],['chapel','old chapel',26.5,25.5,5,5.5,100,'s']
],
 exits:[{x:12.5,k:'north',n:'North gate'},{x:23.9,k:'south',n:'Broken wall'}],
 hides:[[10.8,11.4,'hay','Hay cart'],[7.4,23.7,'hay','Hay cart'],[34.2,25.4,'bog','Bog'],[25.6,2.3,'hay','Hay cart']],
 posts:[[13.4,11.6,2.4,14.7,'behind the woodshed'],[23.2,21.2,33.4,29,'to the chapel yard']],
 lamps:[[12.6,9.4],[8.1,9.4],[16.6,11.4],[24.5,9.6],[24.3,15.6],[12.3,19.7],[18.3,23],[24.6,23.8],[29.4,9.7],[9.6,25.4]],
 pud:[[17.2,9.3],[21.4,10.4],[12.6,17.8],[23.9,19.6],[7,22.4],[29,16.4],[18.4,31],[12.5,27.6],[24.4,28],[14,12.4]],
 bog:[35,26.4],reeds:[[33.4,27.8,.26,0],[35.2,24.2,.28,1],[34.9,28.8,.3,0],[35.4,26.6,.22,1]],
 roads:[[12.6,0,12.6,36,1.1],[24.3,8,24.3,36,.8],[3,9.3,36,9.3,.9],[5,22.7,36,22.7,1.2],[6.6,14.4,24,14.4,.8]],
 sus:[
 {id:'osric',n:'Osric',job:'ferryman',home:'loft',coat:'#5d4a3a',hair:'#473d36',rt:[[22,8.4],[25.4,9.2],[24.9,2.4],[19.4,6]]},
 {id:'dorn',n:'Dorn',job:'fish smoker',home:'smoke',coat:'#6d4338',hair:'#2f2825',rt:[[29.5,8.9],[33.2,10],[25.9,3.4],[29.3,13.4]]},
 {id:'wren',n:'Wren',job:'schoolteacher',home:'cot1',coat:'#4b4a68',hair:'#8d6a42',rt:[[16.7,8.4],[13.2,5],[13.4,10.6],[19.4,3]]},
 {id:'tobin',n:'Tobin',job:'tinker',home:'cott',coat:'#5b5a35',hair:'#77492c',rt:[[9.7,19.2],[12.3,16.4],[7.2,14.2],[12.6,21.6]]},
 {id:'maren',n:'Maren',job:'tallow-boiler',home:'cotm',coat:'#3f5a69',hair:'#a68658',rt:[[7.2,17.7],[2,14.7],[5.6,22.5],[1.8,20.6]]},
 {id:'sera',n:'Sera',job:'herb-wife',home:'herb',coat:'#3f6150',hair:'#b9b3a7',rt:[[31.6,23.4],[29.2,21],[34.4,18.2],[28,23.7]]},
 {id:'isolde',n:'Isolde',job:'weaver',home:'mill',coat:'#6d4259',hair:'#3c2a24',rt:[[29.2,12.6],[24.2,13],[24.2,18.6],[27,15.8]]},
 {id:'bram',n:'Bram',job:'cooper',home:'coop',coat:'#6e5a33',hair:'#5b4a39',rt:[[15.8,29.2],[18.5,27],[12.8,25.4],[17,32]]}],
 folk:[
 {id:'tamsin',n:'Tamsin',job:'tapster',coat:'#7a5560',hair:'#7a4030',rt:[[6,9.3],[9.9,9.7],[10.2,5],[12.2,12.6]]},
 {id:'corwin',n:'Old Corwin',job:'net-mender',coat:'#5a646b',hair:'#d2d5d8',rt:[[15.8,13],[20.3,13.4],[17,17.6]]},
 {id:'brenna',n:'Brenna',job:'baker',coat:'#7b6a4c',hair:'#5d4531',rt:[[21,29.8],[24.7,24.8],[19.2,23.4]]}],
 watch:[
 {id:'hal',n:'Halstead',job:'watchman',guard:1,coat:'#36475f',hair:'#444',rt:[[12.6,8],[12.7,13.2],[18,12],[24.5,9],[24.4,13.6]]},
 {id:'jory',n:'Jory',job:'watchman',guard:1,coat:'#36475f',hair:'#444',rt:[[12.6,23.2],[18,23],[24.3,21.6],[24.6,30],[12,31]]},
 {id:'pike',n:'Pike',job:'watchman',guard:1,coat:'#36475f',hair:'#444',rt:[[29,24.4],[29.4,17.8],[24.2,16.4],[20.4,18],[24.4,23]]},
 {id:'gant',n:'Gant',job:'hired blade',guard:1,coat:'#4a3340',hair:'#333',rt:[[7,24.3],[7,13.9],[12.3,15],[12.5,20.4]]}],
 hunts:[
 {pay:40,sus:3,guards:1,folk:2,hp:130,w:'rain',real:['Pell of Anvil'],ty:['fire'],t:'The first writ',i:'“A runaway from the Mage Guild has gone to ground in Blackfen,” Viren says. “It’s wearing some villager’s name. Forty in Enclave notes, once I’m holding the medallion.”'},
 {pay:40,sus:4,guards:2,folk:3,hp:165,w:'rain',real:['Yarrow Marsh'],ty:['peace'],t:'The second writ',i:'“Another, same village. They do nest.” Viren doesn’t look up. “The watch has been doubled since your last visit. I trust nobody could describe you.”'},
 {pay:100,sus:4,guards:3,folk:3,hp:205,hard:1,w:'rain',real:['Corrin Vey'],ty:['fire'],t:'The hundred-gold writ',i:'“This one has killed two Hunters. A hundred, in notes.” Viren smiles, and you like it less than when he doesn’t. “Do come back, Hunter Dell. I’d hate to give it to someone else.”'}],
 out:'Blackfen shrinks to a few wet lights behind you. Viren has a new stack of writs, and none of them are close.'},

{name:'Saltmere',sub:'A harbour town, blind with fog most nights',style:{ground:['#34393a','#2b3133','#3d4343','#30373a'],base:'#30373a',grass:['#5b6a58','#485747'],roof:'#22405c3d',wall:'#5f7f9426',stoneTint:'#7f97a822'},tint:1,tint2:2,
 plaza:[19.4,17,4.3],well:[19.4,16.6],bell:[23.2,18.8],water:[28.8,-1,37,37],piers:[[28.4,8.6,35.6,10.3],[28.4,20,35.6,21.7]],dark:['nets','ice','loft2'],
 b:[['tavern','The Drowned Bell',4,3.8,6,4.2,86,'s'],['a1','chart house',15,3.6,3.6,3.6,75,'s'],['a2','sail loft',20.4,3.8,4,3.4,78,'s'],['b1','rope house',15.4,10.6,3.2,2.8,72,'s'],['b2','customs house',20.8,10.6,4,2.9,78,'s'],['b3','fish house',3,11.4,3.6,3.4,73,'e'],['b4','smuggler’s cottage',7.8,11.6,2.9,3.2,72,'s'],['c1','whaler’s cottage',3.4,17.4,3.9,3.4,74,'s'],['nets','net shed',8.6,17.6,2.7,2.9,70,'s'],['d1','sailmaker’s house',14.6,21.6,3.7,3,74,'s'],['d2','boatbuilder’s house',20.4,21.6,3.9,3,76,'s'],['e1','rigger’s house',3.2,23.6,3.6,3.3,73,'s'],['ice','ice house',8.4,23.8,2.9,3.1,70,'s'],['loft2','cod loft',14.8,27.8,3.4,3.2,73,'s'],['chapel','sailors’ chapel',20.2,27.8,4.6,3.9,98,'s'],['f1','keeper’s cottage',4.4,29.8,4.4,3.1,74,'s']],
 homes:['a1','a2','b2','b3','c1','d1','d2','f1'],
 exits:[{x:12.5,k:'north',n:'Land gate'},{x:34.6,y:20.85,k:'boat',n:'Rowboat'}],
 hides:[[7.3,16.2,'hay','Bait cart'],[28,14.6,'sea','Harbour'],[13,30.4,'hay','Bait cart'],[28,25.8,'sea','Harbour']],
 posts:[[14.2,15.6,1.7,22.3,'behind the net sheds'],[25.6,21,33.6,9.4,'to the end of the long pier']],
 lamps:[[12.7,9.4],[7,9.5],[19.2,9.4],[27.2,9.4],[25.6,15],[15.2,17.4],[12.6,22.2],[19.3,20.7],[27.2,21],[12.7,26.4],[26.6,26.6],[32.6,20.4]],
 roads:[[12.5,0,12.5,33,1.1],[27.2,2,27.2,34,1.5],[2.5,9.4,28,9.4,.8],[2.5,22.2,13,22.2,.7],[12.5,26.2,28,26.2,.9],[19,17,28,17,1.6],[12.5,16.6,19,16.6,1.2],[2.4,16.2,12,16.2,.6]],
 sus:[['hob','Hob','net-hauler','osric'],['garrick','Garrick','whaler','dorn'],['linnet','Linnet','chartmaker','wren'],['pip','Pip','rigger','tobin'],['agna','Agna','fish-gutter','maren'],['nan','Nan Merrow','shell-seller','sera'],['coral','Coral','sailmaker','isolde'],['tully','Tully','boatbuilder','bram'],['ewan','Ewan','lampkeeper','osric'],['idony','Idony','customs clerk','wren'],['rafe','Rafe','smuggler','tobin'],['bettany','Bettany','rope-maker','maren']],
 folk:[['nessa','Nessa','tapster','tamsin'],['bartram','Old Bartram','retired sailor','corwin'],['dilly','Dilly','pie-seller','brenna']],
 watch:[['corbin','Corbin'],['dace','Dace'],['ruddock','Ruddock'],['sharpe','Sharpe','harbour bailiff','gant']],
 hunts:[
 {pay:40,sus:4,guards:2,folk:2,hp:165,w:'fog',real:['Maudlin Teague'],ty:['illusion'],t:'Something in the fog',i:'“Saltmere,” says Viren. “Boats, fish, and one mage who hasn’t had the sense to board anything yet. Mind the fog. It gets in everywhere.” He watches you a moment too long. “It must be hard to keep dry.”'},
 {pay:40,sus:4,guards:2,folk:3,hp:175,w:'rain',run:300,real:['Aldous Finch'],ty:['fire'],t:'The night boat',i:'“A rowboat goes out with the tide tonight, and somebody has paid for a seat.” Viren taps the hour on the writ. “I don’t pay for mages who get away.”'},
 {pay:45,sus:4,guards:3,folk:3,hp:185,w:'clear',real:['Orrel of Salt Street'],ty:['healer'],t:'A clear night',i:'“No rain, no fog. You’ll have a full moon and a sober watch.” Viren sounds almost sorry for you. “Everyone will be able to see everyone. I’m told honest people like that.”'},
 {pay:40,sus:5,mages:2,guards:2,folk:3,hp:150,w:'fog',real:['Ash Oakley','Rowan Oakley'],ty:['fire','healer'],t:'The Oakleys',i:'“Two on one writ. Same blood.” Viren slides it across with one finger. “When the first one drops, the second will know it. So be quick, or be very clever.”'}],
 out:'You leave Saltmere with fish on your boots and salt in your hair. The next writ says to pack for snow.'},

{name:'Tower Pass',sub:'A mining village high in the Knifehills, deep in snow',style:{ground:['#a9b7c4','#b8c5d0','#98a8b8','#c3ced8'],base:'#a3b2c0',grass:['#7b8b98','#8b9aa6'],roof:'#1a28361f',wall:'#2a384a30',stone:1,snow:1,stoneTint:'#c5d5e33d'},tint:2,tint2:3,
 plaza:[17,18,4.3],well:[17,17.8],bell:[20.7,18.7],dark:['store','barn','shaft'],
 b:[['p1','goatherd’s hut',3,3.2,3.9,3.5,74,'s'],['p2','trapper’s hut',8,3.4,3,3.2,72,'s'],['tavern','The Last Fire',16.2,3,5.2,4.1,86,'s'],['p4','assay office',24,3.3,3.4,3.6,75,'s'],['p5','woodcutter’s hut',29.6,3.4,3.6,3.5,74,'s'],['q1','bone-setter’s hut',3.4,10,3.4,3.6,73,'e'],['q2','furrier’s house',8.3,10.2,2.9,3.2,72,'s'],['store','ore store',16.2,10.2,3.2,3,70,'s'],['q4','smithy',21.4,10,3.6,3.1,76,'s'],['q5','mule barn',28.8,10,4.2,3.6,80,'s'],['r1','cookhouse',3.2,16.8,4.1,3.2,74,'s'],['barn','goat barn',8.5,17,2.7,3.1,72,'s'],['r3','surveyor’s house',24.4,16.4,3.5,3.4,75,'s'],['r4','miner’s house',30.2,16.8,3.2,3.4,73,'s'],['s1','laundry',4,24,3.6,3.2,73,'s'],['s2','bunkhouse',9,24.2,2.4,3.1,72,'s'],['s3','long house',15.2,24.4,3.8,3.2,75,'s'],['shaft','winch house',22.3,24.4,3.2,3.4,78,'s'],['chapel','shrine of Tyrillia',27.4,23.8,4.7,4.5,100,'s'],['u1','low hut',3.8,30.2,4.2,2.9,72,'s'],['u2','high hut',15,30.6,3.7,2.7,72,'s']],
 homes:['p1','p2','p4','p5','q1','q2','r3','r4'],
 exits:[{x:12.5,k:'north',n:'Pass gate'},{y:21.9,k:'east',n:'Mine road'}],
 hides:[[2,15.2,'drift','Snowdrift'],[34,14.9,'drift','Snowdrift'],[13.9,9.4,'hay','Hay sledge'],[25.4,30.6,'drift','Snowdrift']],
 posts:[[14.2,14.8,2,22,'to the goat pens'],[21.2,23,33.6,29.8,'behind the shrine']],
 lamps:[[12.7,8.6],[7.2,8.5],[22.7,8.5],[27.6,8.8],[12.6,15.2],[21.6,15.4],[14.2,21.8],[21,22],[29.2,22],[12.6,28.8],[20.8,29.4],[33.6,15]],
 roads:[[12.5,0,12.5,33,1.1],[2,8.5,34,8.5,.8],[2,15.2,34,15.2,.8],[2,22,36,22,.9],[12.5,29,21,29,.6],[20.7,22,20.7,33,.8],[27,8.5,27,15.2,.7]],
 sus:[['ulric','Ulric','goatherd','osric'],['stig','Stig','miner','dorn'],['eira','Eira','surveyor','wren'],['kit','Kit','trapper','tobin'],['marta','Marta','cook','maren'],['vesna','Vesna','bone-setter','sera'],['ylva','Ylva','furrier','isolde'],['boris','Boris','smith','bram'],['anders','Anders','woodcutter','osric'],['freya','Freya','assayer','wren'],['joss','Joss','mule driver','tobin'],['helga','Helga','laundress','maren']],
 folk:[['runa','Runa','tapster','tamsin'],['sten','Old Sten','retired miner','corwin'],['gerda','Gerda','baker','brenna']],
 watch:[['bjarn','Bjarn'],['torvald','Torvald'],['ivar','Ivar'],['skarde','Skarde','bounty man','gant']],
 hunts:[
 {pay:45,sus:4,guards:2,folk:2,hp:180,w:'snow',real:['Osk the Younger'],ty:['peace'],t:'Fresh snow',i:'“Tower Pass. Miners, goats, and a mage who melts a path to the privy every morning.” Viren doesn’t smile. “The watch up there hunts wolves in the off season. They can read a track.”'},
 {pay:45,sus:4,guards:3,folk:3,hp:190,w:'clear',real:['Hale Winterbourne'],ty:['illusion'],t:'Knifehill moon',i:'“It’s stopped snowing. You’ll see your breath, and so will everybody else.” He stamps the writ. “This one used to teach. Ask it something, if you get the chance. I never do.”'},
 {pay:50,sus:5,guards:3,folk:3,hp:200,w:'snow',run:330,real:['Isa Crane'],ty:['healer'],t:'Before the pass closes',i:'“The last mule train goes down tonight. After that, nobody leaves until spring.” Viren counts out nothing at all. “If our friend is on it, you needn’t hurry back.”'},
 {pay:55,sus:5,mages:2,guards:3,folk:3,hp:175,hard:1,w:'snow',real:['Merle Thorne','Wynn Thorne'],ty:['fire','illusion'],t:'Two in the snow',i:'“A married pair. They were asked to surrender politely.” Viren turns the writ so you can see the burn marks. “The last Hunter was polite.”'}],
 out:'You come down out of the Knifehills with numb hands. Viren has asked for you by name. That has never once been good.'},

{name:'Marrowgate',sub:'A walled market town, a mile from the Enclave’s door',style:{ground:['#3b3d42','#34363b','#42454a','#383a40'],base:'#36383e',grass:['#4b5548','#414a40'],slate:1,paved:1,wall:'#7a5a3a1c',stoneTint:'#a08a6a18'},tint:3,tint2:1,
 plaza:[18.2,17,5],well:[18.2,16.4],bell:[22.6,18.6],dark:['hall','ware','stable'],
 b:[['m1','wine cellar',3,3.2,4.2,3.8,80,'s'],['m2','scribe’s rooms',8.4,3.4,2.7,3.5,78,'s'],['m3','bookshop',15,3.2,4,3.8,84,'s'],['m4','money house',20.6,3.2,3.6,3.8,82,'s'],['tavern','The Honest Scale',27.4,3,5.4,4.2,92,'s'],['n1','dressmaker’s',3,10,3.5,3.4,78,'e'],['n2','locksmith’s',8.3,10,2.8,3.4,76,'s'],['n3','apothecary',15.2,10,3.3,2.7,76,'s'],['ware','warehouse',20.4,10,3.6,2.7,78,'s'],['n5','brewer’s house',27.2,10.2,3.1,3.4,78,'e'],['n6','back tenement',32,10.2,2.4,3.4,80,'s'],['o1','butcher’s house',3,16.8,3.9,3.1,78,'s'],['stable','stable',8.5,16.8,2.7,3.1,74,'s'],['o3','guildhall',28.6,17,4.4,3.3,88,'s'],['hall','market hall',16,20.8,4,1.5,70,'s'],['v1','tannery',3,23.6,3.7,3.2,76,'s'],['v2','tall house',8.4,23.6,2.8,3.2,84,'s'],['v3','candle shop',15,24.8,3.6,3,78,'s'],['v4','coin shop',20.4,24.8,3.5,3,78,'s'],['chapel','Enclave chapel',27.4,23.8,5,4.6,108,'s'],['w1','poorhouse',3.4,30,4.4,2.9,76,'s'],['w2','watch post',8.9,30.2,2.3,2.8,76,'s'],['w3','printer’s',15.2,30.8,3.8,2.6,76,'s'],['w4','cobbler’s',20.8,30.8,3.6,2.6,76,'s']],
 homes:['m1','m3','m4','n1','n2','n5','v3','v1'],
 exits:[{x:12.6,k:'north',n:'Market gate'},{x:25.6,k:'south',n:'Postern'}],
 hides:[[7.6,14.6,'drain','Sewer'],[14,29.4,'hay','Hay cart'],[31,14.9,'drain','Sewer'],[26.2,31.8,'hay','Hay cart']],
 posts:[[14.4,14.6,1.8,21.4,'behind the tannery'],[24.6,22.6,33.9,22.2,'to the chapel garden']],
 lamps:[[12.8,8.6],[7.8,8.7],[19.8,8.7],[25.7,8.8],[31,8.7],[12.8,15],[25.7,15],[21.8,14.4],[14.4,20],[22.4,22],[12.8,22.2],[25.8,22.4],[12.8,28.8],[25.6,29.4],[19.7,29.1]],
 roads:[[12.7,0,12.7,36,1.2],[25.6,8,25.6,36,1]],
 sus:[['nicol','Nicol','wine seller','osric'],['drummond','Drummond','butcher','dorn'],['celia','Celia','bookseller','wren'],['felix','Felix','locksmith','tobin'],['joan','Joan','candle seller','maren'],['agathe','Agathe','apothecary','sera'],['rosalind','Rosalind','dressmaker','isolde'],['hugo','Hugo','brewer','bram'],['silas','Silas','money changer','osric'],['livia','Livia','scribe','wren'],['quill','Quill','pickpocket','tobin'],['winifred','Winifred','landlady','maren']],
 folk:[['beatrix','Beatrix','tapster','tamsin'],['fenwick','Old Fenwick','beggar','corwin'],['mabel','Mabel','bun-seller','brenna']],
 watch:[['crispin','Crispin'],['alder','Alder'],['lorne','Lorne'],['voss','Voss','Enclave man','gant'],['tamber','Tamber']],
 hunts:[
 {pay:50,sus:4,guards:3,folk:3,hp:190,w:'rain',real:['Lucan Pryce'],ty:['fire'],t:'Close to home',i:'“Marrowgate. You could walk there from my desk.” Viren folds his hands. “I’ll hear about it by breakfast, whatever it is. I always do.”'},
 {pay:50,sus:5,mages:2,guards:3,folk:3,hp:170,w:'clear',real:['Merrit Sloane','Arden Sloane'],ty:['illusion','peace'],t:'The Sloanes',i:'“They sell charms at the market. The charms work, which is the problem.” He passes you one writ with two names. “Clear skies tonight. Keep your hat on, so to speak.”'},
 {pay:55,sus:5,guards:4,folk:3,hp:205,w:'fog',real:['Ambrose Kell'],ty:['peace'],t:'Blessed hands',i:'“This one blessed my mother’s house,” says Viren, and for once he isn’t reading from anything. “Be quick with it.” Then the face closes up again. “And clean.”'},
 {pay:60,sus:5,guards:4,folk:3,hp:215,hard:1,w:'rain',run:330,real:['Cass Underhill'],ty:['illusion'],t:'The one who knows',i:'“It’s telling people there’s an elf in the Enclave.” Viren lets that sit on the desk between you. “Ridiculous, of course. It has a coach at the postern tonight. See that it misses it.”'},
 {pay:100,sus:5,mages:2,guards:4,folk:3,hp:200,hard:1,w:'rain',real:['Archmage Selwyn','Perrin Selwyn'],ty:['fire','healer'],t:'The last writ',i:'“A hundred each,” says Viren. “An archmage of the Guild, and its apprentice. The whole Enclave would like to watch.” He caps his ink. “It’s going to rain, Hunter Dell. Do wear your hood.”'}],
 out:''}];

/* the town we're in; setTown fills all of these */
let TOWN,CUR=-1,B=[],WELL,BELL,EXITS=[],HIDES=[],POSTS=[],LAMPS=[],PUD=[],DRESS=[],WATER=null,PIERS=[],SUS=[],FOLK=[],WATCH=[],street;
const bld=id=>B.find(b=>b.id===id);
/* weather: what it does to her eyes, to sight and to sound */
const WX={rain:{n:'Rain',s:'Rain',d:'It comes and goes. While it falls, your eyes glow in the open with your hood down.',b:['What a shithole.','Rain. Naturally.','At least the rain covers the footsteps.']},
 fog:{n:'Fog',s:'Fog',d:'It lifts now and then. While it’s down, nobody sees far, and your eyes glow everywhere, even under the eaves.',b:['I can’t see my own boots.','Fog. My eyes will light up like a harbour lamp.']},
 clear:{n:'Clear sky, full moon',s:'Dry',d:'Dry, so your eyes don’t glow. But the moon is bright and people see much farther, and showers do blow through.',b:['A dry night. I feel almost human.','That moon is no friend of mine.']},
 snow:{n:'Snow',s:'Snow',d:'It comes and goes. While it falls, your eyes glow in the open. Snow muffles your steps but keeps your tracks.',b:['Cold. Quiet. Every step shows.','I hate snow. It remembers you.']},
 lull:{n:'A dry spell',s:'Dry',d:'Your eyes don’t glow. With your hood down you’re just a woman out late.',b:[]}};
/* said when the sky is about to turn, and when it has */
const SKY={dry:['It’s easing off.','There. A bit of sky.'],rain:['Rain’s coming back.','I can smell it. Hood.'],fog:['The fog’s rolling in.','Here comes the fog. Hood.'],snow:['More snow coming.','First flakes. Hood.']};
/* Lira cut her own ears down. People notice, and they ask. Nobody can prove anything from it, but they do compare stories. */
const EARS=[['“Frostbite. I was six.”','Frostbite','“Poor lamb.” They pull their own hat down a little.'],['“A dog had them.”','A dog','“What, both?” They think about it. “Big dog.”'],['“The Enclave. Wrong house.”','The Enclave','They look at the ground. “Aye. They do that.”']];
const CHAT={
 sus:['“Can’t sleep either?” They shuffle up to make room under the lantern.','“Don’t see many new faces. Don’t see many faces at all, this hour.”','“If you’re selling, I’m not buying. If you’re lost, so am I.”'],
 guard:['“You’d be safer indoors, miss.” He says it kindly enough. He’ll know your face next time.','“Quiet so far. Say that to a watchman and he’ll spit, mind.” He spits.','“If you see anyone creeping about in a hood, you shout.” You promise you will.'],
 folk:['“You’re not from here.” It isn’t unfriendly. “Ask, then. Everyone does, sooner or later.”','“I know everybody’s business. It’s not a gift, it’s thin walls.”']};
/* Three signs per writ. You hear one, see one and find one. Only the mage has all three. */
const SIGN={
 voice:[
  {t:'Speaks of the guild',y:'“Once the guild clears us, I can go home. Not before.”',n:'“Guilds, crowns, Enclaves. All after the same three coppers.”'},
  {t:'Prays in old casting-speech',wx:'rain',y:'You don’t know the words, but the rain stops to hear them.',n:'“Tyrillia, keep my roof up and my neighbours out of my woodpile.”'},
  {t:'Counts days to a boat west',y:'“Two more nights. Then the boat, and no more Blackfen.”',n:'“Boats? I get sick watching the river from the bank.”'},
  {t:'Hums three notes, always the same',y:'Three notes, over and over. Your teeth ache on the third.',n:'A drinking song, badly. They’ve forgotten the second verse.'},
  {t:'Argues with someone who isn’t there',y:'“No. No, I said not here.” A pause, as if for a reply. “Because they’d burn us both.”',n:'“Stupid boots. Stupid mud.” Only talking to themselves, like anyone.'},
  {t:'Swears by the Library',y:'“Stacks and shelves, that’s cold!” Nobody raised in a bog swears like that.',n:'“Pig’s arse, that’s cold!” Local, born and bred.'},
  {t:'Answers before the question',y:'A door creaks. They’ve said “It’s only the wind” before it opens.',n:'Someone calls to them twice. “What? Eh? Say again?”'},
  {t:'Names herbs in their sleep-talk',y:'“Ashwort, three parts. Nightbell, one. Never stir it left.” They’re half asleep on their feet.',n:'“Turnips,” they mumble, half asleep. “More turnips.”'}],
 habit:[
  {t:'Rain bends around them',wx:'rain',fx:'dry',y:'Dry shoulders. The rain is falling around them, not on them.',n:'Soaked to the skin and sneezing.'},
  {t:'Flames lean toward them',fx:'flame',y:'The lantern flame bows as they go by, like a dog that knows its owner.',n:'The lantern doesn’t so much as flicker.'},
  {t:'Flinches from cold iron',y:'They step wide of every iron hinge and nail.',n:'They lean on an iron railing and scratch their back with it.'},
  {t:'Leaves frost where they step',no:'snow',fx:'frost',y:'Each footprint goes white at the edges, then melts.',n:'Mud. Ordinary footprints, full of ordinary mud.'},
  {t:'Sparks jump from their fingers',fx:'spark',y:'They shake out a cramped hand, and blue light snaps between the fingers.',n:'They crack their knuckles. It’s disgusting, but it isn’t magic.'},
  {t:'Steams in the cold',wx:'rain',fx:'steam',y:'The rain hisses where it lands on them. They’re warm as a kettle.',n:'Blue lips, chattering teeth. As cold as you are.'},
  {t:'Their shadow lags behind',fx:'shadow',y:'They stop. Their shadow takes one more step, then stops too.',n:'One shadow, right where it should be.'},
  {t:'Traces shapes in the air',fx:'trace',y:'One finger is always moving. Circle, line, circle. It’s a casting drill.',n:'Hands shoved deep in their pockets the whole time.'}],
 keep:[
  {t:'Burns green candles',y:'A candle stub behind the flour. Its wick is still warm, and green.',n:'Tallow ends. Yellow, cheap, and stinking of mutton.'},
  {t:'Hides guild wax',y:'Mage Guild sealing wax, sewn inside the mattress.',n:'The mattress holds straw, two coppers and a great many fleas.'},
  {t:'Keeps scorched pages',y:'Pages under the floorboard, burned at the edges by somebody’s fingertips.',n:'One book: a prayer almanac, with a grocery list in it.'},
  {t:'Lines the sills with salt',y:'A neat line of salt on every sill, and it hasn’t got damp. In this weather.',n:'Dead flies on the sills. Nobody’s wiped them since spring.'},
  {t:'Turns the mirror to the wall',y:'A good mirror, facing the wall. You turn it, and it’s a breath slow to show you.',n:'A cracked mirror over the basin. It shows you exactly how tired you look.'},
  {t:'Bottles the rain',y:'Nine bottles of rainwater, each labelled with a date. Two of the dates haven’t happened yet.',n:'Nine bottles, all empty. All gin.'},
  {t:'Ties red thread to the bed',y:'Red thread, knotted seven times on each bedpost. Someone doesn’t want to be found in their dreams.',n:'One leg of the bed is a stack of bricks. That’s all that’s holding it up.'},
  {t:'Owns boots that never touched mud',y:'Fine city boots in a box, polished, with a chapter mark on the heel.',n:'One pair of boots, more patch than boot.'}]};
const CAT=['voice','habit','keep'],HOW={voice:'Listen nearby',habit:'Watch them',keep:'Search their home'};
const MUTTER=['Rain’s in my boots again.','Who waters down the ale and the lamp oil?','My knee says snow.','Every shadow’s a mage, lately.','Quiet night. I hate those.','Is that my cat, or someone else’s?'];
/* Not everybody hates elves. Corwin can't be bothered, and either Tamsin or Brenna (it changes each run) is on Lira's side. Listen to them mutter. */
const MIND={
 ally:{mutter:['My gran danced with an elf once. Best week of her life.','They hang elves in the cities. For what? Ears?','Enclave this, Enclave that. Who asked them?'],
  see:['Oh! Your eyes. Gran said they were lovely, and she was right.','I won’t say a word, love. Mind the watch, when it’s wet.'],hood:'I don’t talk to hoods, love. Let me see who I’m talking to.',blood:['You had to do that? Here?','I didn’t see it. I wish I hadn’t.'],hi:'You came back. Quick, before someone looks.'},
 shrug:{mutter:['Elves, mages, taxes. My knees hurt just the same.','Eighty years of politics and my roof still leaks.','Everyone’s so angry. Have they tried sitting down?'],
  see:['Elf, are you? Mind the puddle.','Glowing eyes. Huh. Must save on candles.'],hood:'Hood, no hood. All the same to me.',blood:['Bit late for that sort of noise.','I’m old. I didn’t see anything. I never do.'],hi:'You again. Still not dead, either of us.'}};
const LINE={
 friend:['Huh. A decent one.','She didn’t scream. That’s new.','Don’t get used to it, Lira.'],
 hidden:['Walk on. Good villager.','Look at that. Nobody here.','I could be furniture.'],
 spot:['Shit.','Don’t look at me.','Keep walking. Please.'],
 hoodDn:['Better. I could hear a mouse lie.','Quick look. Quick.'],hoodUp:['Eyes to myself.','Back in the dark.'],
 yes:['Interesting.','That’s not nothing.','Oh, you’re careless.'],no:['Just a person, then.','Not you. Lucky you.','Cross that one off.'],
 found:['There you are.','Forty gold, walking around in boots.'],
 down:['Stay down. Damn it, the wound’s closing.','They never stay down.'],kill:['Heal that.','All better.'],
 med:['Still warm.','There you are, you ugly little coin.'],
 inno:['That one was just a person.','No. No, no. Damn it.'],
 wit:['They saw my eyes.','No, no, no. Come back here.'],hurt:['Ow. Bastard.','That one counts.','I liked those ribs.'],
 bribe:['Money well wasted.'],threat:['I meant it. That’s the worst part.'],frame:['Blame the dead. They don’t mind.'],
 lamp:['Better.','Who needs light?'],bell:['Wonderful. Bells.'],out:['Done. Gone.']};

/* ================= what kind of mage, and what they say when Lira doesn't swing =================
   k: the line on the writ. plea: asked for mercy. go: let go. boon: what they leave her with. */
const CRAFT={
 fire:{n:'Fire',k:'Fire. Dodge it, and strike between spells.',plea:['“You’re not going to say anything first? They usually say something.” The green light gutters in their hands.','“I burned a Hunter once. He was going to burn me. I’d like to stop now, if I can.”'],go:'“Take this. It’s kept worse than me off my skin.” They press something hot into your palm.',boon:'ward',b:'Spells hurt you a third less.',up:['Enclave dog!','I knew they’d send someone.']},
 illusion:{n:'Illusions',k:'Illusions. Only the real one casts a shadow, and only the real one has footsteps.',plea:['“Which one of us are you talking to?” Then, much quieter: “Please. It’s me. I’m tired of being three people.”','“I made my mother think I was home for six years. I’d like to actually go.”'],go:'“You’ve got something to hide too. I can always tell.” They touch your eyelids, and their fingers are cold.',boon:'veil',b:'Once a hunt, the first person to see your eyes will doubt it.',up:['Pick one, Hunter.','Which of us did you come for?']},
 healer:{n:'Healing',k:'Healing. They close their own wounds, and other people’s. Don’t let up.',plea:['“I set a boy’s arm this morning. He’ll need the splint off in a month. Will you tell somebody?”','“You’re bleeding,” they say, and they’re looking at your ribs and not at the knife.'],go:'“Hold still.” It takes them three seconds to fix something that’s hurt you for years. “I’ll leave you a pot. Use it.”',boon:'balm',b:'A free pot of salve before every hunt.',up:['I don’t want to do this.','Please don’t make me fight you.']},
 peace:{n:'Unknown',k:'Nothing on record. Nobody has ever seen them cast.',plea:['They don’t run. They hold out both hands, empty. “I haven’t cast since I was nineteen. I just didn’t hand back the medallion.”','“I heard you on the roof. I put the kettle on, and then I felt stupid, so I came outside.”'],go:'“Here. It’s all I saved.” It’s ten gold, in a sock. They won’t take it back.',boon:'coin',b:'Ten gold, and you’ll think about it for a while.',up:['Oh. It’s tonight, then.','I won’t fight you.']}};
/* Viren weighs a dud. One answer fits what really happened; the others don't. */
const VIREN={
 cold:{q:'“It’s cold,” says Viren. He holds the medallion against his cheek. “They’re always warm.”',a:{rain:'“It lay in a puddle half the night.”',fog:'“Everything’s cold in that fog.”',clear:'“It’s a long walk back on a dry night.”',snow:'“I dropped it in a snowbank.”'}},
 how:{q:'“And how did it go?” Viren isn’t writing anything down. That’s worse.',a:{quiet:'“Quietly. Nobody woke up.”',bell:'“Badly. They rang the bell.”',fire:'“It burned down half the street.”'}},
 name:{q:'“Remind me,” says Viren, turning it over, “whose name was it using?”'}};

/* ================= Lira's moving portrait =================
   Two sheets of four aligned paintings: calm, smirk, sneer, glowing. The shader blends expressions and
   hood, shows the glow only around her eyes, and bends the paint for blinks, breath, glances, hair and speech.
   Positions are in painting pixels, 0 to 512. */
const FS=`precision highp float;uniform sampler2D up,dn;uniform vec2 res,mid,look;uniform float span,t,lid,red,glow,hood,talk,tilt,brow,fade;uniform vec3 mix3;
vec3 cel(sampler2D s,float i,vec2 p){vec2 q=clamp(p/512.,.004,.996);return texture2D(s,(q+vec2(mod(i,2.),floor(i/2.)))*.5).rgb;}
// each eye is two arcs between its corners. A closing lid is painted over it: skin with a crease above, lashes along the edge
vec2 eye(vec2 p,vec2 c,float hw,float sl,float u0,float d0){float k=(p.x-c.x)/hw,u=1.-k*k;if(u<=0.)return p;float m=c.y+sl*(p.x-c.x);if(p.y>m-u0*u&&p.y<m+d0*u)p.x-=look.x*2.6*u*u;return p;}
vec3 shut(vec3 c0,vec2 p,vec2 c,float hw,float sl,float u0,float d0,vec3 skin,float side){float k=(p.x-c.x)/hw,u=1.-k*k;if(lid<.02||u<=-.25)return c0;float w=max(u,0.),m=c.y+sl*(p.x-c.x),L=m-u0*w,B=m+(d0-1.)*w,N=mix(L,B,lid),h=max(N-L,.01),v=clamp((p.y-L)/h,0.,1.);
 float on=smoothstep(L-3.,L+2.,p.y)*smoothstep(N+.7,N-.5,p.y)*smoothstep(0.,.22,u)*smoothstep(0.,.12,lid);
 float form=mix(.56,1.,smoothstep(.12,.85,v))*mix(1.,.86,smoothstep(.8,1.,v));form*=mix(.66,1.,smoothstep(0.,.8,w));form*=1.-.24*max(0.,k*side);
 c0=mix(c0,skin*form,on);
 float cr=exp(-pow((p.y-L+.4)/1.1,2.))*smoothstep(.05,.5,u)*lid;c0*=1.-.12*cr;
 float th=.55+.85*w+.35*max(0.,k*side),la=exp(-pow((p.y-N)/th,2.))*smoothstep(-.18,.12,u);
 float s=p.x+(p.y-N)*k*.9,len=(1.6+1.7*max(0.,k*side))*smoothstep(-.1,.5,u),st=smoothstep(.25,.95,sin(s*2.7)*.5+.5)*step(0.,p.y-N)*smoothstep(len,0.,p.y-N);
 return mix(c0,vec3(.10,.06,.055),clamp(la*.92+st*.55,0.,1.)*smoothstep(0.,.3,lid));}
float blob(vec2 p,vec2 c,float r){return smoothstep(r,r*.2,distance(p,c));}
vec3 face(sampler2D s,vec2 p,float g){vec3 c=cel(s,0.,p)*mix3.x+cel(s,1.,p)*mix3.y+cel(s,2.,p)*mix3.z;float m=max(blob(p,vec2(188.,203.),34.),blob(p,vec2(266.,199.),36.));return mix(c,cel(s,3.,p),clamp(m*1.6,0.,1.)*g);}
void main(){vec2 o=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec2 p=mid+(o-res*.5)*span/res.y;vec2 raw=p;
 {vec2 q=p-vec2(235.,350.);float a=tilt*smoothstep(430.,320.,p.y)*smoothstep(215.,120.,abs(p.x-235.));p=vec2(235.,350.)+mat2(cos(a),-sin(a),sin(a),cos(a))*q;}
 float body=smoothstep(205.,150.,abs(p.x-245.));p.y+=2.6*sin(t*1.45)*smoothstep(300.,460.,p.y)*body;p.y+=.7*sin(t*1.45-.5)*body;
 vec2 f=(p-vec2(232.,215.))/vec2(92.,140.);float hair=smoothstep(.95,1.3,length(f))*smoothstep(1.9,1.4,length(f));
 p.x+=hair*smoothstep(150.,430.,p.y)*(2.4*sin(t*1.2+p.y*.03)+1.*sin(t*2.6+p.y*.06));
 vec2 dq=(p-vec2(230.,215.))/vec2(105.,145.);p-=look*vec2(6.,4.)*max(0.,1.-dot(dq,dq));
 vec2 b1=(p-vec2(186.,184.))/vec2(36.,14.),b2=(p-vec2(262.,178.))/vec2(40.,16.);p.y+=brow*3.*(max(0.,1.-dot(b1,b1))+max(0.,1.-dot(b2,b2)));
 vec2 q0=p;p=eye(p,vec2(188.,205.5),17.,.2,10.,6.5);p=eye(p,vec2(263.2,203.7),21.,-.18,14.,6.5);
 float k=(p.x-231.)/31.,below=p.y-289.5,gap=0.;
 if(talk>.01&&below>0.){float pf=max(0.,1.-k*k),j=(p.x-231.)/60.,wd=max(0.,1.-j*j),g=8.*talk*pf;if(below<g)gap=smoothstep(0.,1.,below)*smoothstep(0.,1.,g-below);else p.y-=mix(g,8.*talk*wd,smoothstep(0.,30.,below))*smoothstep(350.,310.,p.y);}
 vec3 c=mix(face(dn,p,glow),face(up,p,glow),hood);c=shut(c,q0,vec2(188.,205.5),18.5,.2,11.5,6.5,vec3(.46,.31,.25),-1.);c=shut(c,q0,vec2(263.2,203.7),22.5,-.18,15.,6.5,vec3(.57,.405,.34),1.);
 if(gap>0.)c=mix(c,vec3(.10,.03,.03)+vec3(.42,.36,.28)*smoothstep(3.,1.4,below)*smoothstep(.85,.4,abs(k)),gap);
 float open=1.-lid,pu=.85+.15*sin(t*2.3);
 c+=vec3(.22,.45,.95)*glow*open*pu*(blob(p,vec2(188.,203.),30.)+blob(p,vec2(266.,199.),32.))*.55;
 float gray=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(gray)*vec3(1.5,.42,.36)+.04,red*.65);
 float a=1.;if(fade>.5)a=smoothstep(0.,.03,raw.y/512.)*smoothstep(1.,.86,raw.y/512.)*smoothstep(0.,.12,raw.x/512.)*smoothstep(1.,.92,raw.x/512.);
 gl_FragColor=vec4(c*a,a);}`;
function Portrait(){
 const cv=document.createElement('canvas'),P={cv,mood:0,m:[1,0,0],glow:0,hood:1,lid:0,red:0,talk:0,blink:2,look:[0,0],w:[0,0],wt:0,tilt:0,brow:0,br:0};let gl,u={},ims=[],ok=0,c2;
 [ART_UP,ART_DN].forEach((s,i)=>{const im=new Image();im.onload=()=>{ims[i]=im;if(++ok===2)init()};im.src=s});
 function init(){gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true});if(!gl){c2=cv.getContext('2d');return}
  const sh=(k,s)=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o},g=gl.createProgram();
  gl.attachShader(g,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));gl.attachShader(g,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(g,0,'a');gl.linkProgram(g);gl.useProgram(g);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  ims.forEach((im,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);for(const [k,v] of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)});
  for(const n of['up','dn','res','mid','look','span','t','lid','red','glow','hood','talk','tilt','brow','fade','mix3'])u[n]=gl.getUniformLocation(g,n);gl.uniform1i(u.up,0);gl.uniform1i(u.dn,1)}
 P.dock=el=>{if(cv.parentNode!==el)el.appendChild(cv)};
 // o: mood 0 calm 1 smirk 2 sneer, glow, hood, closed, talk, red, look, big
 P.draw=(o,dt)=>{if(ok<2||!cv.parentNode)return;const e=k=>Math.min(1,dt*k),bx=cv.parentNode.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=Math.max(1,bx.width*d|0),h=Math.max(1,bx.height*d|0);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  let s=0;for(let i=0;i<3;i++){P.m[i]+=((o.mood===i?1:0)-P.m[i])*e(8);s+=P.m[i]}P.glow+=(o.glow-P.glow)*e(6);P.hood+=((o.hood?1:0)-P.hood)*e(7);P.red+=((o.red||0)-P.red)*e(9);
  P.wt-=dt;if(P.wt<=0){P.wt=1.2+R()*2.6;const a=R()<.35;P.w=a?[0,0]:[(R()*2-1)*.8,(R()*2-1)*.4];P.br=R()<.3?1:0;if(R()<.4)P.blink=Math.min(P.blink,0)}
  const L=o.look||P.w;P.look[0]+=(L[0]-P.look[0])*e(5);P.look[1]+=(L[1]-P.look[1])*e(5);P.brow+=(P.br-P.brow)*e(6);P.tilt+=(P.look[0]*.02+(o.closed?.03:0)-P.tilt)*e(5);
  P.blink-=dt;if(P.blink<-.2)P.blink=2+R()*4;const b=P.blink<0?Math.sin(Math.PI*Math.min(1,-P.blink/.2)):0;P.lid+=(Math.max(b,o.closed?1:0)-P.lid)*e(o.closed?9:40);
  const now=performance.now()/1000,tk=o.talk?.35+.35*Math.sin(now*17)+.3*Math.sin(now*11.3):0;P.talk+=(Math.max(0,tk)-P.talk)*e(20);
  let span=o.big?512:250,mid=o.big?[245,256]:[226,205];if(o.big){const asp=w/h;if(asp<1){span=470/asp;if(span<512)span=512;mid=[235,span/2-20]}}
  if(c2){const q=h/span,i=o.glow>.5?3:o.mood;c2.clearRect(0,0,w,h);c2.drawImage(ims[o.hood?0:1],(i%2)*512,(i>>1)*512,512,512,w/2-mid[0]*q,h/2-mid[1]*q,512*q,512*q);return}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);const m=calmMotion?0:1;gl.uniform2f(u.res,w,h);gl.uniform2f(u.mid,mid[0],mid[1]);gl.uniform1f(u.span,span);gl.uniform2f(u.look,P.look[0]*m,P.look[1]*m);
  gl.uniform1f(u.t,m*now);gl.uniform1f(u.lid,P.lid*.97);gl.uniform1f(u.red,P.red);gl.uniform1f(u.glow,P.glow);gl.uniform1f(u.hood,P.hood);gl.uniform1f(u.talk,P.talk*m);gl.uniform1f(u.tilt,P.tilt*m);gl.uniform1f(u.brow,P.brow*m);gl.uniform1f(u.fade,o.big?1:0);gl.uniform3f(u.mix3,P.m[0]/s,P.m[1]/s,P.m[2]/s);gl.drawArrays(gl.TRIANGLES,0,3)};
 return P}

/* ================= sound, all made in code ================= */
const SND=(()=>{let ac,out,lp,rain,rf,drone,dg,mute=false;
 function noiseBuf(s,f){const n=ac.sampleRate*s|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let a=0,c=0;for(let i=0;i<n;i++){const w=R()*2-1;a=.98*a+w*.2;c=.6*c+w*.5;d[i]=f?(R()*2-1)*Math.exp(-i/(n*.3)):(a+c)*.12}return b}
 function start(){if(ac){if(ac.state==='suspended'&&!mute)ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();out=ac.createGain();out.gain.value=.8;out.connect(ac.destination);lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=9000;lp.connect(out);
  const r=ac.createBufferSource();r.buffer=noiseBuf(3);r.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=1200;f.Q.value=.4;rf=f;rain=ac.createGain();rain.gain.value=.3;r.connect(f);f.connect(rain);rain.connect(lp);r.start();
  drone=ac.createOscillator();drone.type='sawtooth';drone.frequency.value=55;const df=ac.createBiquadFilter();df.type='lowpass';df.frequency.value=130;dg=ac.createGain();dg.gain.value=.04;drone.connect(df);df.connect(dg);dg.connect(out);drone.start();if(mute)ac.suspend()}
 const pan=p=>{if(!p||!ac.createStereoPanner)return out;const n=ac.createStereoPanner();n.pan.value=clamp(p,-1,1);n.connect(out);return n};
 function tone(a,b,d,ty='sine',v=.15,del=0,p=0){if(!ac||mute)return;const t=ac.currentTime+del,o=ac.createOscillator(),g=ac.createGain();o.type=ty;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,b),t+d);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(pan(p));o.start(t);o.stop(t+d+.03)}
 function noise(d,fr,ty='lowpass',v=.2,p=0){if(!ac||mute)return;const s=ac.createBufferSource();s.buffer=noiseBuf(d,1);const f=ac.createBiquadFilter();f.type=ty;f.frequency.value=fr;const g=ac.createGain();g.gain.value=v;s.connect(f);f.connect(g);g.connect(pan(p));s.start()}
 return{start,get mute(){return mute},toggle(){mute=!mute;if(ac)mute?ac.suspend():ac.resume();return mute},
  weather(w){if(!ac)return;const v={rain:.3,fog:.07,clear:.025,lull:.03,snow:.09}[w],f={rain:1200,fog:420,clear:300,lull:420,snow:520}[w];rain.gain.setTargetAtTime(v,ac.currentTime,.6);rf.frequency.setTargetAtTime(f,ac.currentTime,.6)},
  hush(on){if(ac)lp.frequency.setTargetAtTime(on?320:9000,ac.currentTime,.15)},
  tense(l){if(ac){drone.frequency.setTargetAtTime(55+l*16,ac.currentTime,.4);dg.gain.setTargetAtTime(.035+l*.05,ac.currentTime,.4)}},
  step(v=.05,p=0){noise(.07,420,'lowpass',v,p)},blade(){noise(.13,2600,'highpass',.2);tone(260,90,.12,'triangle',.14)},bow(){tone(520,130,.1,'sawtooth',.16);noise(.08,1800,'bandpass',.2)},
  dash(){noise(.26,1300,'bandpass',.22);tone(140,420,.18,'sine',.12)},hit(){noise(.2,600,'lowpass',.4);tone(140,50,.2,'sawtooth',.2)},cast(){tone(170,620,.25,'triangle',.14);noise(.2,900,'bandpass',.12)},
  heal(){tone(420,660,.5,'sine',.12);tone(540,900,.5,'triangle',.08,.08)},clue(ok){tone(ok?523:392,ok?659:330,.2,'triangle',.13);tone(ok?784:262,ok?784:262,.3,'sine',.1,.12)},
  coin(){tone(1320,1320,.08,'sine',.1);tone(1760,1760,.16,'sine',.1,.06)},alert(){tone(620,580,.15,'sawtooth',.12);tone(830,770,.22,'sawtooth',.12,.13)},bell(){for(let i=0;i<4;i++){tone(392,388,1.3,'sine',.2,i*.55);tone(988,980,.7,'triangle',.07,i*.55)}},
  thunder(){noise(1.6,220,'lowpass',.5);tone(70,28,1.2,'sawtooth',.14)},snuff(){noise(.2,900,'bandpass',.2)},beat(){tone(62,40,.13,'sine',.3);tone(58,38,.12,'sine',.22,.17)}}})();

/* ================= ground rules: walls, sight, light, paths ================= */
const inWater=(x,y,p)=>{if(!WATER||x<WATER[0]-p||y<WATER[1]-p)return false;for(const q of PIERS)if(x>q[0]-.6&&x<q[2]-p&&y>q[1]+p&&y<q[3]-p)return false;return true};
// dryOnly: walls only, for things that fly or look over water
const solid=(x,y,p,dryOnly)=>{if(x<.6||y<.6||x>N-.6||y>N-.6)return true;for(const b of B)if(x>b.x-p&&x<b.x+b.w+p&&y>b.y-p&&y<b.y+b.d+p)return true;if(!dryOnly&&inWater(x,y,p))return true;return Math.hypot(x-WELL.x,y-WELL.y)<WELL.r+p};
function hitsBox(x1,y1,x2,y2,b){let a=0,z=1;const dx=x2-x1,dy=y2-y1;for(const [p,q] of[[-dx,x1-b.x],[dx,b.x+b.w-x1],[-dy,y1-b.y],[dy,b.y+b.d-y1]]){if(Math.abs(p)<1e-6){if(q<0)return false}else{const r=q/p;if(p<0){if(r>z)return false;if(r>a)a=r}else{if(r<a)return false;if(r<z)z=r}}}return a<=z}
const sees=(a,b)=>{for(const k of B)if(hitsBox(a.x,a.y,b.x,b.y,k))return false;return true};
const GS=N*2,free=new Uint8Array(GS*GS);
const openWay=(a,b)=>{const d=dist(a,b),n=Math.ceil(d/.2);for(let i=1;i<n;i++)if(solid(lerp(a.x,b.x,i/n),lerp(a.y,b.y,i/n),.22))return false;return true};
function cellOf(p){let i=clamp(p.x*2|0,0,GS-1),j=clamp(p.y*2|0,0,GS-1);if(free[j*GS+i])return j*GS+i;let best=-1,bd=99;for(let y=-4;y<5;y++)for(let x=-4;x<5;x++){const a=i+x,b=j+y;if(a<0||b<0||a>=GS||b>=GS||!free[b*GS+a])continue;const d=Math.hypot(a/2+.25-p.x,b/2+.25-p.y);if(d<bd){bd=d;best=b*GS+a}}return best}
function findPath(a,b){if(openWay(a,b))return[{x:b.x,y:b.y}];const s=cellOf(a),g=cellOf(b);if(s<0||g<0)return[];const D=new Float32Array(GS*GS).fill(1e9),from=new Int32Array(GS*GS).fill(-1),gx=g%GS,gy=g/GS|0;const bk=[];D[s]=0;const push=(c,f)=>{const k=f*2|0;(bk[k]=bk[k]||[]).push(c)};push(s,0);const done=new Uint8Array(GS*GS);
 for(let k=0;k<bk.length;k++){const q=bk[k];if(!q)continue;while(q.length){const c=q.pop();if(done[c])continue;done[c]=1;if(c===g){k=1e9;break}const cx=c%GS,cy=c/GS|0;for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){if(!dx&&!dy)continue;const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=GS||y>=GS)continue;const n=y*GS+x;if(!free[n]||done[n])continue;if(dx&&dy&&(!free[cy*GS+x]||!free[y*GS+cx]))continue;const nd=D[c]+(dx&&dy?1.414:1);if(nd<D[n]){D[n]=nd;from[n]=c;push(n,Math.max(k/2,nd+Math.hypot(x-gx,y-gy)))}}}}
 if(from[g]<0)return[];const pts=[{x:b.x,y:b.y}];if(solid(b.x,b.y,.22))pts[0]={x:gx/2+.25,y:gy/2+.25};for(let c=g;c!==s&&c>=0;c=from[c])pts.push({x:c%GS/2+.25,y:(c/GS|0)/2+.25});pts.reverse();
 const out=[];let cur=a,i=0;while(i<pts.length){let j=Math.min(pts.length-1,i+14);while(j>i&&!openWay(cur,pts[j]))j--;out.push(pts[j]);cur=pts[j];i=j+1}return out}
const eaves=p=>{for(const b of B)if(p.x>b.x-.95&&p.x<b.x+b.w+.95&&p.y>b.y-.95&&p.y<b.y+b.d+.95)return true;return false};
function lightAt(p){if(G.flash>.2)return 1;let l=G.w==='clear'?.26:G.w==='lull'?.12:.08;for(const a of G.lamps)if(a.on){const d=dist(a,p);if(d<4.4&&sees(a,p))l=Math.max(l,1-d/4.4*.85)}for(const b of B)if(b.lit){const d=Math.hypot(p.x-b.dx,p.y-b.dy);if(d<2)l=Math.max(l,.5-d*.2)}for(const s of G.shots)if(s.hex&&dist(s,p)<2.5)l=Math.max(l,.6);return l}

/* ================= arriving in a town ================= */
let sr=5;const srnd=()=>(sr=(sr*16807)%2147483647)/2147483647;
function setTown(n){if(n===CUR)return;CUR=n;const T=TOWN=TOWNS[n],g=1.08;sr=91+n*977;
 for(const b of B)b.im=null;
 B=T.b.map(([id,name,x,y,w,d,h,door])=>{x=(x+w/2)*K-w*g/2;y=(y+d/2)*K-d*g/2;w*=g;d*=g;return{id,name,x,y,w,d,h,door,lit:!T.dark.includes(id),dx:door==='s'?x+w/2:x+w+.6,dy:door==='s'?y+d+.6:y+d/2}});
 WELL={x:T.well[0]*K,y:T.well[1]*K,r:1.1};BELL={x:T.bell[0]*K,y:T.bell[1]*K};WATER=T.water?T.water.map(v=>v*K):null;PIERS=(T.piers||[]).map(p=>p.map(v=>v*K));
 for(let j=0;j<GS;j++)for(let i=0;i<GS;i++)free[j*GS+i]=solid(i/2+.25,j/2+.25,.24)?0:1;
 // keep only ground you can walk to from the gate, then pull every point of interest onto it
 EXITS=T.exits.map(e=>({n:e.n,k:e.k,x:e.k==='east'?N-1.1:e.x*K,y:e.k==='north'?1.1:e.k==='south'?N-1.1:e.y*K}));
 {const s=cellOf(EXITS[0]),seen=new Uint8Array(GS*GS),q=[s];seen[s]=1;while(q.length){const a=q.pop(),x=a%GS,y=a/GS|0;for(const [i,k] of[[1,0],[-1,0],[0,1],[0,-1]]){const u=x+i,v=y+k,m=v*GS+u;if(u<0||v<0||u>=GS||v>=GS||seen[m]||!free[m])continue;seen[m]=1;q.push(m)}}for(let i=0;i<free.length;i++)free[i]&=seen[i]}
 const at=(x,y)=>{const p={x:x*K,y:y*K};if(!solid(p.x,p.y,.3)&&free[(p.y*2|0)*GS+(p.x*2|0)])return p;const k=cellOf(p);return k<0?p:{x:k%GS/2+.25,y:(k/GS|0)/2+.25}};
 HIDES=T.hides.map(([x,y,k,name])=>({...at(x,y),k,n:name}));POSTS=T.posts.map(([x,y,u,v,name])=>({...at(x,y),to:at(u,v),n:name}));LAMPS=T.lamps.map(([x,y])=>{const p=at(x,y);return[p.x,p.y]});
 const seg=(x,y,[a,b,u,v])=>{const dx=u-a,dy=v-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(x-a-dx*t,y-b-dy*t)};
 street=T.style.paved?()=>true:(x,y)=>{x/=K;y/=K;const e=Math.sin(x*1.7+y)*.2+Math.sin(y*2.1)*.16;return T.roads.some(q=>seg(x,y,q)<q[4]+e)||Math.hypot(x-T.plaza[0],(y-T.plaza[1])*1.05)<T.plaza[2]+e};
 PUD=(T.pud||Array.from({length:400},()=>[srnd()*34+1,srnd()*34+1]).filter(([x,y])=>street(x*K,y*K)&&!solid(x*K,y*K,.9)).slice(0,10)).map(([x,y])=>({x:x*K,y:y*K,r:.75+srnd()*.8}));
 DRESS=[...B.filter((b,i)=>b.door==='s'&&i%2===0).map((b,i)=>({n:'barrels',x:b.x+b.w*1.04+.12,y:b.y+b.d*.9+.12,k:.165,f:i%2})),...(T.reeds||[]).map(([x,y,k,f])=>({n:'reeds',x:x*K,y:y*K,k,f}))];
 // where people live and walk. Blackfen's routes are hand-made; the others are picked from quiet and busy spots near each home
 if(T.sus[0].rt){const big=p=>({...p,body:p.id==='hal'||p.id==='jory'||p.id==='pike'?'watch':p.id,rt:p.rt.map(q=>[q[0]*K,q[1]*K])});SUS=T.sus.map(big);FOLK=T.folk.map(big);WATCH=T.watch.map(big)}
 else{const quiet=[],busy=[];for(let y=1;y<N;y+=.75)for(let x=1;x<N;x+=.75){if(solid(x,y,.45)||!free[(y*2|0)*GS+(x*2|0)]||Math.hypot(x-EXITS[0].x,y-EXITS[0].y)<6)continue;const p={x,y},l=Math.min(...LAMPS.map(q=>Math.hypot(q[0]-x,q[1]-y)));if(l>4.6)quiet.push(p);else if(street(x,y))busy.push(p)}
  const near=(L,q,a,b)=>{const m=L.filter(p=>{const d=dist(p,q);return d>a&&d<b});return m.length?m[srnd()*m.length|0]:L[srnd()*L.length|0]},xy=p=>[p.x,p.y];
  const slots=T.homes.map(id=>{const b=bld(id),q={x:b.dx,y:b.dy};return[xy(at(q.x/K,(q.y+(b.door==='s'?.25:0))/K)),xy(near(quiet,q,4,10)),xy(near(busy,q,5,13)),xy(near(quiet,q,7,15))]});
  SUS=T.sus.map(([id,n,job,body],i)=>({id,n,job,body,home:T.homes[i%8],tint:i<8?T.tint:T.tint2,coat:LOOK[body][0],hair:LOOK[body][1],rt:slots[i%8].map(q=>[...q])}));
  const tv=bld('tavern'),C={x:WELL.x,y:WELL.y};FOLK=T.folk.map(([id,n,job,body],i)=>({id,n,job,body,tint:T.tint,coat:'#7a5560',hair:'#7a4030',rt:i===1?[xy(at(T.well[0]-2.4,T.well[1])),xy(at(T.well[0]+2.2,T.well[1]-1.6)),xy(near(busy,C,3,7))]:[xy(i?near(busy,C,6,14):at(tv.dx/K,tv.dy/K+.3)),xy(near(busy,C,4,12)),xy(near(busy,C,6,16)),xy(near(busy,C,3,9))]}));
  const ring=LAMPS.map(l=>({x:l[0],y:l[1]})).sort((a,b)=>Math.atan2(a.y-C.y,a.x-C.x)-Math.atan2(b.y-C.y,b.x-C.x)),k=T.watch.length;
  WATCH=T.watch.map(([id,n,job,body],i)=>{const s=Math.round(i*ring.length/k),rt=[0,1,2,3].map(j=>xy(near([...busy],ring[(s+j)%ring.length],.6,2.2)));rt.push(xy(near(busy,C,2,5)));return{id,n,job:job||'watchman',body:body||'watch',guard:1,tint:T.tint,coat:'#36475f',hair:'#444',rt}})}
 buildWorld()}

/* ================= the night ================= */
let META={night:0,gold:12,whispers:0,fear:0,dead:[],up:{},kills:0,inno:0,known:{},ally:'tamsin',town:0,fakes:1,doubt:0,spared:0,boon:{},kit:{}},G=null,LIRA=null;
const V=()=>G.people,alive=v=>v.st!=='dead'&&v.st!=='gone',P1=()=>G.p;
/* how many watchmen the next writ has waiting */
const onWatch=()=>TOWNS[META.town].hunts[META.night].guards+(META.fear>0?1:0);
function newNight(){
 const C=TOWN.hunts[META.night],used={},pool=shuf(SUS.filter(s=>!META.dead.includes(s.id))),sus=pool.filter(s=>!used[s.home]&&(used[s.home]=1)).slice(0,C.sus),nm=C.mages||1;
 const sign={};for(const c of CAT)sign[c]=pick(SIGN[c].filter(s=>(!s.wx||s.wx===C.w)&&s.no!==C.w));
 const mk=(t,o)=>({...t,x:t.rt[0][0],y:t.rt[0][1],a:R()*TAU,ri:0,wait:1+R()*4,st:'calm',m:0,walk:0,sp:'',spT:0,hp:60,cd:1.5,clue:{},pr:{voice:0,habit:0},known:{},...o});
 const shrug=f=>/^Old /.test(f.n);
 const people=[...shuf(sus.map((s,i)=>{const mage=i<nm,truth={voice:1,habit:1,keep:1};if(!mage){const off=shuf(CAT).slice(0,R()<.55?1:2);for(const c of off)truth[c]=0}return mk(s,{sus:1,mage,real:C.real[i],truth,home:bld(s.home),hp:mage?C.hp:60,max:mage?C.hp:60,run:mage&&C.run?C.run:0,type:mage?(C.ty||[])[i]||'fire':''})})),
  ...WATCH.slice(0,onWatch()-(META.kit.keg&&onWatch()>2?1:0)).map(g=>mk(g,{hp:80,max:80})),...[...FOLK].sort((a,b)=>(b.id===META.ally)-(a.id===META.ally)||shrug(b)-shrug(a)).filter(f=>!META.dead.includes(f.id)).slice(0,C.folk).map(f=>mk(f,{hp:60,max:60,mind:f.id===META.ally?'ally':shrug(f)?'shrug':null}))];
 for(const v of people){const k=R()*v.rt.length|0;v.ri=k;v.x=v.rt[k][0];v.y=v.rt[k][1]}
 // nobody starts beside the gate
 for(const v of people)if(Math.hypot(v.x-EXITS[0].x,v.y-1.6)<7){v.ri=(v.ri+2)%v.rt.length;v.x=v.rt[v.ri][0];v.y=v.rt[v.ri][1]}
 for(const b of B)b.lit=!TOWN.dark.includes(b.id);
 G={t:0,C,sign,people,sus:people.filter(v=>v.sus),mages:people.filter(v=>v.mage),got:[],fakes:[],ghosts:[],veil:0,prints:[],get mage(){return focus(this)},lamps:LAMPS.map(([x,y])=>({x,y,on:true,re:0})),posts:POSTS.map(p=>({...p,used:0})),
  p:{x:EXITS[0].x,y:1.8,a:Math.PI/2,hp:100,gr:100,vx:0,vy:0,walk:0,cd:0,dash:0,dx:0,dy:0,inv:0,hurt:0,shove:0,bolts:META.up.bow?4:3,max:META.up.bow?4:3},hood:true,glow:0,listen:false,shots:[],drops:[],fx:[],txt:[],rip:[],cam:{x:0,y:0,z:1},flash:0,storm:22+R()*12,rumble:0,alarm:0,med:false,drag:null,hold:0,act:null,mood:0,bark:0,tipT:0,tut:META.night===0&&!META.town?0:99,tutT:0,moved:0,inno:0,bribes:0,rang:0,found:0,pocket:0,pause:false,over:false,shake:0,coolB:0,track:null,hid:false,usedSalve:false,ended:false,noiseT:0,sheltT:0,w:C.w,wT:C.w==='clear'?70+R()*25:34+R()*12,wn:null,mix:{[C.w]:1},had:{[C.w]:1},ears:0};
 G.cam.x=iso(EXITS[0].x,1.8).x;G.cam.y=iso(EXITS[0].x,1.8).y;bark(pick(WX[C.w].b),3.5);SND.weather(C.w);
 if(META.kit.keg&&onWatch()>2){G.keg=WATCH[onWatch()-1].n;META.kit.keg=0}
 if(META.kit.word){META.kit.word=0;const v=shuf(G.sus).find(v=>!v.mage);if(v){const c=pick(CAT.filter(c=>!v.truth[c]));v.known[c]=false;v.clue[c]=G.sign[c].n;G.word=v.n}}}
// the mage that matters most right now, when there are two
function focus(g){const M=g.mages,f=k=>M.find(k);return f(m=>m.st==='down')||f(m=>m.st==='fight')||f(m=>m.st==='yield')||f(m=>m.st==='dead'&&!m.looted)||f(m=>m.going&&!m.spared)||f(m=>loose(m)&&m.shown)||f(loose)||M[0]}
// alive, and not already let go
const loose=m=>alive(m)&&!m.spared,paid=()=>G.got.length+G.fakes.length;
// every mage is either in Lira's pocket or gone
const tally=()=>{G.med=G.mages.every(m=>m.looted||m.spared||m.st==='gone')};
function tip(t,s=4,clue){const e=$('tip');e.textContent=t;e.hidden=false;e.className=clue?'clue':'';G.tipT=s;G.tipClue=!!clue}
function bark(t,s=2.6){if(!G)return;const e=$('bark');e.textContent=t;e.className='on';G.bark=s}
const line=(k,s)=>{if(G.coolB>0&&!['found','med','inno','wit','down'].includes(k))return;G.coolB=4;bark(pick(LINE[k]),s)};
const speak=(v,t,s=2.8)=>{v.sp=t;v.spT=s},float=(p,t,c='#e6e4dc')=>G.txt.push({x:p.x,y:p.y,t,c,l:1.5});
function puff(p,c,n,z=20,s=1.6){for(let i=0;i<n;i++){const a=R()*TAU,k=R()*s;G.fx.push({x:p.x,y:p.y,z:z+R()*12,vx:Math.cos(a)*k,vy:Math.sin(a)*k,vz:10+R()*24,l:.4+R()*.4,c,r:1.4+R()*2})}}
const panOf=p=>clamp((iso(p.x,p.y).x-G.cam.x)/420,-1,1);

/* ---------- how far away Lira can be noticed, as she is right now; the cones are drawn from this same number ---------- */
function seenRange(){const p=G.p;let r=2.1+4.4*lightAt(p);if(p.slow)r*=.62;if(META.up.cloak)r*=.85;if(G.w==='fog')r*=.8;if(!G.hood&&G.glow>.3)r=Math.max(r,2.4+2.2*G.glow);return r}
const HALF=.74;
/* Hood down and eyes dark: just a woman out late. Nobody minds her unless they've a reason to. */
const plain=()=>!G.hood&&G.glow<.3,easy=v=>plain()&&!(G.alarm>0)&&!G.drag&&!v.wary&&!v.saw&&!v.bad;
/* The sky turns through the night. Mostly wet, with dry spells, and always a few seconds' warning. */
const isWet=w=>w==='rain'||w==='fog'||w==='snow';
function skyTurn(dt){const main=G.C.w;G.wT-=dt;
 if(!G.wn&&G.wT<8){G.wn=isWet(G.w)?(main==='clear'?'clear':'lull'):main==='clear'?'rain':main==='snow'||R()<.7?main:main==='rain'?'fog':'rain';const wet=isWet(G.wn);if(G.wn==='rain')SND.thunder();if(!(G.bark>0&&G.peak>.3)){G.coolB=2;bark(pick(SKY[wet?G.wn:'dry']),3)}if(wet&&!G.hood&&G.tut>=LESSON.length)tip('Your eyes will glow again soon. Hood up, or get under the eaves.',4)}
 if(G.wT<=0){G.w=G.wn;G.wn=null;G.had[G.w]=1;G.wxTip=0;G.wT=isWet(G.w)?(main==='clear'?20+R()*8:50+R()*22):(main==='clear'?70+R()*25:30+R()*12);SND.weather(G.w);if(!isWet(G.w)&&!META.dryTold){META.dryTold=1;tip('It’s dry, so your eyes are dark. Lower your hood and people will talk to you.',6)}}
 for(const k in WX)G.mix[k]=clamp((G.mix[k]||0)+(k===G.w?dt:-dt)/2.5,0,1)}
const signOK=c=>!G.sign[c].wx||G.sign[c].wx===G.w;
const canSee=(v,q,r)=>{const d=dist(v,q);if(d>r)return false;if(d>.95&&Math.abs(angd(Math.atan2(q.y-v.y,q.x-v.x),v.a))>HALF)return false;return sees(v,q)};
const awake=v=>alive(v)&&v.st!=='down'&&!v.quiet&&!(v.stun>0);

/* ---------- clues ---------- */
function reveal(v,c,by){if(v.known[c]!==undefined)return;const ok=!!v.truth[c],s=G.sign[c];v.known[c]=ok;v.clue[c]=ok?s.y:s.n;SND.clue(ok);$('jn').classList.add('new');tip(`${by?by+' on ':''}${v.n}: ${ok?s.y:s.n}`,by?6.5:5.5,1);float(v,ok?'✓ '+s.t:'Not the mage',ok?'#ffb59a':'#9fdcc0');G.coolB=0;
 const c2=caught();if(c2&&!G.found){G.found=1;line('found',3.4)}else line(ok?'yes':'no')}
const cleared=v=>CAT.some(c=>v.known[c]===false)||(v.st==='dead'&&!v.mage),sure=v=>CAT.every(c=>v.known[c]);
function caught(){const o=G.mages.find(m=>m.shown&&loose(m))||G.sus.find(v=>loose(v)&&sure(v));if(o)return o;const s=G.sus.filter(v=>loose(v)&&!cleared(v)),n=G.mages.filter(loose).length;return n&&s.length===n?s[0]:null}

/* ---------- moving people about ---------- */
function go(v,q,sp,dt){const d=dist(v,q);if(d<.28)return true;v.pt=(v.pt||0)-dt;if(!v.path||!v.goal||dist(v.goal,q)>.6||v.pt<=0||!v.path.length){v.goal={x:q.x,y:q.y};v.pt=1.5+R();v.path=findPath(v,q);if(!v.path.length)return true}
 const n=v.path[0],k=dist(v,n);if(k<.12){v.path.shift();return false}const m=Math.min(sp*dt,k),a=Math.atan2(n.y-v.y,n.x-v.x);v.x+=Math.cos(a)*m;v.y+=Math.sin(a)*m;turn(v,a,dt,6);v.mv=1;v.walk+=dt*sp*2.6;return false}
const turn=(v,a,dt,k)=>{v.a+=clamp(angd(a,v.a),-k*dt,k*dt)};
const calm=v=>{v.st='calm';v.m=0;v.path=null;v.wait=0};
function curious(v,q,t=6){if(!awake(v)||v.st==='flee'||v.st==='hunt'||v.st==='fight')return;v.st='curious';v.q={x:q.x,y:q.y};v.cT=t;v.path=null}
function hunt(v,first){if(v.st!=='hunt'&&first)speak(v,pick(['You there! Hood down!','Hood down! Now!','Let’s see your face!']));if(first&&!v.bad&&!isWet(G.w)&&G.hood&&!G.hdTip){G.hdTip=1;tip('It’s dry. Lower your hood and he’ll see nothing worth chasing.',4)}v.st='hunt';v.lost=0;v.q={x:G.p.x,y:G.p.y};v.path=null}
/* the few who won't run for the bell */
const friend=v=>v.mind&&META.known[v.id];
function meet(v){const first=!META.known[v.id];META.known[v.id]=1;v.m=0;v.nod=6;if(first){speak(v,pick(MIND[v.mind].see),4.5);float(v,v.mind==='ally'?'A friend':'Doesn’t care','#a4ccff');G.coolB=0;bark(v.mind==='ally'?pick(LINE.friend):'He couldn’t care less. I could kiss him.',3.2);SND.clue(1);tip(v.mind==='ally'?`${v.n} won’t report you. Go and talk to her.`:`${v.n} doesn’t care what you are. He’ll talk, for coin.`,5)}}
function witness(v,saw){if(!awake(v)||v.mage||v.st==='flee')return;if(saw==='elf'&&META.boon.veil&&!G.veil){G.veil=1;v.m=0;v.nod=10;speak(v,'Her eyes... no. Must’ve been the lantern.',3.4);float(v,'They doubt it','#a4ccff');return}if(v.mind){if(saw==='elf')return meet(v);if(v.mind==='shrug'||!G.inno){if(!(v.nod>0))speak(v,pick(MIND[v.mind].blood),3);v.nod=20;return}}if(v.guard&&saw==='blood'){v.bad=1;hunt(v,1);SND.alert();return}v.saw=saw==='elf'||v.saw==='elf'?'elf':'blood';v.st='flee';v.m=1;v.path=null;SND.alert();speak(v,saw==='elf'?pick(['Her eyes! Gods, her eyes!','That’s no human!','Elf! There’s an elf!']):pick(['Murder! Murder!','She killed them!','Watch! WATCH!']),3);
 float(v,saw==='elf'?'Saw your eyes':'Saw the killing','#ffb59a');if(saw==='elf')line('wit');tip(`${v.n} is running for the bell. Catch them!`,4)}
function bodyFuss(v,b){b.seen=1;speak(v,'Gods above, a body!');witness(v,'blood')}
function noise(p,r){for(const v of V())if(awake(v)&&v.st==='calm'&&dist(v,p)<r){v.look=Math.atan2(p.y-v.y,p.x-v.x);v.lookT=1.6;v.m=Math.min(.9,v.m+.06)}}

/* ---------- hurting people ---------- */
function harm(v,n,how){if(!alive(v)||v.st==='down')return;const calmHit=['calm','curious','yield'].includes(v.st);v.hitT=G.t;v.hp-=calmHit?999:n;puff(v,'#8e1f1a',12);SND.hit();v.ch=0;if(v.hp>0){v.st=v.mage?'fight':v.st;float(v,'-'+n,'#ffb59a');v.flash=.15;if(v.mage){v.back=.4;v.ba=Math.atan2(v.y-G.p.y,v.x-G.p.x)+(R()-.5)*1.2;v.cd=Math.min(v.cd,.75);puff(v,'#4fcf7d',10);SND.cast()}return}
 if(v.mage){v.shown=1;v.st='down';G.ghosts=[];v.dT=v.dT0=(how==='bow'?6.5:5)+(META.up.saw?3:0)-(v.type==='healer'?1.2:0);v.hp=0;line('down',3);tip('A mage! Finish them before the wound closes.',4);SND.heal()}
 else{v.st='dead';v.hp=0;META.dead.push(v.id);G.inno++;META.inno++;line('inno',3.5);float(v,'Innocent','#ffb59a')}
 for(const w of V())if(w!==v&&awake(w)&&canSee(w,G.p,seenRange()))witness(w,'blood')}
/* a mage who's been found out. Most fight. One kind never does. */
function rouse(v){v.shown=1;v.path=null;v.going=null;v.cd=.8;if(v.type==='peace'){v.st='yield';v.m=0;v.yT=0;speak(v,pick(CRAFT.peace.up),3.6);tip(`${v.n} won’t fight you.`,4)}else{v.st='fight';speak(v,pick(CRAFT[v.type].up),3);SND.cast();if(v.type==='illusion')split(v)}}
/* illusions: two more of them, and the real one is standing in a random place */
function split(v){v.splT=G.t+9;const spots=[{x:v.x,y:v.y}];for(let i=0;i<30&&spots.length<3;i++){const a=R()*TAU,d=2.2+R()*1.6,q={x:v.x+Math.cos(a)*d,y:v.y+Math.sin(a)*d};if(!solid(q.x,q.y,.35)&&sees(v,q)&&spots.every(s=>dist(s,q)>1.6))spots.push(q)}const o=shuf(spots);for(const q of o)puff(q,'#b9a4ff',10);v.x=o[0].x;v.y=o[0].y;v.path=null;G.ghosts=o.slice(1).map(q=>({body:v.body||v.id,tint:v.tint,n:v.n,own:v,x:q.x,y:q.y,a:v.a,walk:R()*6,cd:.6+R()*1.4,sd:R()<.5?1:-1,hpf:1}));SND.cast()}
const pop=g=>{const i=G.ghosts.indexOf(g);if(i>=0)G.ghosts.splice(i,1);puff(g,'#b9a4ff',16);float(g,'Not real','#c9b8ff');SND.snuff()};
/* letting one go */
function letGo(v,dud){v.spared=1;v.quiet=1;v.shown=1;v.st='calm';v.hp=v.max;v.m=0;v.ch=0;v.path=null;v.known={voice:true,habit:true,keep:true};G.ghosts=[];v.going=[...EXITS].sort((a,b)=>dist(a,v)-dist(b,v))[0];META.spared++;META.dead.push(v.id);if(dud){META.fakes--;G.fakes.push(v)}
 const b=CRAFT[v.type].boon;if(b==='coin')META.gold+=10;else if(!META.boon[b]){META.boon[b]=1}SND.heal();tally();G.coolB=0;bark(pick(['Go. Before I think about it.','I never saw you.','Run like somebody’s chasing you.']),3.4)}
function finish(v){v.st='dead';META.dead.push(v.id);META.kills++;puff(v,'#6fe08a',22);puff(v,'#8e1f1a',14);SND.blade();SND.hit();G.coolB=0;line('kill');G.shake=.3;for(const m of G.mages)if(m!==v&&loose(m)&&!m.run&&!m.going){m.run=G.t+75;m.spook=1;tip('Somewhere in town, the other one felt that. They’ll run for it soon.',5)}for(const w of V())if(awake(w)&&canSee(w,G.p,seenRange()))witness(w,'blood')}
function wound(n,why){const p=G.p;if(p.inv>0||G.over)return;if(META.up.mail)n=Math.round(n*.75);if(why==='mage'&&META.boon.ward)n=Math.round(n*.67);p.hp-=n;p.hurt=.45;p.inv=.5;G.shake=.3;SND.hit();float(p,'-'+n,'#ff9a80');line('hurt');G.listen=false;if(p.hp<30&&META.up.salve&&!G.usedSalve){G.usedSalve=true;META.up.salve=0;p.hp+=45;tip('You smear on the salve. It stings like regret.',3)}if(p.hp<=0){p.hp=0;endNight(why)}}

/* ---------- Lira's moves ---------- */
function toggleHood(){if(!G||G.pause||G.over)return;G.hood=!G.hood;G.togg=1;line(G.hood?'hoodUp':'hoodDn')}
function dash(){const p=G.p;if(G.pause||G.over||p.dash>0||G.drag)return;if(p.gr<32){float(p,'Out of breath','#a4ccff');return}p.gr-=32;const m=Math.hypot(p.vx,p.vy);const a=m>.1?Math.atan2(p.vy,p.vx):p.a;p.dx=Math.cos(a);p.dy=Math.sin(a);p.dash=.17;p.inv=Math.max(p.inv,.3);p.a=a;SND.dash();
 for(const v of V())if(awake(v)&&!v.mage&&v.st!=='flee'&&canSee(v,p,Math.max(3.4,seenRange())))witness(v,'elf')}
/* the second button, held: spare a mage, or talk to anyone who has no reason to be afraid of her */
function findAlt(){if(G.drag)return null;const p=G.p,ok=v=>loose(v)&&v.mage&&dist(v,p)<2&&sees(p,v),c=caught();if(!G.med){const v=G.mages.find(m=>ok(m)&&(m.st==='down'||m.st==='yield'));if(v)return{l:'Spare',s:v.n,v,f(){mercy(v)}}}
 if(plain()&&!(G.alarm>0)&&!V().some(v=>['hunt','flee','fight','down','yield'].includes(v.st))){const t=V().filter(v=>['calm','curious'].includes(v.st)&&!v.quiet&&!v.wary&&!v.talked&&!friend(v)&&!(v.sus&&cleared(v))&&dist(v,p)<2.1&&sees(p,v)).sort((a,b)=>dist(a,p)-dist(b,p))[0];if(t)return{l:'Talk',s:t.n,v:t,f(){chat(t)}}}
 if(!G.med&&c&&ok(c)&&['calm','curious'].includes(c.st))return{l:'Spare',s:c.n,v:c,f(){mercy(c)}};return null}
function bowTarget(){const p=G.p;let best=null,bs=99;const con=(o,pri,l)=>{const d=dist(p,o);if(d>9||d<.3||!sees(p,o))return;const a=M.desk?Math.hypot(o.x-M.wx,o.y-M.wy)*1.6:Math.abs(angd(Math.atan2(o.y-p.y,o.x-p.x),p.a))*3;if(M.desk?a>2.4:(a>2.6&&pri>0))return;const s=a+d*.25+pri;if(s<bs){bs=s;best={o,l}}};
 for(const v of V()){if(!alive(v)||v.st==='down'||v.quiet)continue;if(v.st==='fight'||v.st==='yield')con(v,0,v.n);else if(v.st==='flee')con(v,.6,v.n);else if(v.sus&&!cleared(v))con(v,2,v.n)}for(const g of G.ghosts)con(g,0,g.n);for(const l of G.lamps)if(l.on)con(l,2.2,'Lantern');return best}
function bow(){const p=G.p;if(G.pause||G.over||p.cd>0||G.drag)return;if(p.bolts<1){tip('No bolts left. Walk over spent ones to pick them up.',3);return}const t=G.aim;if(!t&&!M.desk){tip('Nothing in your sights.',1.6);return}
 p.bolts--;p.cd=.6;const a=t?Math.atan2(t.o.y-p.y,t.o.x-p.x):Math.atan2(M.wy-p.y,M.wx-p.x);p.a=a;p.shot=.4;SND.bow();G.shots.push({x:p.x,y:p.y,vx:Math.cos(a)*19,vy:Math.sin(a)*19,l:.7,t:t&&t.o});noise(p,2.5)}
function slash(v){const p=G.p;if(p.cd>0)return;p.cd=.42;p.sw=.2;SND.blade();if(v){p.a=Math.atan2(v.y-p.y,v.x-p.x);harm(v,META.up.dagger?46:34,'blade')}}

/* ---------- what the big button does right now ---------- */
function findAct(){const p=G.p,near=(o,r)=>dist(p,o)<r;let b=null,bd;const best=(arr,r)=>{b=null;bd=r;for(const o of arr){const d=dist(p,o);if(d<bd){bd=d;b=o}}return b};const reach=META.up.dagger?1.9:1.5;
 if(G.drag){const h=best(HIDES,1.9);return h?{l:'Hide body',s:h.n,f(){G.drag.st='gone';G.drag.hidden=1;G.drag=null;puff(p,{bog:'#4c6652',sea:'#7fa9c4',drift:'#eaf3fb',drain:'#55606b'}[h.k]||'#c9a65a',14);SND.step(.2)}}:{l:'Let go',s:'Dragging',calm:1,f(){G.drag=null}}}
 if(best(V().filter(v=>v.st==='down'),1.8)){const v=b;return{l:'Finish',s:'Hold',h:.55,f(){finish(v)}}}
 if(best([...V().filter(v=>v.st==='fight'&&!(v.back>0)),...G.ghosts],reach+.35)){const v=b;return{l:'Strike',s:v.ch>0?'Stop the spell':'',f(){if(v.own){if(p.cd>0)return;slash();p.a=Math.atan2(v.y-p.y,v.x-p.x);pop(v)}else slash(v)}}}
 if(best(V().filter(v=>v.st==='yield'),reach+.2)){const v=b;return{l:'Kill',s:v.n+' · hold',h:.7,f(){p.sw=.2;SND.blade();harm(v,999,'blade')}}}
 if(best(V().filter(v=>v.st==='flee'),1.9)){const v=b;return{l:'Grab',s:v.n,f(){witMenu(v)}}}
 if(best(V().filter(v=>v.st==='hunt'&&!(v.stun>0)),1.6)&&p.shove<=0){const v=b;return{l:'Shove',s:v.n,f(){v.stun=2.6;v.bad=1;p.shove=3.2;p.a=Math.atan2(v.y-p.y,v.x-p.x);SND.hit();float(v,'Stunned','#a4ccff')}}}
 if(best(V().filter(v=>v.st==='dead'&&!v.looted),1.5)){const v=b;return{l:'Search',s:'The body',calm:1,f(){search(v)}}}
 const sus=V().filter(v=>v.sus&&['calm','curious'].includes(v.st)&&!v.quiet&&!cleared(v)&&sees(p,v));const sv=best(sus,reach),sd=bd;
 const hm=G.sus.filter(v=>v.known.keep===undefined&&alive(v)&&v.st!=='down').map(v=>({x:v.home.dx,y:v.home.dy,v}));
 if(sv)return{l:'Kill',s:sv.n+' · hold',h:.5,f(){p.sw=.2;SND.blade();p.a=Math.atan2(sv.y-p.y,sv.x-p.x);harm(sv,999,'blade')}};
 if(best(hm,1.25)){const v=b.v;return{l:'Search home',s:v.n+' · hold',h:META.up.picks?1.1:2.2,calm:1,f(){reveal(v,'keep')}}}
 if(G.med&&best(EXITS,1.3)){const e=b;return{l:G.med||paid()?'Leave':'Give up',s:e.n+' · hold',h:.6,calm:G.med?0:1,f(){leave()}}}
 if(best(V().filter(v=>v.st==='dead'&&v.looted),1.3)){const v=b;return{l:'Drag',s:'The body',calm:1,f(){G.drag=v}}}
 if(best(V().filter(v=>friend(v)&&v.st==='calm'&&!v.asked),1.7)){const v=b;return{l:'Talk',s:v.n,calm:1,f(){talk(v)}}}
 if(best(G.lamps.filter(l=>l.on),1.3)){const l=b;return{l:'Snuff',s:'Lantern · hold',h:.45,calm:1,f(){snuff(l)}}}
 if(best(G.posts.filter(q=>!q.used),1.4)){const q=b;return{l:'Pin rumour',s:'Lure someone',calm:1,f(){rumour(q)}}}
 if((G.med||paid()||G.t>30)&&best(EXITS,1.7)){const e=b;return{l:G.med||paid()?'Leave':'Give up',s:e.n+' · hold',h:.6,calm:G.med?0:1,f(){leave()}}}
 return null}
function snuff(l){l.on=false;l.re=16;SND.snuff();line('lamp');puff(l,'#8b97a8',8,34);const g=V().filter(v=>v.guard&&awake(v)&&v.st==='calm').sort((a,b)=>dist(a,l)-dist(b,l))[0];if(g&&dist(g,l)<14){curious(g,{x:l.x+.5,y:l.y+.5},14);g.relight=l;speak(g,'Lantern’s out again.')}}

/* goose grease: goes on by itself the first time water would touch her eyes, and only runs down while it's wet */
function grease(dt){if(G.hood||G.w==='fog')return false;if(!G.grease&&META.kit.grease){META.kit.grease=0;G.grease=40;tip('The goose grease is on. Your eyes stay dark in the wet for forty seconds.',4)}if(!(G.grease>0))return false;const a=G.grease;G.grease=Math.max(0,a-dt);if(a>8&&G.grease<=8){G.coolB=2;bark('It’s washing off. Hood.',3)}return G.grease>0}

/* ================= one step of the world ================= */
function step(dt){const p=G.p;G.t+=dt;
 for(const k of['cd','inv','hurt','shove','sw','shot'])p[k]=Math.max(0,(p[k]||0)-dt);G.shake=Math.max(0,G.shake-dt);G.coolB-=dt;G.alarm=Math.max(0,G.alarm-dt);
 // storm: a rumble warns you, then the flash lights everything
 skyTurn(dt);if(G.w!=='rain')G.storm=Math.max(G.storm,12);G.storm-=dt;if(G.storm<1.6&&!G.rumble){G.rumble=1;SND.thunder();if(G.sheltT<1&&G.tut<99)tip('Thunder. Lightning lights up everyone, so get to cover.',3)}if(G.storm<=0){G.flash=1;G.storm=28+R()*18;G.rumble=0;SND.thunder()}G.flash=Math.max(0,G.flash-dt*1.5);
 // hood and eyes
 const wx=G.C.w,dry=!isWet(G.w)||(G.w!=='fog'&&eaves(p))||grease(dt);G.dry=dry;G.sheltT=dry?G.sheltT+dt:0;const tg=!G.hood&&!dry?1:0;G.glow+=clamp(tg-G.glow,-dt*2.2,dt*.5);
 // Lira
 let ix=I.x,iy=I.y;const m=Math.hypot(ix,iy);p.slow=false;const want=I.ear&&!G.drag;if(want!==G.listen){G.listen=want;SND.hush(want)}
 p.gr=Math.min(100,p.gr+dt*(G.listen?16:10)*(META.up.vial?1.5:1));
 if(p.dash>0){p.dash-=dt;for(let i=0;i<3;i++)slide(p,p.dx*21*dt/3,p.dy*21*dt/3);G.fx.push({ghost:1,x:p.x,y:p.y,l:.28,a:p.a})}
 else if(m>.12&&!G.listen&&!(G.hold>0&&G.act&&G.act.h>1)){const w=uniso(ix,iy),k=Math.hypot(w.x,w.y),run=m>.62&&!I.slow;p.slow=!run;const sp=(G.drag?1.35:run?3.5:1.55);p.vx=w.x/k*sp;p.vy=w.y/k*sp;const ox=p.x,oy=p.y;slide(p,p.vx*dt,p.vy*dt);G.moved+=Math.hypot(p.x-ox,p.y-oy);p.a+=clamp(angd(Math.atan2(p.vy,p.vx),p.a),-14*dt,14*dt);p.walk+=dt*sp*2.6;
  G.noiseT-=dt*sp;if(G.noiseT<=0){G.noiseT=1.3;SND.step(run?.07:.025);if(run)noise(p,(META.up.felt?.7:META.up.boots?1.4:2.7)*(wx==='snow'?.55:1))}
  if(wx==='snow'&&!eaves(p)){const l=G.prints[G.prints.length-1];if(!l||dist(l,p)>.55)G.prints.push({x:p.x,y:p.y,t:G.t,a:p.a})}}else{p.vx=p.vy=0;p.slow=true}
 if(G.drag){const d=G.drag,a=Math.atan2(d.y-p.y,d.x-p.x),k=dist(d,p);if(k>.7){d.x=p.x+Math.cos(a)*.7;d.y=p.y+Math.sin(a)*.7}}
 for(let i=G.drops.length;i--;)if(dist(G.drops[i],p)<.8&&p.bolts<p.max){G.drops.splice(i,1);p.bolts++;SND.coin();float(p,'+1 bolt','#efae55')}
 for(const l of G.lamps)if(!l.on&&l.re<=0&&l.lit){l.on=true;l.lit=0}
 while(G.prints.length&&G.t-G.prints[0].t>(META.up.felt?12:24))G.prints.shift();
 // mages who've had enough: they walk out, and they're gone for good
 for(const m of G.mages)if(m.run&&!m.going&&m.st==='calm'){if(!m.warn&&G.t>m.run-40&&C0().run){m.warn=1;tip('Not long now. The mage will make a run for it soon.',5)}if(G.t>m.run){m.going=[...EXITS].sort((a,b)=>dist(a,m)-dist(b,m))[EXITS[1].k==='boat'&&C0().run?0:0];if(C0().run&&EXITS[1].k==='boat')m.going=EXITS[1];m.path=null;m.shown=1;G.coolB=0;bark('There. Somebody’s in a hurry.',3);tip(`${m.n} is running for the ${m.going.n.toLowerCase()}. Stop them!`,5);SND.alert()}}
 // Listening: footsteps and voices come through walls
 const ear=G.hood?4.2:8;if(G.listen){G.beat=(G.beat||0)-dt;if(G.beat<=0){G.beat=1.15;SND.beat()}}G.ear=ear;
 const r=seenRange();G.sr=r;let tens=G.alarm>0?.6:0,peak=0,eyesOn=false;
 for(const v of V()){v.mv=0;v.spT-=dt;v.flash=Math.max(0,(v.flash||0)-dt);if(v.st==='gone'||v.st==='dead')continue;v.stun=Math.max(0,(v.stun||0)-dt);const d=dist(v,p);
  if(v.sus&&!v.quiet&&['calm','curious'].includes(v.st)){
   if((G.listen&&d<ear&&v.known.voice===undefined&&!signOK('voice'))||(!G.listen&&v.known.habit===undefined&&d<4.5&&!signOK('habit')&&sees(v,p))){if(!G.wxTip&&!(G.tipT>0)){G.wxTip=1;tip('One of these signs only shows in the rain. It’ll be back.',4)}}
   if(G.listen&&d<ear&&v.known.voice===undefined&&signOK('voice')){v.pr.voice+=dt/4;if(v.pr.voice>=1)reveal(v,'voice')}else if(v.known.voice===undefined)v.pr.voice=Math.max(0,v.pr.voice-dt*.15);
   v.obs=!G.listen&&v.known.habit===undefined&&signOK('habit')&&v.st==='calm'&&v.m<.35&&d<(G.hood?5.6:8.5)&&sees(v,p);if(v.obs){v.pr.habit+=dt/5.5;if(v.pr.habit>=1)reveal(v,'habit')}}else v.obs=0;
  if(v.st==='down'){v.dT-=dt;if(R()<dt*24)G.fx.push({x:v.x+R()*.6-.3,y:v.y+R()*.6-.3,z:4,vx:0,vy:0,vz:30+R()*20,l:.6,c:'#6fe08a',r:2});if(v.dT<=0){v.hp=v.max*.6;SND.heal();rouse(v);if(v.type!=='peace'){v.cd=.9;speak(v,'You’ll have to cut deeper than that.')}else speak(v,'Please. That really hurt.');if(v.type!=='peace')tip(`${v.n} healed. Dodge the fire and strike between spells.`,4)}continue}
  if(v.stun>0)continue;
  // a healer drops everything to help the one on the ground
  if(v.type==='healer'&&loose(v)&&v.st!=='down'){const m=G.mages.find(m=>m!==v&&m.st==='down'&&dist(m,v)<20);if(m){if(!v.aid){v.aid=1;v.st='fight';v.shown=1;speak(v,'No! Get away from them!',3);tip(`${v.n} is a healer, and they’re coming to help. Finish it.`,4);SND.cast()}tens=1;if(go(v,m,2.9,dt)||dist(v,m)<1.5){m.dT-=dt*3;turn(v,Math.atan2(m.y-v.y,m.x-v.x),dt,8);if(R()<dt*40){const k=R();G.fx.push({x:lerp(v.x,m.x,k),y:lerp(v.y,m.y,k),z:18,vx:0,vy:0,vz:12,l:.5,c:'#8dffb0',r:2.4})}}continue}}
  if(v.st==='yield'){tens=Math.max(tens,.3);v.yT+=dt;turn(v,Math.atan2(p.y-v.y,p.x-v.x),dt,5);if(v.yT>6&&R()<dt*.25)speak(v,pick(['I won’t scream.','Whatever you’re going to do, do it kindly.','You could just go.']),3);if(d>8&&v.yT>12){v.st='calm';v.run=.01;v.path=null}continue}
  // noticing
  if(awake(v)&&['calm','curious'].includes(v.st)){const s=!(p.dash>0)&&canSee(v,p,r)&&!(v.nod>0);v.nod=Math.max(0,(v.nod||0)-dt);
   if(s&&friend(v)){turn(v,Math.atan2(p.y-v.y,p.x-v.x),dt,2);if(d<4&&!v.hi){v.hi=1;speak(v,MIND[v.mind].hi)}}
   else if(s&&easy(v)){v.m=Math.max(0,v.m-dt*.6);if(d<3.6){turn(v,Math.atan2(p.y-v.y,p.x-v.x),dt,2);if(v.st==='curious'&&!v.lure){calm(v);v.hiT=G.t+30;speak(v,'Oh. It’s only a woman.')}else if(!(v.hiT>G.t)){v.hiT=G.t+30;speak(v,v.guard?pick(['Evening, miss. Mind how you go.','Late to be out, miss.']):pick(['Evening, miss.','Evening.',G.mix.rain>.3?'Foul night for it.':'It’s stopped, for once.']))}}}
   else if(s){const rate=(1.25-d/r)*(v.guard?1.25:1)*(v.st==='curious'?1.4:1)*(G.hood?.5+.05*(META.town||0):.62+.07*(META.town||0))*(v.wary?1.6:1)*(v.met>G.t&&G.hood?.4:1)*(G.tut<99||(META.night===0&&!META.town)?.72:.95);v.m+=dt*rate;eyesOn=true;turn(v,Math.atan2(p.y-v.y,p.x-v.x),dt,v.m>.35?3:0);if(v.m>.15&&v.m-dt*rate<=.15&&G.coolB<=0)line('spot',1.6);
    if(v.m>=1){if(!G.hood&&G.glow>.3&&!v.glint&&!v.mind){v.glint=1;v.m=.35;v.nod=1.3;SND.alert();speak(v,pick(['Did your eyes just...?','What was that light?','Hold still. Look at me again.']),2.6);float(v,'Not sure what they saw','#a4ccff');if(!G.glTip){G.glTip=1;tip('They caught a glint. If they get a second look, they’ll know.',4)}}
     else if(!G.hood&&G.glow>.3){if(v.mage)rouse(v);else witness(v,'elf')}
     else if(v.mind&&G.hood){v.m=0;v.nod=14;speak(v,MIND[v.mind].hood,3.4);if(v.mind==='shrug')META.known[v.id]=1}
     else if(v.mage&&v.spook)rouse(v)
     else if(G.hood){if(v.guard)hunt(v,1);else if(v.spook>1){v.spook=1;v.nod=11;calm(v);SND.alert();speak(v,'Watch! There’s someone creeping about!');const g=V().filter(w=>w.guard&&awake(w)&&w.st!=='hunt').sort((a,b)=>dist(a,p)-dist(b,p))[0];if(g){curious(g,p,9);tip(`${v.n} called the watch over. Move.`,3)}}else{v.spook=(v.spook||0)+1;v.m=.3;curious(v,p,5);speak(v,pick(['Who’s under that hood?','Hello? Who’s there?','You lost, stranger?']))}}
     else{v.m=0;v.nod=9;speak(v,v.wary?'I’ve got my eye on you.':'Go home, would you?')}
     if(v.st==='fight')tip(`${v.n} is ${G.mages.length>1?'a':'the'} mage, and they’ve seen you!`,4)}}
   else v.m=Math.max(0,v.m-dt*.3);
   if(v.st!=='fight'&&v.st!=='yield'){for(const b of V())if((b.st==='dead'||b.st==='down')&&!b.seen&&b!==v&&b!==G.drag&&canSee(v,b,1.6+4*lightAt(b)))bodyFuss(v,b);
    if(G.drag&&canSee(v,p,r)&&v.st!=='flee')witness(v,'blood')}}
  peak=Math.max(peak,v.st==='calm'||v.st==='curious'?v.m:0);
  if(v.st==='calm'&&v.going){if(go(v,v.going,v.spared?1.9:2.05,dt)){v.st='gone';if(v.spared)continue;v.fled=1;tally();SND.alert();tip(`${v.n} got away, and the bounty went with them.`,5)}}
  else if(v.st==='calm'&&v.fol>G.t&&!(v.m>.3)){if(d>1.4)go(v,p,2.3,dt);else turn(v,Math.atan2(p.y-v.y,p.x-v.x),dt,5);if(v.fol-G.t<.1){v.fol=0;speak(v,'I should be getting back.')}}
  else if(v.st==='calm'){if(v.guard&&wx==='snow'&&!(v.trk>G.t)){const k=G.prints.findIndex(q=>G.t-q.t>1.6&&dist(q,v)<1);if(k>=0){v.trk=G.t+13;const q=G.prints[Math.min(G.prints.length-1,k+14)];curious(v,q,5);speak(v,pick(['Tracks. Fresh ones.','Small boots. Not one of ours.']))}}
   if(v.lookT>0){v.lookT-=dt;turn(v,v.look,dt,4)}else if(v.m>.3){}
   else{const w=v.rt[v.ri];if(v.wait>0){v.wait-=dt;v.a+=Math.sin(G.t*.7+v.ri*2+v.x)*dt*.55;if(v.wait<=0)v.ri=(v.ri+1)%v.rt.length}else if(go(v,{x:w[0],y:w[1]},v.guard?1.35:1.2,dt))v.wait=(v.guard?1.5:3.5)+R()*4}
   if(R()<dt*.03&&d<9)speak(v,pick(v.mind?MIND[v.mind].mutter:MUTTER),v.mind?3.8:2.6)}
  else if(v.st==='curious'){const at=go(v,v.q,1.7,dt);if(at||!v.lure)v.cT-=dt;if(at){v.a+=Math.sin(G.t*1.6)*dt*1.8;if(v.relight){if(META.up.wick){v.relight=null;v.cT=5;speak(v,pick(['Won’t catch. Damp in the wick.','Come on, you miserable thing. Light.']))}else{v.relight.on=true;v.relight=null;v.cT=1}}}if(v.cT<=0){v.relight=null;v.lure=0;calm(v)}}
  else if(v.st==='flee'){tens=1;if(go(v,{x:BELL.x,y:BELL.y+.6},2.75,dt)){v.rang=1;G.rang++;v.st='gone';SND.bell();line('bell');G.alarm=28;tip(v.saw==='elf'?`${v.n} rang the bell and told everyone about your eyes.`:`${v.n} rang the bell. The watch is hunting you.`,5);for(const g of V())if(g.guard&&awake(g)){hunt(g);g.bad=1;g.lost=-6}}}
  else if(v.st==='hunt'){tens=Math.max(tens,.9);const s=canSee({x:v.x,y:v.y,a:d<6?Math.atan2(p.y-v.y,p.x-v.x):v.a},p,Math.max(4.5,r+1.5));if(s){v.q={x:p.x,y:p.y};v.lost=Math.min(v.lost,0);if(!G.hood&&G.glow>.5&&d<4&&v.saw!=='elf'){v.saw='elf';speak(v,'Her eyes... elf! It’s an elf!');float(v,'Saw your eyes','#ffb59a');line('wit')}}else v.lost+=dt;
   if(s&&d<5.5&&easy(v)){v.wind=0;v.cd=Math.max(v.cd,.6);v.cool=(v.cool||0)+dt;turn(v,Math.atan2(p.y-v.y,p.x-v.x),dt,6);if(v.cool>.9){v.cool=0;calm(v);v.hiT=G.t+30;speak(v,'Oh. Beg pardon, miss. Get yourself indoors.',3);G.coolB=0;bark('Yes. Just a woman. Go away.',2.4)}continue}
   if(META.up.letter&&!G.letter&&s&&d<1.9&&!v.bad&&v.saw!=='elf'&&!(G.alarm>0)&&!G.drag&&!(!G.hood&&G.glow>.3)){G.letter=1;v.wind=0;calm(v);v.nod=14;SND.clue(1);speak(v,'That’s the captain’s hand. On your way, then.',3.2);tip('He reads the letter twice and lets you go. It won’t work again tonight.',4);continue}
   if(d<1&&s){v.cd-=dt;turn(v,Math.atan2(p.y-v.y,p.x-v.x),dt,8);v.wind=v.cd<.35;if(v.cd<=0){v.cd=1.25;wound(15,'watch')}}else{v.wind=0;v.cd=Math.max(v.cd,.5);if(go(v,v.q,2.75,dt))v.a+=dt*2.2}
   if(v.lost>5){v.bad=0;speak(v,'Lost ’em.');if(v.saw==='elf'){v.saw='elf';v.st='flee';v.path=null;tip(`${v.n} saw your eyes and is going for the bell.`,4)}else calm(v)}}
  else if(v.st==='fight'){tens=1;v.cd-=dt;const s=sees(v,p);if(v.back>0){v.back-=dt;for(let i=0;i<3;i++)slide(v,Math.cos(v.ba)*11*dt/3,Math.sin(v.ba)*11*dt/3);continue}v.lost=s?0:(v.lost||0)+dt;turn(v,Math.atan2(p.y-v.y,p.x-v.x),dt,7);
   if(v.type==='illusion'&&!G.ghosts.length&&G.t>(v.splT||0))split(v);
   if(v.type==='healer'){if(G.t-(v.hitT||-9)>1.4&&v.hp<v.max){v.hp=Math.min(v.max,v.hp+dt*13);if(R()<dt*16)G.fx.push({x:v.x+R()-.5,y:v.y+R()-.5,z:4,vx:0,vy:0,vz:34,l:.6,c:'#6fe08a',r:2})}}
   if(v.ch>0){v.ch-=dt;if(R()<dt*30)G.fx.push({x:v.x+R()-.5,y:v.y+R()-.5,z:4,vx:0,vy:0,vz:34,l:.6,c:'#6fe08a',r:2});if(v.ch<=0){v.hp=Math.min(v.max,v.hp+38);float(v,'+38','#6fe08a');SND.heal()}}
   else if(v.type!=='healer'&&v.hp<v.max*.45&&!(v.hCd>0)){v.ch=1.9;v.hCd=9;SND.heal();float(v,'Healing','#6fe08a')}
   else{v.hCd=(v.hCd||0)-dt;if(!s||d>6.5)go(v,p,2.1,dt);else if(d<(v.type==='healer'?4:2.4)){const a=Math.atan2(v.y-p.y,v.x-p.x)+.5;slide(v,Math.cos(a)*1.7*dt,Math.sin(a)*1.7*dt);v.walk+=dt*4;v.mv=1}
    v.wind=v.cd<.45&&s;if(v.cd<=0){if(s&&d<9){v.cd=(G.C.hard?1.25:1.7)*(v.type==='healer'?1.5:1);SND.cast();const n=G.C.hard&&v.type==='fire'&&R()<.5?3:1;for(let i=0;i<n;i++){const a=Math.atan2(p.y-v.y,p.x-v.x)+(i-(n-1)/2)*.32;G.shots.push({hex:v.type==='illusion'?2:1,dmg:v.type==='healer'?10:18,x:v.x+Math.cos(a)*.5,y:v.y+Math.sin(a)*.5,vx:Math.cos(a)*7.4,vy:Math.sin(a)*7.4,l:1.5})}for(const w of V())if(awake(w)&&!w.guard&&w!==v&&['calm','curious'].includes(w.st)&&canSee(w,v,7)){curious(w,{x:w.x+(w.x-v.x)*2,y:w.y+(w.y-v.y)*2},7);speak(w,'Mage! There’s a mage!')}}else v.cd=.5}}}
  if(v.mv&&d<9&&(v.stepT=(v.stepT||0)-dt)<=0){v.stepT=v.st==='calm'?.55:.32;if(d<ear||d<5)SND.step(G.listen&&d<ear?.09:.018,panOf(v));if(G.listen&&d<ear)G.rip.push({x:v.x,y:v.y,l:1,c:v.guard?'#ffb59a':v.sus?'#efae55':'#a4ccff'})}}
 if(G.sign.habit.fx==='frost')for(const v of G.sus)if(v.truth.habit&&v.mv){const l=v.tr=v.tr||[];if(!l.length||dist(l[l.length-1],v)>.42)l.push({x:v.x,y:v.y,t:G.t});while(l.length&&G.t-l[0].t>5)l.shift()}
 for(const g of G.ghosts){const o=g.own,d=dist(g,p);if(o.st!=='fight'){pop(g);break}g.a+=clamp(angd(Math.atan2(p.y-g.y,p.x-g.x),g.a),-6*dt,6*dt);const x=g.x,y=g.y,a=Math.atan2(p.y-g.y,p.x-g.x),k=d>5?1:d<2.6?-1:0;slide(g,(Math.cos(a)*k+Math.cos(a+1.57)*.7*g.sd)*1.7*dt,(Math.sin(a)*k+Math.sin(a+1.57)*.7*g.sd)*1.7*dt);const m=Math.hypot(g.x-x,g.y-y);g.mv=m>dt*.5;if(!g.mv)g.sd*=-1;g.walk+=m*2.6;g.cd-=dt;g.wind=g.cd<.45;if(g.cd<=0){g.cd=1.7+R()*.5;if(sees(g,p))G.shots.push({hex:2,fake:1,x:g.x+Math.cos(a)*.5,y:g.y+Math.sin(a)*.5,vx:Math.cos(a)*7.4,vy:Math.sin(a)*7.4,l:1.5})}}
 // bolts and spells
 for(let i=G.shots.length;i--;){const s=G.shots[i];s.l-=dt;let gone=false;for(let k=0;k<4&&!gone;k++){s.x+=s.vx*dt/4;s.y+=s.vy*dt/4;
   if(s.hex){if(R()<.5)G.fx.push({x:s.x,y:s.y,z:20,vx:R()-.5,vy:R()-.5,vz:4,l:.35,c:pick(s.hex===2?['#a583ff','#dccfff']:['#4fcf7d','#b6ffca']),r:2.5});if(dist(s,p)<.5&&!(p.dash>0)){gone=true;if(!s.fake)wound(s.dmg||18,'mage');puff(p,s.hex===2?'#b9a4ff':'#4fcf7d',14)}else if(solid(s.x,s.y,0,true)){gone=true;puff(s,'#4fcf7d',8)}}
   else{for(const v of V())if(alive(v)&&v.st!=='down'&&!v.quiet&&dist(s,v)<.5&&(!v.guard)){gone=true;harm(v,48,'bow');drop(v);break}if(!gone){const g=G.ghosts.find(g=>dist(s,g)<.5);if(g){gone=true;pop(g);drop(g)}}if(!gone&&s.t&&s.t.on!==undefined&&dist(s,s.t)<.45&&s.t.on){gone=true;snuff(s.t);drop(s)}if(!gone&&solid(s.x,s.y,0,true)){gone=true;drop({x:s.x-s.vx*.04,y:s.y-s.vy*.04})}}}
  if(s.l<=0&&!gone){gone=true;if(!s.hex)drop(s)}if(gone)G.shots.splice(i,1)}
 for(let i=G.fx.length;i--;){const f=G.fx[i];f.l-=dt;if(!f.ghost){f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt}if(f.l<=0)G.fx.splice(i,1)}for(let i=G.txt.length;i--;)if((G.txt[i].l-=dt)<=0)G.txt.splice(i,1);for(let i=G.rip.length;i--;)if((G.rip[i].l-=dt*1.3)<=0)G.rip.splice(i,1);
 // action button, held
 G.aim=bowTarget();const A=findAct(),key=A&&A.l+A.s;if(key!==G.key){G.key=key;G.hold=0;if(I.act&&A&&A.h&&A.l!=='Finish')I.act=0}G.act=A;
 const L=findAlt();G.alt=L;if(L&&L.l==='Spare'&&!META.told){META.told=1;tip('You don’t have to kill them. Hold Spare to hear them out.',6)}if(I.alt&&L){G.altH=(G.altH||0)+dt;if(G.altH>=.5){G.altH=0;I.alt=0;L.f()}}else G.altH=Math.max(0,(G.altH||0)-dt*3);
 if(I.act&&A&&A.h){G.hold+=dt;if(G.hold>=A.h){G.hold=0;I.act=0;A.f()}}else G.hold=Math.max(0,G.hold-dt*3);
 // her face
 const chased=V().some(v=>['hunt','flee','fight'].includes(v.st));G.mood=chased||peak>.18?2:(!eyesOn&&(r<3.2)&&!G.listen&&G.moved>4)?1:0;G.peak=Math.max(peak,chased?1:0);SND.tense(Math.max(tens,peak));
 if(G.mood===1&&!G.hid&&G.t>12){G.hid=true;line('hidden')}
 if(G.tipT>0&&(G.tipT-=dt)<=0)$('tip').hidden=true;if(G.bark>0&&(G.bark-=dt)<=0)$('bark').className='';
 tutor(dt)}
const C0=()=>G.C,drop=q=>{const c={x:clamp(q.x,.8,N-.8),y:clamp(q.y,.8,N-.8)};for(let i=0;i<20&&solid(c.x,c.y,.2);i++){const a=i*2.4;c.x=q.x+Math.cos(a)*i*.08;c.y=q.y+Math.sin(a)*i*.08}G.drops.push(c)};
function slide(o,dx,dy){if(!solid(o.x+dx,o.y,.24))o.x+=dx;if(!solid(o.x,o.y+dy,.24))o.y+=dy}
/* first night only: one lesson at a time, each gone once you've done it */
const LESSON=[
 [()=>M.desk?'WASD to move. Hold Shift to sneak.':'Drag on the left side to move. A light push sneaks.',()=>G.moved>4],
 [()=>`Follow a marker to a suspect, get close and hold ${M.desk?'Q':'Listen'}. It works through walls.`,()=>G.sus.some(v=>v.known.voice!==undefined)],
 [()=>'Now keep a suspect in sight for a few seconds to study their habits.',()=>G.sus.some(v=>v.known.habit!==undefined)],
 [()=>'Search a suspect’s home while they’re out. Their door has a lit marker.',()=>G.sus.some(v=>v.known.keep!==undefined)],
 [()=>`${M.desk?'Press H':'Tap your portrait'} to lower your hood. You see and hear farther, but rain and fog light your eyes.`,()=>G.togg],
 [()=>'The pale strips along the walls stay dry. Your eyes don’t glow there, or anywhere when the rain stops.',()=>G.tutT>7]];
function tutor(dt){if(G.tut>=LESSON.length)return;const L=LESSON[G.tut];G.tutT+=dt;if(L[1]()){G.tut++;G.tutT=0;if(!G.tipClue)$('tip').hidden=true;return}if(G.tipT<=0&&G.tutT>.8&&G.tutT<40){const e=$('tip');e.className='';e.hidden=false;const s=L[0]();if(e.textContent!==s)e.textContent=s;}else if(G.tutT>=40&&G.tipT<=0)$('tip').hidden=true}
function objective(){const fl=V().find(v=>v.st==='flee'),c=caught(),n=G.sus.filter(cleared).length;if(fl)return`Stop ${fl.n} before the bell`;if(G.mage.st==='down')return'Finish it before the wound closes';if(G.mage.st==='fight')return`Stop ${G.mage.n}`;if(G.mage.st==='yield')return`${G.mage.n} won’t fight. It’s up to you`;if(G.med)return G.alarm>0?'Lose the watch and get out':paid()||G.mages.some(m=>m.spared)?`Get out of ${TOWN.name}`:'They got away. Get out';if(G.mage.st==='dead')return'Find the medallion on the body';const two=G.mages.length>1,left=G.mages.filter(loose).length;if(G.mage.going&&!G.mage.spared)return`Stop ${G.mage.n} before they get away`;if(c)return`${c.n} is ${two?'a':'your'} mage. Catch them alone`;return`Find the ${two?left>1?'two mages':'other mage':'mage'}. ${n} of ${G.sus.length} cleared`}

/* ================= painting the town ================= */
const cv=$('cv'),cx=cv.getContext('2d');let W=0,H=0,DPR=1,LOWQ=false;
function size(){DPR=Math.min(devicePixelRatio||1,LOWQ?1.2:2);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;DK.width=W/3|0;DK.height=H/3|0}
const mkC=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},DK=mkC(10,10),dk=DK.getContext('2d');
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const poly=(c,pts,f,s)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.stroke()}};
const soft=(r,g,b)=>{const c=mkC(128,128),x=c.getContext('2d'),q=x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,`rgba(${r},${g},${b},1)`);q.addColorStop(.35,`rgba(${r},${g},${b},.55)`);q.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=q;x.fillRect(0,0,128,128);return c},HOLE=soft(0,0,0),WARM=soft(255,160,70),GREEN=soft(70,230,130),BLUE=soft(120,180,255),VIOLET=soft(168,130,255);
/* painted art: people, props and four tiling textures */
const IM={},ART=Promise.all(Object.entries({folk:FOLK_SHEET,props:PROP_SHEET,cloak:CLOAK_SHEET,hand:HAND_SHEET,...TEX}).map(([k,src])=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>{IM[k]=i;r()};i.src=src})));
const GOX=N*HW+60,GOY=60,GROUND=mkC(N*HW*2+120,N*HH*2+140);
function paintGround(){const c=GROUND.getContext('2d'),S=TOWN.style,q=(x,y)=>iso(x,y);sd=7+CUR*131;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.clearRect(0,0,GROUND.width,GROUND.height);c.translate(GOX,GOY);
 poly(c,[q(0,0),q(N,0),q(N,N),q(0,N)],S.base||'#2b3430');
 for(let i=0;i<3700;i++){const x=rnd()*N,y=rnd()*N,p=q(x,y);c.fillStyle=(S.ground||['#313b34','#262e2c','#38423a','#2a2f2a'])[rnd()*4|0];c.beginPath();c.ellipse(p.x,p.y,6+rnd()*22,3+rnd()*9,0,0,TAU);c.fill()}
 // cobbles: the texture laid flat in the world, then cut to the shape of the streets with ragged edges
 {const L=mkC(GROUND.width,GROUND.height),x=L.getContext('2d');x.translate(GOX,GOY);for(let j=0;j<N*4;j++)for(let i=0;i<N*4;i++){const u=i/4+.12,v=j/4+.12;if(!street(u,v))continue;const p=q(u+rnd()*.12,v+rnd()*.12);x.fillStyle=rnd()<.9?'#000':'#0009';x.beginPath();x.ellipse(p.x,p.y,13+rnd()*7,7+rnd()*4,0,0,TAU);x.fill()}
  x.globalCompositeOperation='source-in';const P=x.createPattern(IM.cobble,'repeat'),k=1/150;P.setTransform(new DOMMatrix([HW*k,HH*k,-HW*k,HH*k,0,0]));x.fillStyle=P;x.fillRect(-GOX,-GOY,GROUND.width,GROUND.height);x.globalCompositeOperation='source-atop';x.fillStyle=S.stoneTint||'#8fa3b822';x.fillRect(-GOX,-GOY,GROUND.width,GROUND.height);c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=.55;c.filter='none';c.drawImage(L,0,2);c.globalAlpha=1;c.drawImage(L,0,0);c.restore()}
 if(S.snow){for(let i=0;i<5200;i++){const x=rnd()*N,y=rnd()*N,on=street(x,y);if(on&&rnd()<.78)continue;const p=q(x,y);c.fillStyle=on?'#dfe8f04a':rnd()<.5?'#e6eef59c':'#cbd8e480';c.beginPath();c.ellipse(p.x,p.y,8+rnd()*20,4+rnd()*8,0,0,TAU);c.fill()}}
 if(WATER){const [a,b]=[WATER[0],N+.2],pts=[];for(let i=0;i<=40;i++)pts.push(q(a+Math.sin(i*1.3)*.09,i/40*N));pts.push(q(b,N),q(b,0));poly(c,pts,'#0f2230');for(let i=0;i<620;i++){const x=a+rnd()*(b-a),y=rnd()*N,p=q(x,y);c.strokeStyle=rnd()<.5?'#3f6a8250':'#7fa9c430';c.lineWidth=1+rnd();c.beginPath();c.moveTo(p.x-9-rnd()*8,p.y);c.quadraticCurveTo(p.x,p.y-3,p.x+9+rnd()*8,p.y);c.stroke()}
  c.strokeStyle='#5c5648';c.lineWidth=9;c.beginPath();pts.slice(0,41).forEach(p=>c.lineTo(p.x,p.y));c.stroke();c.strokeStyle='#8a8371';c.lineWidth=4;c.beginPath();pts.slice(0,41).forEach(p=>c.lineTo(p.x,p.y-4));c.stroke();
  for(const [x0,y0,x1,y1] of PIERS){for(let x=x0+.3;x<x1;x+=1.5)for(const y of[y0,y1]){const p=q(x,y);c.fillStyle='#1c140e';c.fillRect(p.x-3,p.y-4,6,20)}poly(c,[q(x0,y0),q(x1,y0),q(x1,y1),q(x0,y1)],'#3e2e20');for(let x=x0;x<x1-.05;x+=.3){const l=52+rnd()*26;poly(c,[q(x,y0),q(x+.26,y0),q(x+.26,y1),q(x,y1)],`rgb(${l+22},${l+6},${l-10})`)}c.strokeStyle='#1c140e';c.lineWidth=2;poly(c,[q(x0,y0),q(x1,y0),q(x1,y1),q(x0,y1)],null,'#1c140e')}}
 // dry strip under the eaves, where her eyes don't glow
 for(const b of B){const o=.95;c.fillStyle='#b09c766e';poly(c,[q(b.x-o,b.y-o),q(b.x+b.w+o,b.y-o),q(b.x+b.w+o,b.y+b.d+o),q(b.x-o,b.y+b.d+o)],'#c8b48a30');c.lineWidth=2;c.setLineDash([5,7]);poly(c,[q(b.x-o,b.y-o),q(b.x+b.w+o,b.y-o),q(b.x+b.w+o,b.y+b.d+o),q(b.x-o,b.y+b.d+o)],null,'#e9dcb870');c.setLineDash([])}
 for(let i=0;i<750;i++){const x=rnd()*N,y=rnd()*N;if(street(x,y)||solid(x,y,.8))continue;const p=q(x,y);if(inWater(x,y,.3))continue;c.strokeStyle=(S.grass||['#46553f','#3a4a3c'])[rnd()*2|0];c.lineWidth=1.3;for(let k=-1;k<2;k++){c.beginPath();c.moveTo(p.x+k*2,p.y);c.lineTo(p.x+k*4,p.y-5-rnd()*4);c.stroke()}}
 for(const u of PUD){const p=q(u.x,u.y),w=u.r*38,h=u.r*17;for(const [k,a] of[[1.12,'#0d151c55'],[1,'#22364ae6']]){c.fillStyle=a;c.beginPath();for(let i=0;i<=28;i++){const t=i/28*TAU,m=k*(1+.1*Math.sin(t*3+u.x)+.07*Math.sin(t*5+u.y));c.lineTo(p.x+Math.cos(t)*w*m,p.y+Math.sin(t)*h*m)}c.fill()}c.save();c.clip();const l=LAMPS.map(([x,y])=>({x,y,d:Math.hypot(x-u.x,y-u.y)})).sort((a,b)=>a.d-b.d)[0];c.fillStyle='#6f93b03d';c.beginPath();c.ellipse(p.x-w*.2,p.y-h*.35,w*.75,h*.4,0,0,TAU);c.fill();if(l.d<5){c.globalAlpha=.55;c.drawImage(WARM,p.x-w*.35+(l.x-l.y-u.x+u.y)*5,p.y-h,w*.6,h*2)}c.restore();c.strokeStyle='#b9d3e83a';c.lineWidth=1.2;c.beginPath();c.ellipse(p.x,p.y-1,w*.92,h*.9,0,3.4,5.6);c.stroke()}
 // bog at the edge
 if(TOWN.bog){const p=q(TOWN.bog[0]*K,TOWN.bog[1]*K);c.fillStyle='#141d1aee';c.beginPath();c.ellipse(p.x,p.y,92,42,0,0,TAU);c.fill();c.fillStyle='#3d524a55';c.beginPath();c.ellipse(p.x-14,p.y-6,56,16,0,0,TAU);c.fill()}
 // low wall round the village, broken at the exits
 for(const [ax,ay,bx,by] of[[0,0,N,0],[0,0,0,N],[N,0,N,N],[0,N,N,N]]){for(let i=0;i<N*2;i++){const x=lerp(ax,bx,i/N/2),y=lerp(ay,by,i/N/2);if(EXITS.some(e=>Math.hypot(e.x-x,e.y-y)<1.8)||(WATER&&x>WATER[0]-.3))continue;const p=q(x,y),h=rnd()*4,a=rnd()*380,b=rnd()*430;c.fillStyle='#15191c';c.fillRect(p.x-11,p.y-19-h,22,24+h);c.drawImage(IM.stone,a,b,130,80,p.x-10,p.y-18-h,20,16);c.fillStyle=S.snow?'#eef4f9e0':'#aab4bb40';c.fillRect(p.x-10,p.y-(S.snow?21:18)-h,20,S.snow?6:3);c.fillStyle='#0006';c.fillRect(p.x-10,p.y-5-h,20,8+h)}}
}
/* Each house is painted once and reused. */
function house(b){const S=1.6,o=.42,q=(x,y,z=0)=>{const p=iso(x-b.x,y-b.y);return{x:p.x,y:p.y-z}},rh=(b.id==='chapel'?52:26+Math.min(b.w,b.d)*5),x0=b.x,y0=b.y,x1=b.x+b.w,y1=b.y+b.d,ox=(b.d+o*2)*HW+8,oy=b.h+rh+40,c0=mkC(((b.w+b.d+o*4)*HW+16)*S,(oy+(b.w+b.d+1)*HH+10)*S),c=c0.getContext('2d');c.scale(S,S);c.translate(ox,oy);
 const ST=TOWN.style,stone=b.id==='chapel'||b.id==='tavern'||ST.stone,h=b.h;
 // lay a flat texture over a leaning face: ax,ay is one unit across it, dx,dy one unit down it
 const skin=(pts,im,o0,ax,ay,dx,dy,k,shade)=>{c.save();c.beginPath();pts.forEach(p=>c.lineTo(p.x,p.y));c.closePath();c.clip();const P=c.createPattern(im,'repeat');P.setTransform(new DOMMatrix([ax*k,ay*k,dx*k,dy*k,o0.x+rnd()*90*ax,o0.y+rnd()*90*ay]));c.fillStyle=P;c.fill();if(shade){c.fillStyle=shade;c.fill()}c.restore()};
 const wall=(a,b2,shade)=>{const A=t=>({x:lerp(a.x,b2.x,t),y:lerp(a.y,b2.y,t)}),up=(p,z)=>({x:p.x,y:p.y-z}),sk=stone?h*.55:h*.28;const L0=Math.hypot(b2.x-a.x,b2.y-a.y),ux=(b2.x-a.x)/L0,uy=(b2.y-a.y)/L0;skin([a,b2,up(b2,h),up(a,h)],IM.plaster,up(a,h),ux,uy,0,1,.24,shade?'#1d1a2470':'#1d1a242e');if(ST.wall)poly(c,[a,b2,up(b2,h),up(a,h)],ST.wall);c.save();c.beginPath();for(const p of[a,b2,up(b2,sk),up(a,sk)])c.lineTo(p.x,p.y);c.closePath();c.restore();skin([a,b2,up(b2,sk),up(a,sk)],IM.stone,up(a,sk),ux,uy,0,1,.2,shade?'#10141c8c':'#10141c4d');const L=L0;
  c.strokeStyle='#33261c';c.lineWidth=5;const n=Math.max(2,Math.round(L/52));for(let i=0;i<=n;i++){const p=A(clamp(i/n,.015,.985));c.beginPath();c.moveTo(p.x,p.y-sk);c.lineTo(p.x,p.y-h);c.stroke()}for(const z of[sk,h-2]){c.beginPath();c.moveTo(a.x,a.y-z);c.lineTo(b2.x,b2.y-z);c.stroke()}if(!stone){c.lineWidth=3;for(let i=0;i<n;i+=2){const p=A(i/n),r=A((i+1)/n);c.beginPath();c.moveTo(p.x,p.y-sk);c.lineTo(r.x,r.y-h);c.stroke()}}
  const skew=(b2.y-a.y)/(b2.x-a.x);return{at:(t,w,z0,z1,f)=>{const p=A(t);poly(c,[{x:p.x-w,y:p.y-z0-w*skew},{x:p.x+w,y:p.y-z0+w*skew},{x:p.x+w,y:p.y-z1+w*skew},{x:p.x-w,y:p.y-z1-w*skew}],f)}}};
 const s=wall(q(x0,y1),q(x1,y1),0),e=wall(q(x1,y1),q(x1,y0),1);b.win=[];
 const win=(w,t,k)=>{const z=h*.44;w.at(t,12,z,z+25,'#2a1e16');w.at(t,10,z+2,z+23,b.lit?'#f2b352':'#151b24');w.at(t,1,z+2,z+23,'#2a1e16');w.at(t,10,z+11.5,z+13,'#2a1e16');w.at(t,13.5,z-3,z,'#4a3524');const a=k?q(x1,lerp(y1,y0,t)):q(lerp(x0,x1,t),y1);b.win.push({x:a.x,y:a.y-h*.44-12})};
 const door=w=>{const D=Math.min(66,h-7);w.at(.5,17,0,D+3,'#241811');w.at(.5,14.5,0,D,'#5a3a24');for(const k of[-.055,.055])w.at(.5+k*3.4/(b.door==='s'?b.w:b.d),.6,0,D,'#2f1e13');for(const z of[D*.22,D*.74])w.at(.5,14,z,z+3,'#26221f');w.at(.5+.3/(b.door==='s'?b.w:b.d),1.7,D*.44,D*.44+4,'#caa35c');w.at(.5,19,-1,2.5,'#6d6a64')};
 if(b.door==='s'){door(s);win(s,.17,0);if(b.w>3.8)win(s,.83,0);win(e,.5,1)}else{door(e);win(e,.17,1);win(s,.32,0);win(s,.72,0)}
 // roof
 const slate=b.id==='chapel'||ST.slate;
 const c1=slate?'#46525f':b.tavern?'#7c5a36':'#75603f',c2=slate?'#5d6b79':'#a08657',d1=slate?'#333d48':'#51422d',d2=slate?'#46525f':'#75623f';
 const X0=x0-o,X1=x1+o,Y0=y0-o,Y1=y1+o,along=b.w>=b.d,mx=(x0+x1)/2,my=(y0+y1)/2,H0=h-5,HR=h+rh,straw=(pts,col,col2,sh)=>{const [a,b1,r1,r0]=pts,w=Math.hypot(b1.x-a.x,b1.y-a.y),dn=Math.hypot(a.x-r0.x,a.y-r0.y),rows=Math.max(2,Math.round(dn/19))/4;
  skin(pts,slate?IM.stone:IM.thatch,r0,(b1.x-a.x)/w,(b1.y-a.y)/w,(a.x-r0.x)/dn,(a.y-r0.y)/dn,1,null);c.save();c.beginPath();pts.forEach(p=>c.lineTo(p.x,p.y));c.closePath();c.clip();const P=c.createPattern(slate?IM.stone:IM.thatch,'repeat'),kx=slate?.13:.22,ky=slate?.12:dn/(512*rows);P.setTransform(new DOMMatrix([(b1.x-a.x)/w*kx,(b1.y-a.y)/w*kx,(a.x-r0.x)/dn*ky,(a.y-r0.y)/dn*ky,r0.x,r0.y]));c.fillStyle=P;c.fill();c.fillStyle=sh;c.fill();if(ST.roof){c.fillStyle=ST.roof;c.fill()}
  if(ST.snow){const dk=col===d1;c.fillStyle=dk?'#8fa5bccc':'#e4edf5e0';c.beginPath();c.moveTo(r0.x,r0.y);c.lineTo(r1.x,r1.y);const n=14;for(let i=n;i>=0;i--){const t=i/n,u=.12+rnd()*.13,g=(p,k)=>lerp(lerp(a[k],b1[k],t),lerp(r0[k],r1[k],t),u);c.lineTo(g(a,'x'),g(a,'y'))}c.closePath();c.fill()}
  const g=c.createLinearGradient(r0.x,r0.y,a.x,a.y);g.addColorStop(0,'#ffe9b822');g.addColorStop(.75,'#0000');g.addColorStop(1,'#0007');c.fillStyle=g;c.fill();c.restore();c.strokeStyle='#1c140e';c.lineWidth=3;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b1.x,b1.y);c.stroke()};
 if(along){const r0=q(X0,my,HR),r1=q(X1,my,HR);straw([q(X0,Y0,H0),q(X1,Y0,H0),r1,r0],d1,d2,slate?'#1c2a3c99':'#12131d7a');poly(c,[q(x1,y1,h),q(x1,y0,h),q(x1,my,HR-4)],'#5c5445','#33261c');skin([q(x1,y1,h),q(x1,y0,h),q(x1,my,HR-4)],IM.plaster,q(x1,y1,HR),.894,-.447,0,1,.24,'#1d1a2470');straw([q(X0,Y1,H0),q(X1,Y1,H0),r1,r0],c1,c2,slate?'#2b3d5466':b.tavern?'#6b30101f':'#12131d1f');c.strokeStyle='#33261c';c.lineWidth=4;c.beginPath();for(const p of[q(X1,Y1,H0),r1,q(X1,Y0,H0)])c.lineTo(p.x,p.y);c.stroke()}
 else{const r0=q(mx,Y1,HR),r1=q(mx,Y0,HR);straw([q(X0,Y1,H0),q(X0,Y0,H0),r1,r0],c1,c2,slate?'#2b3d5466':b.tavern?'#6b30101f':'#12131d1f');poly(c,[q(x0,y1,h),q(x1,y1,h),q(mx,y1,HR-4)],'#776d5a','#33261c');skin([q(x0,y1,h),q(x1,y1,h),q(mx,y1,HR-4)],IM.plaster,q(x0,y1,HR),.894,.447,0,1,.24,'#1d1a242e');straw([q(X1,Y1,H0),q(X1,Y0,H0),r1,r0],d1,d2,slate?'#1c2a3c99':'#12131d7a');c.strokeStyle='#33261c';c.lineWidth=4;c.beginPath();for(const p of[q(X0,Y1,H0),r0,q(X1,Y1,H0)])c.lineTo(p.x,p.y);c.stroke()}
 const ch=along?q(x0+b.w*.25,my,HR-6):q(mx,y0+b.d*.3,HR-6);if(b.lit&&!slate){c.drawImage(IM.stone,60,60,200,320,ch.x-7,ch.y-20,14,24);c.fillStyle='#0a0e1666';c.fillRect(ch.x,ch.y-20,7,24);c.drawImage(IM.stone,100,170,260,70,ch.x-9,ch.y-24,18,6);b.smoke={x:ch.x,y:ch.y-24}}
 b.im=c0;b.ox=ox;b.oy=oy;b.S=S;b.top=h+rh}
let ORDER=[];const FOLKT={};
function buildWorld(){paintGround();B.forEach(house);ORDER=order();for(const k in FOLKT)delete FOLKT[k];for(const t of new Set([TOWN.tint,TOWN.tint2]))if(t)FOLKT[t]=dye(t)}
const order=()=>{const rest=[...B],out=[];const behind=(a,b)=>(a.x+a.w<=b.x||a.y+a.d<=b.y)&&!(b.x+b.w<=a.x||b.y+b.d<=a.y);while(rest.length){let i=rest.findIndex(b=>!rest.some(a=>a!==b&&behind(a,b)));if(i<0)i=0;out.push(rest.splice(i,1)[0])}return out};
// index of the first house that should cover this spot, so people are painted just before it
function slot(o){const p=iso(o.x,o.y);for(let i=0;i<ORDER.length;i++){const b=ORDER[i];if(o.x>=b.x+b.w||o.y>=b.y+b.d)continue;const l=iso(b.x-.5,b.y+b.d+.5).x-20,r=iso(b.x+b.w+.5,b.y-.5).x+20;if(p.x>l&&p.x<r)return i}return ORDER.length}
function covers(b,o){if(o.x>=b.x+b.w||o.y>=b.y+b.d)return false;const p=iso(o.x,o.y),a=iso(b.x,b.y);return p.x>iso(b.x,b.y+b.d).x-18&&p.x<iso(b.x+b.w,b.y).x+18&&p.y>a.y-b.top-10}

/* ---------- people ---------- */
function man(c,o,k){const s=iso(o.x,o.y),f=iso(Math.cos(o.a),Math.sin(o.a)),back=f.y<-4,dir=f.x<0?-1:1,mv=k.mv,b=mv?Math.abs(Math.sin(o.walk))*2.4:0,sw=mv?Math.sin(o.walk)*2:0;c.save();c.translate(s.x,s.y);c.fillStyle='#0008';c.beginPath();c.ellipse(0,1,13,6,0,0,TAU);c.fill();if(k.lie){c.rotate(1.35*(k.lie));c.translate(-2,12)}c.scale(dir*1.42,1.42*(k.crouch?.86:1));c.translate(0,-b);if(k.al)c.globalAlpha=k.al;if(k.flash)c.filter='brightness(2)';
 c.fillStyle='#17130f';if(!k.lie){c.fillRect(-5+sw,-5+b,4,6);c.fillRect(1-sw,-5+b,4,6)}
 // cloak
 c.beginPath();c.moveTo(-4,-29);c.bezierCurveTo(-10,-24,-10-sw*.6,-9,-10-sw,-3);c.quadraticCurveTo(0,1,10-sw*.4,-3);c.bezierCurveTo(9,-12,9,-24,4,-29);c.closePath();c.fillStyle=k.coat;c.fill();c.fillStyle='#00000038';c.beginPath();c.moveTo(-4,-29);c.bezierCurveTo(-10,-24,-10-sw*.6,-9,-10-sw,-3);c.lineTo(-3,-2);c.bezierCurveTo(-4,-14,-4,-22,-1,-29);c.fill();c.strokeStyle=k.lira?'#a9c4dd':'#0a0d11aa';c.lineWidth=k.lira?1.3:1;c.stroke();
 if(k.guard){c.fillStyle='#a08a4a';c.fillRect(-7,-17,15,2.4)}else if(!k.lira&&!back){c.fillStyle='#d9c9a81f';c.fillRect(1,-27,4,23)}
 // head
 if(k.lira&&k.hood){c.fillStyle='#20252b';c.beginPath();c.moveTo(-7.5,-27);c.bezierCurveTo(-10,-40,-1,-46,4,-42);c.bezierCurveTo(9,-39,9,-31,6,-27);c.closePath();c.fill();if(!back){c.fillStyle='#0a0c10';c.beginPath();c.ellipse(3.4,-34,4,5.2,0,0,TAU);c.fill();c.fillStyle='#c79a80';c.beginPath();c.ellipse(4.2,-31.8,2.5,2.6,0,0,TAU);c.fill();c.strokeStyle='#7a2f20';c.lineWidth=1.6;c.beginPath();c.moveTo(.8,-33);c.quadraticCurveTo(-.2,-28,1.4,-24);c.stroke()}}
 else{c.fillStyle=back?k.hair:'#cfa184';c.beginPath();c.arc(1,-34,6,0,TAU);c.fill();c.fillStyle=k.hair;c.beginPath();if(back)c.arc(1,-34.6,6.4,0,TAU);else{c.arc(.2,-35.6,6.3,Math.PI*.85,TAU*.98);c.quadraticCurveTo(0,-36,-3,-29)}c.fill();if(k.long){c.beginPath();c.moveTo(-6.6,-36);c.quadraticCurveTo(-9.5,-27,-6,-20);c.lineTo(-1,-23);c.quadraticCurveTo(-4,-30,-1.5,-36);c.fill()}
  if(!back){c.fillStyle='#1c1512';c.fillRect(2.6,-34.6,1.5,1.7);c.fillRect(5.2,-34.6,1.4,1.7)}}
 if(k.guard){c.fillStyle='#8593a3';c.beginPath();c.arc(1,-36,6.8,Math.PI,0);c.fill();c.fillRect(-7.6,-36.6,17.4,2.2);c.strokeStyle='#4d3a27';c.lineWidth=2;c.beginPath();c.moveTo(11,2);c.lineTo(k.wind?4:12,-46);c.stroke();c.fillStyle='#aeb9c4';c.beginPath();c.moveTo(k.wind?1:9,-46);c.lineTo(k.wind?4:12,-56);c.lineTo(k.wind?8:16,-45);c.fill()}
 if(k.lira){c.strokeStyle='#6b4a2e';c.lineWidth=2.4;c.beginPath();c.moveTo(-9,-28);c.lineTo(-3,-14);c.stroke();c.strokeStyle='#9aa4ae';c.lineWidth=1.5;c.beginPath();c.arc(-9,-24,6,-2.4,.2);c.stroke();if(k.sw>0){c.strokeStyle='#e8f1ff';c.lineWidth=2.6;c.beginPath();c.arc(4,-18,19,-1.3+(.2-k.sw)*5,.1+(.2-k.sw)*5);c.stroke()}
  if(k.glow>.05&&!back){c.globalCompositeOperation='lighter';c.globalAlpha=k.glow;c.drawImage(BLUE,-9,-47,26,26);c.fillStyle='#e6f3ff';c.fillRect(2.4,-35,2,2);c.fillRect(5.4,-35,2,2);c.globalCompositeOperation='source-over'}}
 c.restore()}
/* ---------- Lira's painted sprites ----------
   lira.webp: 8 across, 184px cells. Frames 0-7 walk toward us, 8-15 walk away, 16 sneak, 17 sneak away,
   18 stab, 19 aim, 20 listen, 21 kneel. Hood down is the same again from frame 24. All face right; left is flipped.
   foot = where she stands, eye = her two eyes, both as parts of a cell. */
const LS={im:null,c:184,sz:78,foot:i=>i<8?[.52,.895]:i<16?[.48,.895]:i===16?[.49,.875]:i===17?[.49,.865]:i===18?[.44,.885]:i===19?[.5,.885]:i===20?[.485,.915]:[.53,.86],
 eye:{w:[.539,.189,.578,.187],16:[.594,.285,.641,.285],18:[.543,.262,.582,.262],19:[.504,.215,.543,.215]}};
{const i=new Image();i.onload=()=>LS.im=i;i.src=LIRA_SHEET}
function lira(c,o,k){if(!LS.im)return man(c,o,k);const s=iso(o.x,o.y),f=iso(Math.cos(o.a),Math.sin(o.a)),back=f.y<-3,dir=f.x<0?-1:1;let n,y=0;
 if(k.pose!==undefined)n=k.pose;else if(k.crouch){n=back?17:16;y=-Math.abs(Math.sin(o.walk*.9))*2.2}else{const t=k.mv?((o.walk/TAU*8|0)%8+8)%8:back?3:7;n=(back?8:0)+t}
 const [fx,fy]=LS.foot(n),z=LS.sz,g=n+(k.hood?0:24);c.save();c.translate(s.x,s.y);if(!k.al){c.fillStyle='#0009';c.beginPath();c.ellipse(0,1,15,6.6,0,0,TAU);c.fill()}else c.globalAlpha=k.al;c.translate(0,y);c.scale(dir,1);if(k.crouch&&k.mv)c.rotate(Math.sin(o.walk*.9)*.03);
 const put=()=>c.drawImage(LS.im,g%8*LS.c,(g/8|0)*LS.c,LS.c,LS.c,-fx*z,-fy*z,z,z);put();if(k.hurt||k.al){c.globalCompositeOperation='lighter';put();c.globalCompositeOperation='source-over'}
 const e=LS.eye[n<8?'w':n];if(k.glow>.05&&e){const b=n<8?-.0078*Math.abs(Math.sin(n*TAU/8)):0;for(const i of[0,2]){const x=(e[i]-fx)*z,q=(e[i+1]+b-fy)*z;c.globalAlpha=k.glow*.3;c.fillStyle='#2f86ff';c.beginPath();c.arc(x,q,2,0,TAU);c.fill();c.globalAlpha=k.glow;c.fillStyle='#3d9bff';c.beginPath();c.ellipse(x,q,1.25,1,0,0,TAU);c.fill();c.fillStyle='#e2f3ff';c.beginPath();c.arc(x,q,.7,0,TAU);c.fill()}}
 if(k.sw>0){c.globalAlpha=k.sw*4;c.strokeStyle='#eaf3ff';c.lineWidth=2.6;c.beginPath();c.arc(7,-30,26,-1.1+(.2-k.sw)*4,.1+(.2-k.sw)*4);c.stroke()}c.restore()}
function drawHouse(c,b,a){const p=iso(b.x,b.y);c.globalAlpha=a;c.drawImage(b.im,p.x-b.ox,p.y-b.oy,b.im.width/b.S,b.im.height/b.S);c.globalAlpha=1}
function wrap(c,t,w){const o=[];let l='';for(const k of t.split(' ')){if(l&&c.measureText(l+' '+k).width>w){o.push(l);l=k}else l=l?l+' '+k:k}o.push(l);return o}
const FONT="'Alegreya Sans',system-ui,sans-serif",drops=Array.from({length:150},()=>({x:R(),y:R(),s:.8+R()*.6}));
const initial=v=>v.n[0]==='O'&&v.n.startsWith('Old')?'C':v.n[0];
function tag(c,x,y,t,col,ink='#1a1410',r=11){c.fillStyle=col;c.beginPath();c.moveTo(x,y-r*1.25);c.lineTo(x+r*1.05,y);c.lineTo(x,y+r*1.25);c.lineTo(x-r*1.05,y);c.closePath();c.fill();c.fillStyle=ink;c.font=`700 13px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y+.5)}

/* props.webp: name -> x,y,w,h, trimmed. Draw one with its foot (fx,fy, parts of its box) on a spot in the village. */
function prop(c,n,o,k,fx,fy,flip,dy=0){const [x,y,w,h]=PROPS[n],s=iso(o.x,o.y);c.save();c.translate(s.x,s.y+dy);if(flip)c.scale(-1,1);c.drawImage(IM.props,x,y,w,h,-fx*w*k,-fy*h*k,w*k,h*k);c.restore()}
const shade=(c,o,w,h,a='#0007')=>{const s=iso(o.x,o.y);c.fillStyle=a;c.beginPath();c.ellipse(s.x,s.y+2,w,h,0,0,TAU);c.fill()};
/* New clothes for new towns. Each body has one main cloth: its hue range, least colour strength, and the hue it becomes in each tint.
   Heads are skipped, so hair and faces never change. Osric's coat is too close to skin to pick out, so his hands get gloves to match. */
const CLOTH={osric:[-60,120,0,[212,.42],[128,.4],[352,.45]],dorn:[-25,13,.56,[208,.75],[142,.6],[262,.5]],wren:[185,250,.08,[352,1.1],[42,1.1],[128,.8]],tobin:[44,120,.12,[24,1],[212,.9],[2,1]],maren:[185,250,.08,[132,.9],[345,1],[38,1.1]],sera:[52,150,.12,[312,.6],[212,.9],[18,1]],isolde:[-40,16,.3,[214,.8],[158,.6],[276,.6]],bram:[35,62,.4,[10,.9],[128,.42],[206,.42]],tamsin:[-50,1,.16,[204,.7],[42,.9],[132,.5]],gant:[-50,14,.22,[218,.8],[96,.5],[30,.35]],watch:[185,260,.1,[156,.6],[6,.9],[276,.6]],corwin:[-60,120,0,[212,.6],[30,1.1],[352,.5]],brenna:null};
function dye(t){const w=IM.folk.width,h=IM.folk.height;if(!w)return IM.folk;const c=mkC(w,h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(IM.folk,0,0);
 for(const body in FOLKS){const R0=CLOTH[body];if(!R0)continue;const [lo,hi,ms]=R0,[to,sat]=R0[2+t],mid=(lo+hi)/2,cells=new Set();(function walk(o){for(const k in o){const v=o[k];if(k==='sw'||k==='fx'||k==='fy')continue;if(typeof v==='number')cells.add(v);else walk(v)}})(FOLKS[body]);
  for(const n of cells){const X=n%12*184,Y=(n/12|0)*184,D=x.getImageData(X,Y,184,184),d=D.data;let top=0;for(let i=3;i<d.length;i+=4)if(d[i]>120){top=(i/4/184)|0;break}const neck=body==='corwin'?62:body==='watch'?48:top<60?top+36:0;
   for(let y=neck;y<184;y++)for(let i=y*736;i<y*736+736;i+=4){if(d[i+3]<8)continue;const r=d[i],g=d[i+1],b=d[i+2],M=Math.max(r,g,b),C=M-Math.min(r,g,b);if(!C)continue;let H=(M===r?((g-b)/C+6)%6:M===g?(b-r)/C+2:(r-g)/C+4)*60;if(H>hi+(360-hi+lo)/2)H-=360;const S=C/M,e=8,k=Math.min(1,Math.max(0,(H-lo+e)/e))*Math.min(1,Math.max(0,(hi+e-H)/e))*(ms?Math.min(1,Math.max(0,(S-ms+.08)/.08)):1);if(k<=0||(body!=='dorn'&&body!=='isolde'&&H>4&&H<38&&M>158&&S<.62&&S>.16))continue;
    const H2=((to+(H-mid)*.25)%360+360)%360,S2=Math.min(1,S*sat),f=q=>{const z=(q+H2/60)%6;return M-M*S2*Math.max(0,Math.min(z,4-z,1))};d[i]+=(f(5)-r)*k;d[i+1]+=(f(3)-g)*k;d[i+2]+=(f(1)-b)*k}
   x.putImageData(D,X,Y)}}
 return c}
/* folk.webp: 12 across, 184px cells. Walking is a body with two loose legs that swing from the hip; st is standing. */
function person(c,v,k){const id=v.body||(v.guard&&v.id!=='gant'?'watch':v.id),F=FOLKS[id],SH=FOLKT[v.tint]||IM.folk;if(!F||!IM.folk.width)return man(c,v,k);const s=iso(v.x,v.y),f=iso(Math.cos(v.a),Math.sin(v.a)),back=f.y<-3&&!!F.b,dir=f.x<0?-1:1,m=back?F.b:F.f,z=78,cell=i=>c.drawImage(SH,i%12*184,(i/12|0)*184,184,184,-m.fx*z,-m.fy*z,z,z);
 c.save();c.translate(s.x,s.y);if(!k.bare){c.fillStyle='#0009';c.beginPath();c.ellipse(0,1,k.lie?24:15,k.lie?10:6.6,0,0,TAU);c.fill()}if(k.kneel)c.scale(1,.8);if(k.lie){c.translate(-23,4);c.scale(1,.8);c.rotate(1.42)}else c.scale(dir,1);
 const paint=()=>{if(k.pose!==undefined)return cell(F[k.pose]);if(m.cy){c.translate(0,k.mv?-Math.abs(Math.sin(v.walk))*1.4:0);return cell(m.cy[k.mv?(v.walk/Math.PI|0)%2:1])}if(!k.mv&&m.st!==undefined)return cell(m.st);
  const p=k.mv?v.walk:Math.PI/2,u=k.lie?.35:(1-Math.cos(p))/2,hx=(.5-m.fx)*z,hy=(.586-m.fy)*z,sg=back?-1:1;for(const [n,a,l,y] of[['l',-m.sw*u,k.mv?Math.max(0,Math.sin(p)):0,sg*2*u],['r',m.sw*u,k.mv?Math.max(0,-Math.sin(p)):0,-sg*2*u]]){c.save();c.translate(hx,hy+y-2*l);c.rotate(a*Math.PI/180);c.translate(-hx,-hy);cell(m[n]);c.restore()}c.translate(0,k.mv?-Math.abs(Math.sin(p))*1.2:0);cell(m.b)};
 paint();if(k.flash){c.globalCompositeOperation='lighter';paint()}c.restore()}
/* ---------- a frame ---------- */
function draw(dt){const p=G.p,c=cx,land=W>H,base=land?clamp(H/620,.78,1.25):clamp(W/390,.92,1.15),z=base*(G.hood?1:.84);G.cam.z+=(z-G.cam.z)*Math.min(1,dt*4);const Z=G.cam.z,q=iso(p.x,p.y);G.cam.x+=(q.x+Math.cos(p.a)*10-G.cam.x)*Math.min(1,dt*6);G.cam.y+=(q.y-10-G.cam.y)*Math.min(1,dt*6);
 const sh=calmMotion?0:G.shake*14,CX=W/2-G.cam.x*Z+(R()-.5)*sh,CY=H*(land?.52:.5)-G.cam.y*Z+(R()-.5)*sh;G.vx=CX;G.vy=CY;const world=k=>k.setTransform(DPR*Z,0,0,DPR*Z,CX*DPR,CY*DPR);
 c.setTransform(DPR,0,0,DPR,0,0);c.fillStyle='#0a1119';c.fillRect(0,0,W,H);world(c);c.drawImage(GROUND,-GOX,-GOY);
 const vis=(o,m=120)=>{const s=iso(o.x,o.y),x=s.x*Z+CX,y=s.y*Z+CY;return x>-m&&y>-m&&x<W+m&&y<H+m+90};
 if(G.C.w==='snow')for(const q of G.prints){const s=iso(q.x,q.y),f=iso(Math.cos(q.a),Math.sin(q.a)),m=Math.hypot(f.x,f.y)||1;c.globalAlpha=Math.max(0,1-(G.t-q.t)/(META.up.felt?12:24))*.75;c.fillStyle='#3d5166';for(const k of[-1,1]){c.beginPath();c.ellipse(s.x-f.y/m*4*k+f.x/m*3*k,s.y+f.x/m*2.4*k,3.4,2,0,0,TAU);c.fill()}}c.globalAlpha=1;
 if(WATER&&!calmMotion){c.strokeStyle='#a9cbe0';c.lineWidth=1.4;for(let i=0;i<34;i++){const k=(G.t*.28+i*.37)%1,x=WATER[0]+.5+((i*7.7)%1)*(N-WATER[0]-.8)+((i*3)%7)*.25,y=(i*5.3+Math.floor(G.t*.28+i*.37)*3.1)%N;if(!inWater(x,y,.2))continue;const s=iso(x,y);c.globalAlpha=.34*Math.sin(k*Math.PI);c.beginPath();c.moveTo(s.x-12,s.y);c.quadraticCurveTo(s.x,s.y-4*k-1,s.x+12,s.y);c.stroke()}c.globalAlpha=1}
 if(!calmMotion&&!G.listen&&G.mix.rain>.05){c.strokeStyle='#cfe2f2';c.lineWidth=1;for(let i=0;i<26;i++){const t=G.t*1.5+i*.37,k=t%1,n=t|0,u=i<14?PUD[(i+n)%PUD.length]:null,a=(n*7.13+i*2.7)%TAU,x=u?u.x+Math.cos(a)*u.r*.6:p.x+Math.cos(a)*((n*3.7+i)%6),y=u?u.y+Math.sin(a)*u.r*.6:p.y+Math.sin(a)*((n*3.7+i)%6),s=iso(x,y);c.globalAlpha=(1-k)*(u?.5:.25)*G.mix.rain;c.beginPath();c.ellipse(s.x,s.y,1+k*(u?9:4),.5+k*(u?4.5:2),0,0,TAU);c.stroke()}c.globalAlpha=1}
 // things standing on the ground, sorted among the houses
 const L=[];const add=(o,f)=>{if(vis(o))L.push({s:slot(o),d:o.x+o.y,f})};
 add(WELL,()=>{shade(c,WELL,60,29);prop(c,'well',WELL,.4,.5,.68)});
 add(BELL,()=>{shade(c,BELL,30,13);prop(c,'bell',BELL,.29,.49,.79,0,0);if(G.alarm>22&&!calmMotion){const s=iso(BELL.x,BELL.y);c.strokeStyle='#ffd98a';c.lineWidth=2;for(const k of[0,.5]){const r=((G.t*1.6+k)%1);c.globalAlpha=1-r;c.beginPath();c.arc(s.x,s.y-38,14+r*26,0,TAU);c.stroke()}c.globalAlpha=1}});
 for(const h of HIDES){if(h.k==='hay')add(h,()=>{shade(c,h,38,15);prop(c,'hay',h,.31,.56,.76)});
  else if(h.k==='drift')add(h,()=>{const s=iso(h.x,h.y);shade(c,h,36,13);c.fillStyle='#b9c9d8';c.beginPath();c.ellipse(s.x,s.y-2,36,17,0,0,TAU);c.fill();c.fillStyle='#e8f0f7';c.beginPath();c.ellipse(s.x-3,s.y-9,29,15,0,0,TAU);c.fill();c.fillStyle='#f6fafd';c.beginPath();c.ellipse(s.x-8,s.y-14,15,7,-.2,0,TAU);c.fill()});
  else if(h.k==='drain'){const s=iso(h.x,h.y);c.fillStyle='#0b0e12';c.beginPath();c.ellipse(s.x,s.y,24,12,0,0,TAU);c.fill();c.strokeStyle='#646c74';c.lineWidth=3;c.stroke();for(let i=-2;i<3;i++){c.beginPath();c.moveTo(s.x+i*8-4,s.y-9+Math.abs(i)*2);c.lineTo(s.x+i*8+4,s.y+9-Math.abs(i)*2);c.stroke()}}}
 for(const d of DRESS)add(d,()=>{if(d.n==='barrels')shade(c,d,20,9);prop(c,d.n,d,d.k,.5,d.n==='reeds'?.86:.82,d.f)});
 for(const o of G.posts)add(o,()=>{shade(c,o,11,5);prop(c,'post',o,.235,.42,.98);if(!o.used){const s=iso(o.x,o.y);c.globalCompositeOperation='lighter';c.globalAlpha=.22+.12*Math.sin(G.t*3);c.drawImage(WARM,s.x-20,s.y-58,42,42);c.globalAlpha=1;c.globalCompositeOperation='source-over'}});
 for(const l of G.lamps)add(l,()=>{shade(c,l,9,4);prop(c,'lamp',l,.24,.23,.975);if(l.on){const s=iso(l.x,l.y);c.fillStyle='#ffd27a';poly(c,[{x:s.x+8,y:s.y-49},{x:s.x+18,y:s.y-49},{x:s.x+16,y:s.y-39},{x:s.x+10.5,y:s.y-39}],'#ffd27ae0')}});
 for(const e of EXITS){if(e.k==='north')add({x:e.x+.1,y:.35},()=>prop(c,'gate',{x:e.x+.1,y:.35},.5,.5,.72));else if(e.k==='south')add({x:e.x,y:N-.25},()=>prop(c,'wall',{x:e.x,y:N-.25},.42,.5,.66,1));else if(e.k==='east')add({x:N-.25,y:e.y},()=>prop(c,'wall',{x:N-.25,y:e.y},.42,.5,.66));
  else add({x:e.x+.9,y:e.y},()=>{const s=iso(e.x+1.1,e.y+.9),b=calmMotion?0:Math.sin(G.t*1.3)*2;c.save();c.translate(s.x,s.y+b);c.fillStyle='#0008';c.beginPath();c.ellipse(0,8,46,17,.42,0,TAU);c.fill();c.fillStyle='#4a3320';c.beginPath();c.moveTo(-42,-20);c.quadraticCurveTo(-26,14,8,20);c.quadraticCurveTo(36,26,46,18);c.quadraticCurveTo(30,-2,2,-14);c.quadraticCurveTo(-22,-24,-42,-20);c.fill();c.fillStyle='#22170f';c.beginPath();c.moveTo(-34,-17);c.quadraticCurveTo(-20,4,10,11);c.quadraticCurveTo(30,16,38,14);c.quadraticCurveTo(24,0,0,-10);c.quadraticCurveTo(-18,-18,-34,-17);c.fill();c.strokeStyle='#7d5a38';c.lineWidth=5;for(const [x,y] of[[-10,-7],[12,4]]){c.beginPath();c.moveTo(x-9,y+7);c.lineTo(x+9,y-6);c.stroke()}c.restore()})}
 for(const d of G.drops)add(d,()=>{const s=iso(d.x,d.y);c.strokeStyle='#efae55';c.lineWidth=2.5;c.beginPath();c.moveTo(s.x-7,s.y-3);c.lineTo(s.x+7,s.y+2);c.stroke()});
 for(const v of V())if(v.st!=='gone')add(v,()=>{const lie=v.st==='dead'||v.st==='down';if(lie){const s=iso(v.x,v.y);c.fillStyle='#4d1010aa';c.beginPath();c.ellipse(s.x,s.y+4,30,13,0,0,TAU);c.fill()}let pose;if(v.guard&&v.body!=='gant'&&v.id!=='gant'){if(v.stun>0)pose='daze';else if(v.st==='hunt'&&!v.mv)pose=v.wind?'up':v.cd>1.05?'hit':v.cd>.9?'end':'shout';else if(v.relight&&!v.mv)pose='lamp';else if(!v.mv&&iso(Math.cos(v.a),Math.sin(v.a)).y>=-3)pose='st'}person(c,v,{mv:v.mv,coat:v.coat,hair:v.hair,guard:v.guard,lie:lie?1:0,flash:v.flash>0,wind:v.wind,pose,kneel:v.st==='yield'})});
 for(const g of G.ghosts)add(g,()=>person(c,g,{mv:g.mv,bare:1}));
 for(const f of G.fx)if(f.ghost)add(f,()=>lira(c,{x:f.x,y:f.y,a:f.a,walk:1},{hood:G.hood,mv:1,al:Math.min(.55,f.l*1.8),coat:'#5f7fa8',hair:'#7a2f20',lira:1}));
 const mvg=Math.hypot(p.vx,p.vy)>.1,A0=G.act,pose=p.sw>0?18:p.shot>0?19:G.listen?20:G.kneel||(G.hold>0&&A0&&A0.h>1)||(G.pause&&!$('sheet').hidden&&$('cloak'))?21:undefined;
 add(p,()=>lira(c,p,{lira:1,mv:mvg||p.dash>0,hood:G.hood,coat:'#4b5663',hair:'#7d2f1f',long:1,glow:G.hood||pose===20?0:G.glow,crouch:(p.slow&&mvg)||!!G.drag,sw:p.sw,pose,hurt:p.hurt>.25}));
 L.sort((a,b)=>a.s-b.s||a.d-b.d);let k=0;const watch=[p,...V().filter(v=>alive(v)&&dist(v,p)<5)];
 for(let i=0;i<=ORDER.length;i++){while(k<L.length&&L[k].s===i)L[k++].f();const b=ORDER[i];if(!b)break;const me=covers(b,p);b.al=lerp(b.al??1,me?.22:watch.some((v,j)=>j&&covers(b,v)&&sees(v,p))?.42:1,Math.min(1,dt*8));const s=iso(b.x+b.w/2,b.y+b.d/2);if(Math.abs(s.x*Z+CX-W/2)<W/2+330&&Math.abs(s.y*Z+CY-H/2)<H/2+300)drawHouse(c,b,b.al)}
 // darkness, cut away by lamps and by how far Lira can see
 dk.setTransform(1,0,0,1,0,0);dk.globalCompositeOperation='source-over';dk.clearRect(0,0,DK.width,DK.height);dk.fillStyle=G.listen?'rgba(3,7,16,.93)':`rgba(${G.C.w==='clear'?'14,24,52':G.C.w==='snow'?'16,26,48':'6,13,28'},${(G.dark=lerp(G.dark||.68,{clear:.5,snow:.6,fog:.66,lull:.58}[G.w]||.68,Math.min(1,dt*.6)))-G.flash*.45})`;dk.fillRect(0,0,DK.width,DK.height);dk.setTransform(Z/3,0,0,Z/3,CX/3,CY/3);dk.globalCompositeOperation='destination-out';
 const hole=(o,r,a,up=0)=>{const s=iso(o.x,o.y),w=r*HW*1.42;dk.globalAlpha=a;dk.drawImage(HOLE,s.x-w,s.y-w*.55-up,w*2,w*1.1)};const dim=G.listen?.35:1;for(const l of G.lamps)if(l.on&&vis(l,300))hole(l,4.8,.95*dim,10);for(const b of B)if(b.lit)hole({x:b.dx,y:b.dy},2.4,.6*dim,10);
 G.eye=lerp(G.eye||5,G.listen?3:(G.hood?5.4:10)*({fog:.78,clear:1.2,lull:1.1}[G.w]||1),Math.min(1,dt*4));hole(p,G.eye,.92,10);for(const s of G.shots)if(s.hex)hole(s,2,.7);for(const mg of G.mages)if(mg.st==='fight'||mg.st==='down')hole(mg,3,.7);dk.globalAlpha=1;
 c.setTransform(DPR,0,0,DPR,0,0);c.drawImage(DK,0,0,W,H);world(c);
 // light
 c.globalCompositeOperation='lighter';const glow=(im,o,r,a,up=0)=>{const s=iso(o.x,o.y),w=r*HW;c.globalAlpha=a;c.drawImage(im,s.x-w,s.y-w*.55-up,w*2,w*1.1)};for(const l of G.lamps)if(l.on&&vis(l,260)){const f=calmMotion?1:1+.06*Math.sin(G.t*9+l.x*3)+.04*Math.sin(G.t*17+l.y);glow(WARM,l,4.6,.3*f*dim);const hid=B.reduce((m,b)=>covers(b,l)?Math.max(m,b.al??1):m,0);if(hid>.8)continue;const s=iso(l.x,l.y);c.globalAlpha=.8*dim*(1-hid);c.drawImage(WARM,s.x-11,s.y-68,48,48)}
 for(const b of B)if(b.lit&&b.al>.5){const o=iso(b.x,b.y);c.globalAlpha=.5*dim;for(const w of b.win)c.drawImage(WARM,o.x+w.x-26,o.y+w.y-26,52,52)}
 for(const s of G.shots)if(s.hex){const HG=s.hex===2?VIOLET:GREEN;glow(HG,s,1.6,.8,20);const a=iso(s.x,s.y);c.globalAlpha=1;c.drawImage(HG,a.x-14,a.y-34,28,28)}for(const g of G.ghosts)if(g.wind)glow(VIOLET,g,1.6,.7,22);for(const mg of G.mages){if(mg.st==='fight'&&mg.wind)glow(mg.type==='illusion'?VIOLET:GREEN,mg,1.6,.8,22);if(mg.ch>0||mg.st==='down')glow(GREEN,mg,2,.45+.2*Math.sin(G.t*8),10)}if(!G.hood&&G.glow>.1)glow(BLUE,p,1.3,.07*G.glow,40);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 for(const s of G.shots)if(!s.hex){const a=iso(s.x,s.y),v=iso(s.vx,s.vy),m=Math.hypot(v.x,v.y);c.strokeStyle='#ffe2ae';c.lineWidth=2.5;c.beginPath();c.moveTo(a.x,a.y-20);c.lineTo(a.x-v.x/m*18,a.y-20-v.y/m*18);c.stroke()}
 for(const f of G.fx)if(!f.ghost){const s=iso(f.x,f.y);c.globalAlpha=Math.min(1,f.l*2.5);c.fillStyle=f.c;c.beginPath();c.arc(s.x,s.y-f.z,f.r,0,TAU);c.fill()}c.globalAlpha=1;
 tells(c);
 // sight cones: only people who matter now, and exactly as far as they could notice her
 if(!G.listen){const r=G.sr||3,near=V().filter(v=>awake(v)&&!friend(v)&&['calm','curious','hunt'].includes(v.st)&&(dist(v,p)<r+2.4||v.m>.05)).sort((a,b)=>b.m-a.m||dist(a,p)-dist(b,p)).slice(0,4);
  for(const v of near){const o=iso(v.x,v.y),hot=v.st==='hunt'?1:v.m,g=c.createRadialGradient(o.x,o.y,4,o.x,o.y,r*HW*1.2),col=easy(v)?'150,185,215':hot>.6?'235,92,62':hot>.05||v.st==='curious'?'239,174,85':'150,185,215';g.addColorStop(0,`rgba(${col},.42)`);g.addColorStop(1,`rgba(${col},.1)`);c.beginPath();c.moveTo(o.x,o.y);for(let i=0;i<=20;i++){const a=v.a-HALF+HALF*2*i/20;let e=r;for(let t=.3;t<r;t+=.25)if(solid(v.x+Math.cos(a)*t,v.y+Math.sin(a)*t,-.05,true)&&!(Math.hypot(v.x+Math.cos(a)*t-WELL.x,v.y+Math.sin(a)*t-WELL.y)<WELL.r)){e=t;break}const s=iso(v.x+Math.cos(a)*e,v.y+Math.sin(a)*e);c.lineTo(s.x,s.y)}c.closePath();c.fillStyle=g;c.fill();c.strokeStyle=`rgba(${col},.55)`;c.lineWidth=1.4;c.stroke()}}
 else{const s=iso(p.x,p.y);c.strokeStyle='#a4ccff66';c.lineWidth=2;c.setLineDash([6,8]);c.beginPath();c.ellipse(s.x,s.y,G.ear*HW*1.414,G.ear*HH*1.414,0,0,TAU);c.stroke();c.setLineDash([])}
 for(const r of G.rip){const s=iso(r.x,r.y);c.globalAlpha=r.l;c.strokeStyle=r.c;c.lineWidth=2.5;for(const e of[1,.55]){const k=(1-r.l)*34*e+5;c.beginPath();c.ellipse(s.x,s.y,k,k/2,0,0,TAU);c.stroke()}}c.globalAlpha=1;
 // rain, over the world and under the markings
 c.setTransform(DPR,0,0,DPR,0,0);sky(c,dt);if(!G.listen&&G.mix.rain>.02){c.globalAlpha=G.mix.rain;c.strokeStyle='#b7cde52e';c.lineWidth=1.1;c.beginPath();for(const d of drops){if(!calmMotion){d.y+=dt*1.5*d.s;d.x-=dt*.12}if(d.y>1){d.y=-.05;d.x=R()*1.15}const x=d.x*W,y=d.y*H;c.moveTo(x,y);c.lineTo(x-4,y+20*d.s)}c.stroke();c.globalAlpha=1}
 if(G.flash>.02){c.fillStyle=`rgba(205,225,255,${G.flash*(calmMotion?.08:.25)})`;c.fillRect(0,0,W,H)}
 marks(c,Z,CX,CY)}
/* Some habits can be seen before Lira has put a name to them. Anyone who truly has the habit shows it, guilty or not. */
function tells(c){const fx=G.sign.habit.fx,p=G.p;if(!fx||G.listen||!signOK('habit'))return;for(const v of G.sus){if(!v.truth.habit||!['calm','curious'].includes(v.st))continue;const d=dist(v,p);if(d>(G.hood?6.5:9.5)||!sees(v,p))continue;const s=iso(v.x,v.y),t=calmMotion?v.x:G.t,A=clamp((G.hood?6.5:9.5)-d,0,1);c.save();c.globalCompositeOperation='lighter';
 if(fx==='dry'){c.strokeStyle='#cfe6ff';c.lineWidth=1.3;for(let i=0;i<7;i++){const k=(t*1.7+i*.31)%1,sd=i%2?1:-1,x=sd*(3+k*k*24),y=-84+k*64;c.globalAlpha=A*.65*Math.sin(k*Math.PI);c.beginPath();c.moveTo(s.x+x,s.y+y);c.lineTo(s.x+x+sd*(1+k*5),s.y+y+7-k*2);c.stroke()}}
 else if(fx==='steam'){for(let i=0;i<5;i++){const k=(t*.55+i*.2)%1;c.globalAlpha=A*.4*Math.sin(k*Math.PI);c.fillStyle='#dfe9f2';c.beginPath();c.arc(s.x+Math.sin(i*2.4+t)*9,s.y-48-k*34,3+k*7,0,TAU);c.fill()}}
 else if(fx==='spark'){const k=(t*.6+v.x)%1;if(k<.28){c.globalAlpha=A*(1-k*3);c.strokeStyle='#9fd2ff';c.lineWidth=1.5;const x=s.x+(iso(Math.cos(v.a),Math.sin(v.a)).x<0?-15:15),y=s.y-32;for(let i=0;i<3;i++){c.beginPath();c.moveTo(x,y);const a=i*2.1+Math.floor(t*14);c.lineTo(x+Math.cos(a)*5,y+Math.sin(a)*5);c.lineTo(x+Math.cos(a+.6)*10,y+Math.sin(a+.6)*10);c.stroke()}c.drawImage(BLUE,x-9,y-9,18,18)}}
 else if(fx==='trace'){c.strokeStyle='#8fc4ff';c.lineWidth=1.4;const x=s.x+(iso(Math.cos(v.a),Math.sin(v.a)).x<0?-19:19),y=s.y-36,k=(t*.45)%1;c.globalAlpha=A*.55*Math.sin(k*Math.PI);c.beginPath();c.arc(x,y,6,-1.5,-1.5+TAU*Math.min(1,k*1.8));c.stroke();if(k>.5){c.beginPath();c.moveTo(x-8,y+8);c.lineTo(x-8+(k-.5)*32,y-8+(k-.5)*0);c.stroke()}}
 else if(fx==='frost'){for(const q of v.tr||[]){const o=iso(q.x,q.y),k=1-(G.t-q.t)/5;c.globalAlpha=A*Math.max(0,k)*.42;c.fillStyle='#cfeaff';c.beginPath();c.ellipse(o.x,o.y,7,3.4,0,0,TAU);c.fill()}}
 else if(fx==='flame'){for(const l of G.lamps)if(l.on&&dist(l,v)<4){const o=iso(l.x,l.y),x=o.x+13,y=o.y-44,dx=s.x-x,m=Math.hypot(dx,s.y-30-y)||1,n=clamp((4-dist(l,v))/2,0,1);c.globalAlpha=A*Math.min(1,n*1.6);c.strokeStyle='#ffb347';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx/m*14,y-9,x+dx/m*(30+Math.sin(t*9)*4),y+(s.y-30-y)/m*20-4);c.stroke()}}
 else if(fx==='shadow'){c.globalCompositeOperation='source-over';const f=iso(Math.cos(v.a),Math.sin(v.a)),m=Math.hypot(f.x,f.y)||1,k=v.mv?17:17*Math.max(0,1-((t*.5+v.y)%1)*3);c.globalAlpha=A*.6;c.fillStyle='#02050a';c.beginPath();c.ellipse(s.x-f.x/m*k,s.y+1-f.y/m*k,15,6,0,0,TAU);c.fill();c.beginPath();c.ellipse(s.x-f.x/m*(k+15),s.y+1-f.y/m*(k+8),9,4.5,0,0,TAU);c.fill()}
 c.restore()}}
/* fog, snow and moonlight, drawn over the world and under the markings */
const MIST=Array.from({length:9},(_,i)=>({x:R(),y:R(),s:.7+R()*.8,v:.012+R()*.02})),HAZE=soft(168,186,200);
function sky(c,dt){const X=G.mix;if(G.listen)return;if(X.fog>.02){for(const m of MIST){if(!calmMotion){m.x+=dt*m.v;if(m.x>1.5)m.x=-.5}const z=Math.max(W,H)*m.s*.7;c.globalAlpha=.17*X.fog;c.drawImage(HAZE,m.x*W-z/2,m.y*H-z*.32,z,z*.64)}c.globalAlpha=X.fog;const g=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.22,W/2,H/2,Math.max(W,H)*.62);g.addColorStop(0,'rgba(140,160,176,0)');g.addColorStop(1,'rgba(128,148,164,.4)');c.fillStyle=g;c.fillRect(0,0,W,H);c.globalAlpha=1}
 if(X.snow>.02){c.fillStyle='#f2f7fb';for(const d of drops){if(!calmMotion){d.y+=dt*.16*d.s;d.x+=Math.sin(G.t*.8+d.s*20)*dt*.03}if(d.y>1){d.y=-.03;d.x=R()}c.globalAlpha=(.35+.4*(d.s-.8))*X.snow;c.beginPath();c.arc(d.x*W,d.y*H,d.s*1.7,0,TAU);c.fill()}c.globalAlpha=1}
 const m=Math.max(X.clear||0,(X.lull||0)*.55);if(m>.02){c.globalAlpha=m;const g=c.createLinearGradient(W,0,0,H);g.addColorStop(0,'rgba(150,180,235,.13)');g.addColorStop(.6,'rgba(150,180,235,0)');c.fillStyle=g;c.fillRect(0,0,W,H);c.globalAlpha=1}}
/* ---------- labels, always upright and the same size ---------- */
function marks(c,Z,CX,CY){const p=G.p,placed=[],at=(o,up)=>{const s=iso(o.x,o.y);return{x:s.x*Z+CX,y:(s.y-up)*Z+CY}},mt=(H>480?$('tip').hidden?150:222:70),mb=M.touch?(H>480?222:120):90,ml=26,mr=26,edge=(o,t,col,ink)=>{const s=at(o,30);if(s.x>14&&s.x<W-14&&s.y>70&&s.y<H-40)return false;let x=clamp(s.x,ml,W-mr),y=clamp(s.y,mt,H-mb);for(let i=0;i<8&&placed.some(q=>Math.hypot(q[0]-x,q[1]-y)<27);i++){if(x<=ml+1||x>=W-mr-1){y-=29;if(y<mt)y=H-mb}else x+=x>W/2?-28:28}placed.push([x,y]);tag(c,x,y,t,col,ink,12);return true};
 const talks=[],c1=caught(),busy=V().some(v=>['fight','flee','down','yield'].includes(v.st))||G.med;
 for(const v of V()){if(v.st==='gone')continue;const s=at(v,77),d=dist(v,p);
  if(v.sus&&!v.spared&&!cleared(v)&&['calm','curious'].includes(v.st)&&!busy){if(!c1||c1===v||G.mages.length>1){const col=c1===v?'#d9583a':'#efae55',ink=c1===v?'#fff':'#1a1410';if(!edge(v,initial(v),col,ink)){tag(c,s.x,s.y,initial(v),col,ink)}}}
  if(['fight','flee','down','yield'].includes(v.st)){const y=v.st==='yield',k=y?'#a4ccff':'#d9583a',q=y?'#14202c':'#fff',t=y?'?':'!';if(!edge(v,t,k,q))tag(c,s.x,s.y,t,k,q)}
  if(alive(v)&&d<5.5&&!G.listen){const n=at(v,-14);c.font=`700 14px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=3.5;c.strokeStyle='#070c14d9';c.strokeText(v.n,n.x,n.y);c.fillStyle=friend(v)?'#a4ccff':v.guard?'#ffc3ae':v.sus&&cleared(v)?'#9fdcc0':'#e6e4dc';c.fillText(v.n,n.x,n.y)}
  if(v.st==='fight'){const w=54;c.fillStyle='#000a';c.fillRect(s.x-w/2,s.y-26,w,6);c.fillStyle='#5fd488';c.fillRect(s.x-w/2,s.y-26,w*v.hp/v.max,6)}
  if(v.st==='down'){c.lineWidth=5;c.strokeStyle='#0009';c.beginPath();c.arc(s.x,s.y,20,0,TAU);c.stroke();c.strokeStyle='#5fd488';c.beginPath();c.arc(s.x,s.y,20,-TAU/4,-TAU/4+TAU*(1-v.dT/v.dT0));c.stroke()}
  const ring=(f,col,x,y,r=17)=>{c.lineWidth=4;c.strokeStyle='#0008';c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();c.strokeStyle=col;c.beginPath();c.arc(x,y,r,-TAU/4,-TAU/4+TAU*clamp(f,0,1));c.stroke()};
  if(v.sus&&['calm','curious'].includes(v.st)){const pr=G.listen?v.pr.voice:v.obs?v.pr.habit:0;if(pr>.02&&v.known[G.listen?'voice':'habit']===undefined)ring(pr,'#a4ccff',s.x,s.y,19)}
  if(['calm','curious','hunt'].includes(v.st)&&(v.m>.04||v.st==='hunt')){const f=v.st==='hunt'?1:v.m,x=s.x+(v.sus&&!cleared(v)?28:0),y=s.y,col=f>.6?'#f0694a':'#efae55';c.fillStyle='#0c1420e6';c.beginPath();c.arc(x,y,13,0,TAU);c.fill();ring(f,col,x,y,13);c.fillStyle=col;c.beginPath();c.ellipse(x,y,7,4,0,0,TAU);c.fill();c.fillStyle='#0c1420';c.beginPath();c.arc(x,y,2.2,0,TAU);c.fill()}
  if(v.spT>0&&d<10)talks.push(()=>{c.font=`italic 16px 'IM Fell English',Georgia,serif`;const t=wrap(c,v.sp,170),w=Math.max(...t.map(k=>c.measureText(k).width))+18,h=t.length*18+10,x=clamp(s.x,w/2+6,W-w/2-6),y=clamp(s.y-26-h,$('tip').hidden?mt-20:mt-16,H);c.fillStyle='#0c1420e0';c.beginPath();c.roundRect(x-w/2,y,w,h,8);c.fill();c.fillStyle='#efe6d2';c.textAlign='center';c.textBaseline='middle';t.forEach((k,i)=>c.fillText(k,x,y+14+i*18))})}
 // doors of homes still worth searching
 if(!busy&&(!c1||G.mages.length>1))for(const v of G.sus)if(v.known.keep===undefined&&!cleared(v)&&alive(v)&&!v.going){const o={x:v.home.dx,y:v.home.dy};if(dist(o,p)<11){const s=at(o,20);if(s.x>60&&s.x<W-60){c.font=`700 14px ${FONT}`;const t=v.n+'’s door',w=c.measureText(t).width+16;c.fillStyle='#efae55e6';c.beginPath();c.roundRect(s.x-w/2,s.y-11,w,22,5);c.fill();c.fillStyle='#1a1410';c.textAlign='center';c.textBaseline='middle';c.fillText(t,s.x,s.y+.5)}}}
 talks.forEach(f=>f());
 for(const g of G.ghosts){const s=at(g,77),n=at(g,-15);tag(c,s.x,s.y,'!','#d9583a','#fff');c.fillStyle='#000a';c.fillRect(s.x-27,s.y-26,54,6);c.fillStyle='#5fd488';c.fillRect(s.x-27,s.y-26,54*g.own.hp/g.own.max,6);if(dist(g,p)<5.5){c.font=`700 14px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=3.5;c.strokeStyle='#070c14d9';c.strokeText(g.n,n.x,n.y);c.fillStyle='#e6e4dc';c.fillText(g.n,n.x,n.y)}}
 if(G.med){const e=[...EXITS].sort((a,b)=>dist(a,p)-dist(b,p))[0];if(!edge(e,'➜','#a4ccff')){const s=at(e,50);tag(c,s.x,s.y,'➜','#a4ccff')}}
 if(G.mage.st==='dead'&&!G.med&&!G.mage.looted){const s=at(G.mage,30);if(!edge(G.mage,'✦','#efae55'))tag(c,s.x,s.y,'✦','#efae55')}
 if(V().some(v=>v.st==='flee')){if(!edge(BELL,'♪','#e6e4dc')){const s=at(BELL,76);tag(c,s.x,s.y,'♪','#e6e4dc')}}
 for(const t of G.txt){const s=at(t,70+(1.5-t.l)*24);c.globalAlpha=Math.min(1,t.l*2);c.font=`700 16px ${FONT}`;c.textAlign='center';c.lineWidth=4;c.strokeStyle='#070c14';c.strokeText(t.t,s.x,s.y);c.fillStyle=t.c;c.fillText(t.t,s.x,s.y);c.globalAlpha=1}
 if(G.aim&&!G.med||M.desk&&G.aim){const s=at(G.aim.o,G.aim.o.on!==undefined?40:28),fight=G.aim.o.st;if(fight||M.desk||dist(G.aim.o,p)<6){c.strokeStyle='#e6e4dc99';c.lineWidth=2;const r=17;for(let i=0;i<4;i++){c.beginPath();c.arc(s.x,s.y,r,i*TAU/4+.35,i*TAU/4+1.2);c.stroke()}}}}

/* ================= menus, journal and ledger ================= */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* A menu can open while a finger is still down on a game button. Nothing in it reacts until that finger lifts and a new press starts inside the menu. */
let fresh=false;
function sheet(html,btns,foot){if(G)G.pause=true;I.reset();fresh=false;const P=$('paper'),bt=(b,i)=>`<button class="b ${b.c||''}" data-i="${i}" ${b.off?'disabled':''}>${esc(b.t)}${b.s?`<small>${esc(b.s)}</small>`:''}</button>`;P.innerHTML=html+(foot?'<div class="ft">':'')+btns.map(bt).join('')+(foot?'</div>':'');P.scrollTop=0;$('sheet').hidden=false;P.onclick=e=>{const k=e.target.closest('[data-i]');if(!k||(!fresh&&e.detail>0))return;const b=btns[k.dataset.i];if(!b.keep)shut();b.f&&b.f()}}
$('sheet').addEventListener('pointerdown',()=>{fresh=true},true);
function shut(){$('sheet').hidden=true;$('paper').onclick=null;if(G)G.pause=false;last=0}
function witMenu(v){const c=G.mages.some(m=>m.st==='dead'||m.looted),elf=v.saw==='elf';const hush=(s)=>{v.quiet=1;v.saw=null;v.hush=s;v.st='calm';v.path=null;v.m=0;v.wait=0};
 sheet(`<h2>${esc(v.n)}, the ${esc(v.job)}</h2><p>${elf?'You have them by the collar. They can’t stop staring at your eyes.':'They saw you kill. They’re shaking hard enough to rattle.'}</p>`,[
  ...(c&&!v.guard?[{t:'Blame the dead mage',s:'“That was its magic you saw.” Every witness believes it, and the village grows more afraid.',f(){META.fear++;for(const w of V())if(w.st==='flee'||w.saw){if(w.st!=='gone'){w.quiet=1;w.saw=null;w.st='calm';w.path=null;speak(w,'The mage... it was the mage.')}}G.coolB=0;line('frame')}}]:[]),
  {t:'Pay them, 6 gold',s:`You have ${META.gold}. Paid people mostly stay quiet.`,off:META.gold<6,f(){META.gold-=6;G.bribes+=6;hush(elf?.15:0);SND.coin();speak(v,'Saw nothing. Never do.');G.coolB=0;line('bribe')}},
  {t:'Threaten them',s:'Free. Frightened people talk about half the time.',f(){hush(elf?.5:0);SND.blade();speak(v,'I won’t! I swear I won’t!');G.coolB=0;line('threat')}},
  {t:'Kill them',s:'Silent forever. A 15 gold fine, and it’s on you.',c:'red',f(){v.hp=1;v.quiet=0;SND.blade();harm(v,999,'blade')}}])}
/* Friends. One favour each a night. */
function talk(v){const ally=v.mind==='ally',open=G.sus.filter(s=>alive(s)&&!cleared(s)&&!sure(s)),know=()=>{const s=shuf(open).find(s=>CAT.some(c=>s.known[c]===undefined));if(!s)return speak(v,'Nothing you don’t already know.');v.asked=1;reveal(s,pick(CAT.filter(c=>s.known[c]===undefined)),v.n)};
 if(ally&&G.hood)return sheet(`<h2>${v.n}</h2><p>“${MIND.ally.hood}”</p><p>She’ll only talk to your face${isWet(G.w)&&!G.dry?', and your face glows in the wet. You could wait for a dry spell, or step under the eaves':''}.</p>`,[{t:'Lower your hood',f(){toggleHood()}},{t:'Not here',c:'lt'}]);
 sheet(`<h2>${v.n}</h2><p>${ally?'She checks the street, then steps in close. “Quick, love. What do you need?” She’ll risk one favour a night.':'He doesn’t look up from his cane. “I hear things. I’m old. People forget I’m there.”'}</p>`,[
  {t:ally?'“Who’s been acting strange?”':'Buy him a drink, 3 gold',s:'Learn one sign about one suspect.',off:!open.length||(!ally&&META.gold<3),f(){if(!ally){META.gold-=3;SND.coin()}know()}},
  ...(ally?[{t:'“Send the watch the wrong way.”',s:'Every guard goes to look on the far side of the village.',f(){v.asked=1;G.alarm=0;const far=[...LAMPS].map(l=>({x:l[0],y:l[1]})).sort((a,b)=>dist(b,G.p)-dist(a,G.p))[0];for(const g of V())if(g.guard&&awake(g)&&g.saw!=='elf'){g.st='calm';g.m=0;curious(g,far,16);g.lure=1}speak(v,'WATCH! She went that way!',3.4);tip(`${v.n} sent the watch running. You have a little while.`,4)}}]:[]),
  {t:'Nothing. Stay safe.',c:'lt'}])}
/* Talking to anyone. In lantern light they'll see what she did to her ears, and ask. */
function chat(v){v.st==='curious'&&calm(v);v.met=G.t+80;v.m=0;v.nod=Math.max(v.nod||0,2);v.hiT=G.t+40;G.p.a=Math.atan2(v.y-G.p.y,v.x-G.p.x);
 if(v.mind){v.talked=1;META.known[v.id]=1;SND.clue(1);float(v,v.mind==='ally'?'A friend':'Doesn’t care','#a4ccff');return sheet(`<h2>${v.n}</h2><p>${v.mind==='ally'?'She looks at your ears, then at the empty street, then at you. “My gran danced with one of your lot,” she says, very quietly. “Best week of her life. Ask me anything, love.”':`He looks at your ears for a while. “Elf?” You say nothing. “Hm,” says ${v.n}. “I had a goat like that.” And that seems to be the end of it.`}</p><p><b>${v.mind==='ally'?'She':'He'} won’t report you, whatever the weather.</b></p>`,[{t:'Go on',f(){talk(v)}},{t:'Another time',c:'lt'}])}
 if(!v.earT&&lightAt(G.p)>.42){v.earT=1;return askEars(v)}chat2(v)}
function askEars(v){const S=META.story&&META.story.town===META.town?META.story:null;
 const doubt=t=>{v.wary=1;v.talked=1;G.ears++;SND.clue(0);sheet(`<h2>${v.n}</h2><p>${t}</p><p><b>It isn’t proof of anything.</b> But they’ll watch you more closely tonight${G.ears>1?', and people are starting to compare notes':''}.</p>`,[{t:'Walk away'}])};
 sheet(`<h2>${v.n}</h2><p>The lantern’s on your face, and ${v.guard?'he is':'they’re'} looking past it. “What happened to your ears?”</p>`,[...EARS.map(([t,k,ok],i)=>({t,c:'lt',f(){if(S&&S.i!==i)return doubt(`“Funny,” ${v.guard?'he says':'they say'}. “${S.who} told me it was ${EARS[S.i][1].replace(/^[AT]/,c=>c.toLowerCase())}.”`);if(!S)META.story={town:META.town,i,who:v.n};SND.clue(1);chat2(v,ok)}})),{t:'Pull up your hood and say nothing',c:'lt',f(){G.hood=true;doubt('You feel them looking until you’re round the corner.')}}])}
function chat2(v,lead){v.talked=1;const L=lead?`<p>${lead}</p>`:'',bye={t:'“Good night.”',c:'lt'},open=G.sus.filter(s=>s!==v&&alive(s)&&!cleared(s)&&!sure(s)&&CAT.some(c=>s.known[c]===undefined));
 if(v.guard)return sheet(`<h2>${v.n}</h2>${L}<p>${pick(CHAT.guard)}</p>`,[bye]);
 if(!v.sus)return sheet(`<h2>${v.n}</h2>${L}<p>${pick(CHAT.folk)}</p>`,[{t:'“Anyone here strike you as odd?”',s:'Learn one sign about one suspect.',off:!open.length,f(){const s=pick(open);reveal(s,pick(CAT.filter(c=>s.known[c]===undefined)),v.n)}},bye]);
 for(const c of['voice','habit'])if(v.known[c]===undefined&&signOK(c))v.pr[c]=Math.max(v.pr[c],.7);
 const c=caught()===v&&v.mage;sheet(`<h2>${v.n}</h2>${L}<p>${pick(CHAT.sus)}</p>`,[{t:'“Walk with me a minute?”',s:'They’ll follow you for a little while.',f(){v.fol=G.t+24;v.path=null;speak(v,pick(['Aye, all right.','Go on, then. Not far.']));tip(`${v.n} is following you. Don’t get rained on.`,4)}},...(c?[{t:'“I know what you are.”',s:'Hear them out, and maybe let them go.',f(){mercy(v)}}]:[]),{t:'Just stand and talk',s:'You’re close enough to hear and see a lot.',c:'lt'}])}
/* Mercy. Nothing here costs her anything until Viren picks the medallion up. */
function mercy(v){const T=CRAFT[v.type],was=v.st,ends=()=>{if(was==='down')v.dT=Math.max(v.dT,2.5)};v.shown=1;
 sheet(`<h2>${v.n}</h2><p>${pick(T.plea)}</p><p>They won’t give up the medallion. It’s bound to them. You have <b>${META.fakes||'no'} dud${META.fakes===1?'':'s'}</b>, cold brass that looks right until somebody holds it.</p>`,[
  {t:'“Run. I’ll tell them you’re dead.”',s:META.fakes?'Give Viren a dud. You get paid, if he believes you.':'You need a dud medallion for this. The quartermaster’s boy sells them.',off:!META.fakes,f(){thanks(v,1)}},
  {t:'“Run. I never found you.”',s:'No medallion, no pay. Viren has nothing to doubt.',c:'lt',f(){thanks(v,0)}},
  {t:'Say nothing',s:was==='down'?'The wound is still closing.':'Step back.',c:'lt',f:ends}])}
function thanks(v,dud){const T=CRAFT[v.type],had=META.boon[T.boon];letGo(v,dud);sheet(`<h2>${v.n} goes</h2><p>${T.go}</p><p><b>${had?'You already carry one of these. You keep both.':T.b}</b></p><p>Their real name was ${v.real}. You try not to remember it.</p>`,[{t:G.med?'Get out of here':'Back to the hunt'}])}
/* Viren holds each dud up to the light */
function weigh(done){const L=[...G.fakes],next=()=>{const v=L.shift();if(!v)return done();const k=pick(['cold','how','name']),Q=VIREN[k];let right,wrong;
  if(k==='cold'){right=Q.a[G.C.w];wrong=[...shuf(Object.keys(Q.a).filter(w=>!G.had[w]&&!(w==='clear'&&G.had.lull))).slice(0,1).map(w=>Q.a[w]),...shuf(['“I kept it in my glove, next to my skin.”','“It sat by the fire while I ate.”'])].slice(0,2)}else if(k==='how'){right=G.rang?Q.a.bell:Q.a.quiet;wrong=[G.rang?Q.a.quiet:Q.a.bell,Q.a.fire]}else{right=`“${v.n}.”`;wrong=shuf(G.sus.filter(s=>s!==v)).slice(0,2).map(s=>`“${s.n}.”`)}
  const say=ok=>{const kind=META.owed;META.owed=0;META.doubt+=(ok?1:2)-(kind?1:0);SND.clue(ok);sheet(`<h2>${ok?'“Hm.”':'“Is that so.”'}</h2><p>${ok?'Viren puts the medallion in the drawer with the others. He leaves the drawer open.':'Viren puts the medallion down very gently, in the middle of the desk, where you can both see it.'}${kind?' Then he looks at the bottle you brought him, and lets part of it go.':''}</p><p class="wx"><b>Viren’s doubt</b><span>${pips(META.doubt)}</span></p>`,[{t:'Say nothing else',f:next}])};
  sheet(`<h2>The dud</h2><p>${Q.q}</p>`,shuf([[right,1],[wrong[0],0],[wrong[1],0]]).map(([t,ok])=>({t,c:'lt',f(){say(ok)}})))};next()}
const pips=n=>`<span class="pips">${[0,1,2,3,4].map(i=>`<i class="${i<n?'on':''}"></i>`).join('')}</span>`;
function rumour(q){sheet(`<h2>Pin a rumour</h2><p>A scrap of paper, a shaky hand, a promise of coin ${esc(q.n)}. Who should find it?</p>`,[...G.sus.filter(v=>['calm','curious'].includes(v.st)&&!cleared(v)&&!v.quiet).map(v=>({t:v.n,s:'They’ll go there and wait a while, alone.',f(){q.used=1;v.st='curious';v.q={...q.to};v.cT=18;v.lure=1;v.path=null;speak(v,'Coin? For me?')}})),{t:'Leave it',c:'lt'}])}
function leave(){if(G.med){line('out');return endNight()}if(paid())return sheet(`<h2>Leave with half the job done?</h2><p>You have one medallion. The other mage is still in ${TOWN.name}, and Viren only pays for what you bring him.</p>`,[{t:'Stay and finish it'},{t:'Take what you have',c:'lt',f(){endNight()}}]);sheet('<h2>Leave without the medallion?</h2><p>No proof, no pay, and the dues are still owed.</p>',[{t:'Stay and finish it'},{t:'Walk away',c:'lt',f(){endNight('empty')}}])}
/* Feel for the medallion: hold, slide, and let go where the cloth is warm */
/* one painted cloak, two grey layers (cloth, trim), dyed differently for every mage */
const DYE={cloth:[[74,92,120],[122,52,44],[70,98,72],[112,84,56],[88,66,104],[62,104,108],[138,108,58],[84,88,96],[116,62,82],[58,68,92],[104,110,72],[146,126,100],[70,58,54],[134,82,50]],
 trim:[[214,170,92],[204,190,160],[150,70,52],[86,120,146],[112,136,84],[142,104,150],[78,72,70],[196,120,62],[96,150,146],[176,90,106]],used:[]},
HIDE=[[.303,.655,'Deep in a pocket.'],[.71,.655,'Deep in a pocket.'],[.235,.43,'Stitched under a patch.'],[.2,.76,'Stitched under a patch.'],[.73,.39,'Stitched under a patch.'],[.5,.2,'Tucked inside the collar.'],[.5,.075,'Sewn into the hood.'],[.17,.85,'Sewn into the hem.'],[.5,.93,'Sewn into the hem.'],[.83,.85,'Sewn into the hem.'],[.4,.56,'Under the embroidery.'],[.598,.56,'Under the embroidery.'],[.5,.4,'Sewn into the lining.'],[.34,.31,'Under the shoulder cape.'],[.665,.31,'Under the shoulder cape.']];
function dyePair(){const all=[];DYE.cloth.forEach((a,i)=>DYE.trim.forEach((b,j)=>{if(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])>75)all.push([i,j])}));let o=all.filter(q=>!DYE.used.some(u=>u[0]===q[0]&&u[1]===q[1]));if(!o.length){DYE.used=[];o=all}const last=DYE.used[DYE.used.length-1],n=last?o.filter(q=>q[0]!==last[0]&&q[1]!==last[1]):o,q=(n.length?n:o)[R()*(n.length||o.length)|0];DYE.used.push(q);return q}
function dyedCloak(q){const S=680,mk=()=>{const k=document.createElement('canvas');k.width=k.height=S;return k},out=mk(),o=out.getContext('2d'),im=IM.cloak;[DYE.cloth[q[0]],DYE.trim[q[1]]].forEach((rgb,i)=>{const t=mk(),x=t.getContext('2d'),put=()=>x.drawImage(im,i*im.width/2,0,im.width/2,im.height,0,0,S,S);put();x.globalCompositeOperation='multiply';x.fillStyle=`rgb(${rgb.map(n=>Math.min(255,n*1.25|0))})`;x.fillRect(0,0,S,S);x.globalCompositeOperation='destination-in';put();o.drawImage(t,0,0)});return out}
function cloakHand(c,x,y){const im=IM.hand,H=.36,W=H*im.width/im.height;c.drawImage(im,x-W*.545,y-H*.36,W,H)}
function search(v){if(!v.mage){v.looted=1;const n=1+(R()*4|0);G.pocket+=n;META.gold+=n;SND.coin();float(v,`+${n} gold`,'#efae55');bark('No warmth. Nothing. Just a person.',3);return}
 const T=v.hide||(v.hide=(([x,y,w])=>({x:x+(R()-.5)*.03,y:y+(R()-.5)*.03,w}))(pick(HIDE)));v.dyed=v.dyed||dyePair();let tries=0,h=null;
 sheet(`<h2>Feel for the warmth</h2><p id="wm">Hold and slide your hand over the cloak. Let go where it’s warmest.</p><canvas id="cloak" width="680" height="680"></canvas>`,[{t:'Leave the body',c:'lt'}]);
 const S=680,k=$('cloak'),c=k.getContext('2d'),art=dyedCloak(v.dyed),gl=document.createElement('canvas');gl.width=gl.height=S;const q=gl.getContext('2d');
 const paint=()=>{const bg=c.createRadialGradient(S/2,S*.55,60,S/2,S*.55,S*.72);bg.addColorStop(0,'#2b323a');bg.addColorStop(1,'#12171c');c.fillStyle=bg;c.fillRect(0,0,S,S);c.save();c.shadowColor='#000b';c.shadowBlur=22;c.shadowOffsetY=9;c.drawImage(art,0,0);c.restore();if(!h){k.style.transform='';return}
  const w=clamp(1-Math.hypot(h.x-T.x,h.y-T.y)/.5,0,1),W=w*w,X=h.x*S,Y=h.y*S,rad=S*(.13+w*.2),
  // the light is multiplied by the cloth itself, so it shows through the weave and the folds
  light=(a,b)=>{q.globalCompositeOperation='source-over';q.clearRect(0,0,S,S);const g=q.createRadialGradient(X,Y,0,X,Y,rad);g.addColorStop(0,a);g.addColorStop(.45,b);g.addColorStop(1,'rgba(0,0,0,1)');q.fillStyle=g;q.fillRect(0,0,S,S);q.globalCompositeOperation='multiply';q.drawImage(IM.cloak,0,0,IM.cloak.width/2,IM.cloak.height,0,0,S,S);q.globalCompositeOperation='destination-in';q.drawImage(art,0,0)};
  light(`rgb(255,${165-w*30|0},64)`,'rgb(170,62,14)');c.save();c.globalAlpha=W;c.globalCompositeOperation='multiply';{const g=c.createRadialGradient(X,Y,0,X,Y,rad);g.addColorStop(0,'rgb(255,150,50)');g.addColorStop(.5,'rgb(255,185,105)');g.addColorStop(1,'#fff');c.fillStyle=g;c.fillRect(0,0,S,S)}c.globalCompositeOperation='lighter';c.drawImage(gl,0,0);if(w>.7){c.globalAlpha=(w-.7)*1.7;c.drawImage(gl,0,0)}c.restore();
  c.save();c.scale(S,S);c.shadowColor='#000a';c.shadowBlur=10;c.shadowOffsetY=5;cloakHand(c,h.x,h.y);c.restore();k.style.transform=w>.82&&!calmMotion?`translate(${Math.sin(performance.now()/22)*1.5}px)`:''};
 const mv=e=>{const r=k.getBoundingClientRect();h={x:clamp((e.clientX-r.left)/r.width,.05,.95),y:clamp((e.clientY-r.top)/r.height-.04,.05,.95)};paint()};k.onpointerdown=e=>{e.preventDefault();try{k.setPointerCapture(e.pointerId)}catch(_){}mv(e)};k.onpointermove=e=>{if(h)mv(e)};
 k.onpointerup=k.onpointercancel=()=>{if(!h)return;const d=Math.hypot(h.x-T.x,h.y-T.y);h=null;tries++;SND.blade();if(d<.09||tries>4){v.looted=1;G.got.push(v.real);tally();shut();SND.clue(1);G.coolB=0;line('med',3);tip(`${T.w} The medallion reads “${v.real}”. ${G.med?'Now get out.':'One more to find.'}`,5)}else{$('wm').textContent=d<.2?'Close. The lining here is almost warm.':'Cold wool. Try again.';paint()}};paint()}
function journal(){$('jn').classList.remove('new');const S=G.sign;const cell=(v,c)=>v.known[c]===undefined?'<span style="opacity:.35">?</span>':v.known[c]?'<span class="m y">✓</span>':'<span class="m n">✗</span>';
 const notes=G.sus.flatMap(v=>CAT.filter(c=>v.clue[c]).map(c=>`<p style="font-size:16px;margin-bottom:6px"><b>${v.n}.</b> ${v.clue[c]}</p>`)).join('');
 sheet(`<h2>The writ</h2><p>${G.mages.length>1?'There are two mages here, and both show all three signs.':'The mage shows all three signs.'} Anyone who fails even one is innocent.</p><table class="grid"><tr><th></th>${CAT.map(c=>`<th>${S[c].t}</th>`).join('')}</tr>${G.sus.map(v=>`<tr class="${cleared(v)?'out':''}"><td><b>${v.n}</b><small>${cleared(v)?'cleared':v.job}</small></td>${CAT.map(c=>`<td>${cell(v,c)}</td>`).join('')}</tr>`).join('')}<tr><td><small>How to learn it</small></td>${CAT.map(c=>`<td><small>${HOW[c]}</small></td>`).join('')}</tr></table>${notes}${Object.keys(META.known||{}).length?`<p style="font-size:16px;margin-bottom:6px"><b>Won’t report you:</b> ${FOLK.filter(f=>META.known[f.id]).map(f=>f.n).join(', ')}.</p>`:''}<p style="font-size:16px;opacity:.8">Purse: ${META.gold} gold. Whispers about you: ${META.whispers} of 3. Viren’s doubt: ${META.doubt} of 5. Duds: ${META.fakes}.${META.kit.grease?' Goose grease: one pot.':''}${Object.keys(META.boon).length?'<br>Gifts: '+Object.values(CRAFT).filter(c=>META.boon[c.boon]).map(c=>c.b.replace(/\.$/,'').toLowerCase()).join('; ')+'.':''}<br>${WX[G.w].n}. ${WX[G.w].d}${META.story&&META.story.town===META.town?`<br>You told ${META.story.who} something about your ears. Try to remember what.`:''}</p>`,[{t:'Back to the hunt'}],1)}
function pauseMenu(){sheet(`<h2>Paused</h2><p>${M.desk?'<b>WASD</b> move, <b>Shift</b> sneak, <b>E</b> act (hold for some), <b>Q</b> listen, <b>Space</b> dash, <b>click</b> or <b>F</b> shoot, <b>H</b> hood, <b>J</b> journal.':'Left side moves, and a light push sneaks. Tap your portrait for the hood.'}</p><p><b>Hood up</b>, people notice you slowly, but you see and hear less. <b>Hood down</b>, your eyes glow in rain, fog and snow. When it’s dry you’re only a woman out late, and you can hold <b>Talk</b> near anyone.</p><p><b>Dash</b> is faster than any human. Don’t let anyone see it.</p><p><b>Mages heal.</b> Once one falls, finish them quickly, or hold <b>Spare</b> and let them go.</p>`,[{t:'Resume'},{t:SND.mute?'Turn sound on':'Turn sound off',c:'lt',keep:1,f(){SND.toggle();pauseMenu()}},{t:'Restart this night',c:'lt',f(){META=JSON.parse(SNAP);begin()}},{t:'Quit to title',c:'lt',f(){toTitle()}}])}

let SNAP='';const KEY='unwitnessed-lira',KEY2='unwitnessed-towns';
const save=()=>{try{localStorage.setItem(KEY,SNAP);localStorage.setItem(KEY2,Math.max(META.town||0,best()))}catch(_){}},best=()=>{try{return clamp(+localStorage.getItem(KEY2)||0,0,TOWNS.length-1)}catch(_){return 0}},load=()=>{try{const m=JSON.parse(localStorage.getItem(KEY));m.town=m.town||0;return(m.town||m.night)&&TOWNS[m.town]&&TOWNS[m.town].hunts[m.night]?m:null}catch(_){return null}},wipe=()=>{try{localStorage.removeItem(KEY)}catch(_){}};
const allyFor=t=>{const f=TOWNS[t].folk,id=k=>f[k].id||f[k][0];return pick([id(0),id(2)])};
const tidy=()=>{META.known=META.known||{};META.boon=META.boon||{};META.kit=META.kit||{};META.up=META.up||{};META.fear=META.fear||0;META.doubt=META.doubt||0;META.fakes=META.fakes??1};
function begin(){tidy();META.spared=META.spared||0;if(META.boon.balm)META.up.salve=1;META.town=META.town||0;if(META.town!==CUR)return arrive();const ids=FOLK.map(f=>f.id);if(!ids.includes(META.ally))META.ally=allyFor(META.town);SNAP=JSON.stringify(META);save();newNight();$('title').hidden=true;$('hud').hidden=false;LIRA.dock($('pic'));$('jn').classList.remove('new');$('tip').hidden=true;SND.hush(false);
 const C=G.C,two=C.mages>1;sheet(`<p class="wx"><b>${TOWN.name}, hunt ${META.night+1} of ${TOWN.hunts.length}</b><span>${two?'Double hunt':`${C.pay} gold`}</span></p><h2>${C.t}</h2><p>${C.i}</p><p><b>${two?'Both mages show':'The mage shows'} three signs:</b></p><p>${CAT.map(c=>`${G.sign[c].t}. <span style="opacity:.7">${HOW[c]}.</span>`).join('<br>')}</p><p>${G.sus.length} suspects: ${G.sus.map(v=>v.n).join(', ')}. ${two?'Two of them have':'Only one has'} all three signs.</p><p><b>Known craft:</b> ${C.ty.map(t=>CRAFT[t].k).join(' The other: ')}</p><p><b>${WX[C.w].n}.</b> ${WX[C.w].d}</p>${paidFor()}${C.run?'<p><b>Time matters.</b> The mage will make a run for it after about five minutes.</p>':''}${two?`<p><b>${C.pay} gold for each medallion.</b> When one mage dies, the other will run.</p>`:''}`,[{t:'Go in'}],1)}
const paidFor=()=>{const L=[];if(G.word)L.push(`The gossip has already crossed off ${G.word}.`);if(G.keg)L.push(`${G.keg} is asleep beside an empty keg, so that’s one watchman fewer.`);if(META.kit.grease)L.push('The goose grease is in your pocket.');return L.length?`<p><b>Money well spent.</b> ${L.join(' ')}</p>`:''};
/* the road between towns, shown while the next one is being painted */
const road=n=>`<ol class="road">${TOWNS.map((t,i)=>`<li class="${i<n?'done':i===n?'here':''}"><b>${t.name}</b><small>${i>n&&i>best()?'Not yet':t.sub+'. '+t.hunts.length+' hunts.'}</small></li>`).join('')}</ol>`;
function arrive(){const n=META.town;$('title').hidden=true;sheet(`<h2>On the road to ${TOWNS[n].name}</h2>${road(n)}`,[]);setTimeout(()=>{setTown(n);setTimeout(begin,n||META.night?700:60)},60)}
const fresh0=t=>({night:0,town:t||0,gold:12+(t||0)*14,whispers:0,fear:0,dead:[],up:{},kills:0,inno:0,known:{},fakes:1,doubt:0,spared:0,boon:{},kit:{}});
function start(m){META=m||fresh0();SND.start();begin()}
function toTitle(){G=null;$('hud').hidden=true;$('sheet').hidden=true;const t=$('title');t.hidden=false;LIRA.dock($('tface'));const m=load(),b=best();$('tb').innerHTML=`${m?`<button class="go" id="g2">Continue in ${TOWNS[m.town].name}, hunt ${m.night+1}</button>`:''}<button class="go ${m?'alt':''}" id="g1">${m?'New hunt':'Take the writ'}</button>${b?'<button class="go alt" id="g3">Choose a town</button>':''}`;$('g1').onclick=()=>{wipe();start()};if(m)$('g2').onclick=()=>{META=m;tidy();SND.start();$('title').hidden=true;ready('Take the writ',1)};if(b)$('g3').onclick=()=>sheet('<h2>Choose a town</h2><p>You’ll start fresh there, with a little more gold for the harder places.</p>',[...TOWNS.slice(0,b+1).map((t,i)=>({t:t.name,s:`${t.sub}. ${t.hunts.length} hunts.`,f(){start(fresh0(i))}})),{t:'Back',c:'lt'}]);SND.tense(0)}

function endNight(why){if(G.ended)return;if(why!=='watch'&&why!=='mage'&&G.fakes.length&&!G.weighed){G.over=true;SND.hush(false);return weigh(()=>{G.weighed=1;endNight(why)})}G.ended=true;G.over=true;SND.hush(false);SND.tense(0);
 if(why==='watch'||why==='mage'){SND.bell();return setTimeout(()=>sheet(`<h2>${why==='mage'?'Burned':'Taken'}</h2><p>${why==='mage'?'Green fire, then mud, then nothing. In the morning somebody finds a cloak and a crossbow, and wonders aloud what the bow is worth.':'The watch ties you to the well and pulls back your hood. Just a woman with bad ears. Then the wet comes in again, and for a moment nobody speaks. Somebody goes to fetch the Enclave.'}</p>`,[{t:'Try the night again',f(){META=JSON.parse(SNAP);begin()}},{t:'Quit to title',c:'lt',f:toTitle}]),900)}
 const C=G.C,p=G.p,rows=[];let d=0;const row=(t,n)=>{rows.push([t,n]);d+=n};
 const names=[...G.got,...G.fakes.map(v=>v.real)],n=names.length,free=G.mages.filter(m=>m.spared&&!G.fakes.includes(m)),fled=G.mages.filter(m=>m.fled).length;if(n){for(const m of names)row(n>1?`Bounty, ${m}`:'Bounty, in Enclave notes',C.pay);row('Exchange fee, a quarter',-Math.floor(C.pay*n/4))}else row('No medallion',0);row('Enclave dues',-DUES);const lost=p.max-p.bolts;if(lost)row(`${lost} lost bolt${lost>1?'s':''}`,-lost*2);if(G.inno)row(`Fine, ${G.inno} innocent${G.inno>1?'s':''} killed`,-15*G.inno);META.gold+=d;
 const loose=V().filter(v=>v.saw==='elf'&&v.st!=='dead'),talk=V().filter(v=>v.hush&&v.st!=='dead'&&R()<v.hush);META.whispers+=loose.length+talk.length+(G.ears>1?1:0);const w=META.whispers,T=TOWN.name;
 const gone=G.mages.filter(m=>names.includes(m.real)).map(m=>m.n).join(' and ');
 let story=loose.length?`By noon ${loose.map(v=>v.n).join(' and ')} ${loose.length>1?'are':'is'} telling anyone who’ll buy a drink about the woman with lantern eyes.`:talk.length?`${talk[0].n} kept your secret for nearly six hours.`:n&&!G.inno&&!G.rang?`${gone} ${n>1?'have':'has'} gone, people say. Moved on in the night. Nobody saw a thing.`:G.inno?'They bury their dead and don’t ask the Enclave who did it. They know who the Enclave sends.':`${T} bars its doors and says it was mages. It’s always mages.`;
 if(G.ears>1)story+=' Two people in the tavern work out that the stranger told them different stories about her ears.';
 if(fled)story+=` ${fled>1?'Both mages':n?'The other mage':'The mage'} got clean away.`;
 if(G.mages.some(m=>m.spared)){story=story.replace(/^.*bars its doors.*$/,'');const s=G.mages.filter(m=>m.spared).map(m=>m.n).join(' and ');story+=` Somewhere on the road, ${s} ${G.mages.filter(m=>m.spared).length>1?'are':'is'} still walking.`}
 if(G.got.length&&!G.fakes.length&&META.doubt>0)META.doubt--;
 if(n)story+=` Viren turns the medallion${n>1?'s':''} over twice. “${names.join('. ')}. ${G.rang||loose.length?'And so very loudly done.':'And so quietly done.'}”`;
 const lastHere=META.night>=TOWN.hunts.length-1,last=lastHere&&META.town>=TOWNS.length-1,poor=META.gold<0,known=w>=3,dbt=META.doubt>=5;let after='';
 if(dbt)after='<p><b>Cold brass.</b> Viren opens the drawer. Every dud you ever gave him is lined up inside, and he’s had time to polish them. “They’re all very well made,” he says. “Stay where you are, please.”</p>';else if(known)after='<p><b>Too many whispers.</b> Viren doesn’t open the ledger. He opens the yard door, and stands beside it, and listens to the rain. “Walk with me, Hunter Dell,” he says. “Leave the hood.”</p>';else if(poor)after='<p><b>You can’t cover your dues.</b> The Enclave has a barracks for Hunters in debt. The door locks from the outside.</p>';
 else if(last)after=META.spared>META.kills?`<p><b>${META.spared} mages walked away from you.</b> You take the long road out of Marrowgate, in the rain, with your hood down for once. There’s a cart waiting at the third milestone. You know every face on it. “We didn’t know if you’d come,” one of them says, and moves over.</p>`:META.spared?`<p><b>${META.kills} dead, and ${META.spared} let go.</b> You’ve stopped pretending the second number makes up for the first. But some nights, far off, you see a green candle in a window, and nobody’s hunting it. You pull your hood low, and you run.</p>`:!n?'<p><b>The archmage still walks.</b> Viren hands the writ to another Hunter while you’re standing there. You’re alive, and nobody knows. Some nights that’s the job.</p>':META.inno?`<p><b>${META.kills} mages, four towns, and you’re still standing.</b> The purse is heavier. So is the count of people who did nothing but walk home at the wrong time: ${META.inno}. You pull your hood low and don’t look at your reflection in the puddles.</p>`:`<p><b>${META.kills} mages, four towns, ${w?'and barely a whisper':'and not one witness'}.</b> You pull your hood low and count the steps until the Enclave is out of sight. Then you run, as fast as you actually can.</p>`;
 else if(lastHere)after=`<p><b>${T} is finished.</b> ${TOWN.out}</p>`;
 const end=dbt||known||poor||last,bad=dbt||known||poor,fled2=bad&&META.up.horse;if(end)after+=wayOut(bad,n);if(end)wipe();
 const table=`<table class="sum">${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]>0?'+':r[1]<0?'−':''}${Math.abs(r[1])}</td></tr>`).join('')}<tr class="tot"><td>Your purse</td><td id="pg">${META.gold} gold</td></tr><tr><td>Whispers about you</td><td>${w} of 3</td></tr>${META.doubt||META.spared?`<tr><td>Viren’s doubt</td><td>${pips(META.doubt)}</td></tr>`:''}</table>`;
 if(end)return sheet(`<h2>${fled2?'Gone':dbt?'Found out':known?'Unmasked':poor?'In debt':'The hunt is over'}</h2><p>${story}</p>${table}${after}`,[...(bad?[{t:'Try the night again',f(){META=JSON.parse(SNAP);begin()}}]:[]),{t:'Start a new hunt',c:bad?'lt':'',f(){start()}},{t:'Quit to title',c:'lt',f:toTitle}]);
 const T2=lastHere?TOWNS[META.town+1].name:'';if(lastHere){META.town++;META.night=0;META.dead=[];META.known={};META.fear=0;META.ally=allyFor(META.town);META.whispers=Math.floor(META.whispers/2);META.doubt=Math.max(0,META.doubt-1)}else META.night++;SNAP=JSON.stringify(META);save();const nx=lastHere?`Travel to ${T2}`:'Take the next writ';
 const ledger=()=>sheet(`<h2>${n?'Paid, more or less':'Nothing to show for it'}</h2><p>${story}</p>${table}${after}`,[{t:'Visit the quartermaster',s:`${META.gold} gold to spend`,c:'lt',f(){shop(nx)}},{t:nx,f:begin}],1);
 ledger()}
/* ================= the quartermaster =================
   k: key. p: price. t, s: what it's called and what it does. from: the first town that sells it.
   kind: 'hunt' is used up, 'keep' is hers for the run, 'way' is the road out and is bought in order. */
const STORE=[
 {k:'word',kind:'hunt',p:10,t:'The clerk’s gossip',s:'One innocent suspect, crossed off before you go in.',from:1},
 {k:'grease',kind:'hunt',p:9,t:'Goose grease',s:'Hood down in rain or snow, your eyes stay dark for forty seconds. No use in fog. Smells of goose.',from:1},
 {k:'keg',kind:'hunt',p:14,t:'A keg for the watch',s:'One watchman sleeps through the next hunt.',from:1},
 {k:'salve',kind:'hunt',p:5,t:'A pot of salve',s:'Heals you once when you’re badly hurt. Keeps until you need it.'},
 {k:'dud',kind:'hunt',p:8,t:'A dud medallion',s:'Cold brass, sold by the quartermaster’s boy. For the ones you let go.'},
 {k:'gift',kind:'hunt',p:12,t:'A bottle for Viren',s:'He won’t thank you, but he’ll doubt you one less.'},
 {k:'picks',kind:'keep',p:7,t:'Good lockpicks',s:'Search homes twice as fast.'},
 {k:'boots',kind:'keep',p:8,t:'Soft boots',s:'Running makes half the noise.'},
 {k:'bow',kind:'keep',p:10,t:'A better crossbow',s:'Carry four bolts, not three.'},
 {k:'dagger',kind:'keep',p:12,t:'A longer dagger',s:'Better reach and deeper cuts.'},
 {k:'cloak',kind:'keep',p:14,t:'A soot-black cloak',s:'People have to be closer to notice you.'},
 {k:'vial',kind:'keep',p:14,t:'Nettle draught',s:'Your breath comes back half again as fast.',from:1},
 {k:'saw',kind:'keep',p:16,t:'A bone saw',s:'Fallen mages take longer to heal.',from:1},
 {k:'mail',kind:'keep',p:20,t:'A mail shirt',s:'Every hit hurts a quarter less.',from:1},
 {k:'wick',kind:'keep',p:18,t:'Salt for the wicks',s:'Lanterns you snuff stay out. The watch will still come and swear at them.',from:1},
 {k:'felt',kind:'keep',p:22,t:'Felt overshoes',s:'Quieter than soft boots, and snow forgets your tracks twice as fast.',from:2},
 {k:'letter',kind:'keep',p:28,t:'A captain’s letter',s:'Once a hunt, the first watchman to catch you reads it and lets you go. Not if he’s seen your eyes, or blood.',from:3},
 {k:'brick',kind:'way',p:25,t:'A loose brick',s:'Coin behind a wall that isn’t yours. Enough for a month of being nobody.',from:1},
 {k:'papers',kind:'way',p:45,t:'Papers for nobody',s:'A plain name, a decent stamp, and nothing written under “ears”.',from:1},
 {k:'horse',kind:'way',p:75,t:'A horse at the third milestone',s:'Paid for, fed, and bad-tempered. If it all goes wrong, you won’t be there when it does.',from:1}];
const DUES=20;
/* What the road out is worth on the last page. With the horse waiting, a bad ending isn't the end of her. */
function wayOut(bad,n){const u=META.up,L=[],cart=META.spared>META.kills;if(!u.brick||(bad&&!u.horse))return'';
 if(bad)return`<p><b>But you’ve been leaving for months.</b> You ask for a moment to fetch your gloves. There’s a back stair, a wall with a loose brick in it, and a very fast walk that turns into something no human could do. At the third milestone the horse bites you. By the time anyone thinks to look under your name, you’re using another one.</p>`;
 L.push(cart?'The coin from behind the loose brick goes into the common pot.':'You stop once, at a wall, for a loose brick and what’s behind it.');
 if(u.papers)L.push(cart?'At the toll gate a clerk reads your papers twice, then looks past you at the cart. “All with you?” They are.':'At the toll gate a clerk reads your papers twice and your face once. “Nobody in particular,” he says, and stamps them.');
 if(u.horse)L.push(cart?'Your horse goes in front. It bites two people before the first bend, and after that everyone gets along.':'At the third milestone the horse bites you. You’ve never been so glad to see anyone.');
 return`<p><b>${n?'':'It was still your last night. '}You’d planned ${u.horse?'for this':u.papers?'for some of this':'for a little of this'}.</b> ${L.join(' ')}</p>`}
/* The store buys nothing on one tap: the price has to be pressed twice, and leaving is a separate button in a separate bar.
   Anything that would leave her short of the dues says so before the second press. */
function shop(nx,sure2){const u=META.up,kit=META.kit,T=STORE.filter(q=>(q.from||0)<=META.town),way=STORE.filter(q=>q.kind==='way'),
 has=q=>q.k==='dud'?0:q.k==='gift'?!META.doubt&&META.owed:q.kind==='hunt'&&q.k!=='salve'?kit[q.k]:u[q.k],
 note=q=>q.k==='dud'?`${q.s} You have ${META.fakes}.`:q.k==='gift'&&!META.doubt?'He doesn’t doubt you yet. Give it early, and your next dud counts one less.':q.k==='keg'?(onWatch()>2?`The next writ has ${['','','','three','four','five'][onWatch()]} watchmen. One of them sleeps through it.`:'Only two on the next writ, and they don’t drink together.'):q.s,
 item=q=>{const own=has(q),off=q.k==='keg'&&onWatch()<3&&!own,ask=sure2===q.k,left=META.gold-q.p,low=ask&&left<DUES;return`<div class="it ${own?'own':''}"><div><b>${q.t}</b><small>${low?`<b>That leaves you ${left}, and dues are ${DUES}.</b> Come back with no medallion and you’re in debt.`:note(q)}</small></div><button data-k="${q.k}" ${own||off||META.gold<q.p?'disabled':''} class="${ask?'ask':''}">${own?(q.k==='gift'?'Given':q.kind==='hunt'?'Packed':'Yours'):ask?'Buy it?':q.p+' gold'}</button></div>`},
 hunt=T.filter(q=>q.kind==='hunt'),keep=T.filter(q=>q.kind==='keep'),buy=keep.filter(q=>!u[q.k]),mine=keep.filter(q=>u[q.k]),step=way.filter(q=>u[q.k]),nxt=way.find(q=>!u[q.k]&&(q.from||0)<=META.town),low=META.gold<DUES;
 sheet(`<h2>The quartermaster</h2><p>“No refunds. No credit. No touching.”</p><div class="purse ${low?'low':''}"><b>${META.gold} gold</b><span>${low?`Dues are ${DUES}. Don’t come back empty.`:`Next dues: ${DUES}`}</span></div>
 ${buy.length?`<h3 class="sec">To keep</h3>${buy.map(item).join('')}`:''}<h3 class="sec">Good for one use</h3>${hunt.map(item).join('')}
 ${nxt||step.length?`<h3 class="sec">For the day you leave<small>${step.length?`You have ${['the brick','the brick and the papers','the brick, the papers and the horse. That’s everything but the day itself'][step.length-1]}.`:'None of it helps on a hunt. He doesn’t ask what it’s for.'}</small></h3>${nxt?item(nxt):''}`:''}
 ${mine.length?`<details class="sec" ${shop.open?'open':''}><summary>Already yours (${mine.length})</summary>${mine.map(q=>`<div class="it"><div><b>${q.t}</b><small>${q.s}</small></div></div>`).join('')}</details>`:''}`,[{t:'Done here',f(){ready(nx)}}],1);
 const P=$('paper'),go=P.onclick,redo=k=>{const y=P.scrollTop;shop(nx,k);P.scrollTop=y;fresh=true},D=P.querySelector('details');if(D)D.ontoggle=()=>{shop.open=D.open};
 P.onclick=ev=>{const b=ev.target.closest('[data-k]');if(!b){if(sure2&&!ev.target.closest('[data-i]')&&!ev.target.closest('summary'))return redo();return go(ev)}if(!fresh&&ev.detail>0)return;const q=STORE.find(q=>q.k===b.dataset.k);if(b.disabled||has(q)||META.gold<q.p)return;if(sure2!==q.k)return redo(q.k);
  META.gold-=q.p;if(q.k==='dud')META.fakes++;else if(q.k==='gift'){if(META.doubt)META.doubt--;else META.owed=1}else if(q.kind==='hunt'&&q.k!=='salve')kit[q.k]=1;else u[q.k]=1;SND.coin();SNAP=JSON.stringify(META);save();redo()}}
function ready(nx,back){const T=TOWNS[META.town],go=META.town!==CUR;sheet(`<h2>${back?'Where you left it':'Ready?'}</h2><p>${META.gold} gold in your purse. ${go?`The road to ${T.name} is long.`:`Viren is waiting with ${back?`writ ${META.night+1} of ${T.hunts.length} for ${T.name}`:'the next writ'}.`}</p>`,[{t:back?'Visit the quartermaster':'Back to the quartermaster',c:'lt',f(){shop(nx)}},{t:nx,f:begin},...(back?[{t:'Quit to title',c:'lt',f:toTitle}]:[])],1)}

/* ================= input ================= */
const M={desk:matchMedia('(hover:hover) and (pointer:fine)').matches,touch:!matchMedia('(hover:hover) and (pointer:fine)').matches,wx:0,wy:0,sx:0,sy:0};
const I={x:0,y:0,act:0,ear:0,slow:0,k:{},stick:null,reset(){this.x=this.y=0;this.act=this.ear=this.alt=0;this.k={};this.stick=null;$('stick').hidden=true;document.querySelectorAll('.k.down').forEach(e=>e.classList.remove('down'))}};
const playing=()=>G&&!G.pause&&!G.over;
cv.addEventListener('pointerdown',e=>{if(!playing())return;SND.start();if(e.pointerType==='mouse'){M.sx=e.clientX;M.sy=e.clientY;aimAt();if(e.button===0)bow();return}M.desk=false;M.touch=true;if(I.stick||e.clientX>W*.62)return;I.stick={id:e.pointerId,x:e.clientX,y:e.clientY};const s=$('stick');s.hidden=false;s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';s.firstElementChild.style.transform=''});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){M.sx=e.clientX;M.sy=e.clientY;return}const s=I.stick;if(!s||s.id!==e.pointerId)return;let x=(e.clientX-s.x)/46,y=(e.clientY-s.y)/46,m=Math.hypot(x,y);if(m>1){x/=m;y/=m}I.x=x;I.y=y;$('stick').firstElementChild.style.transform=`translate(${x*36}px,${y*36}px)`});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(I.stick&&I.stick.id===e.pointerId){I.stick=null;I.x=I.y=0;$('stick').hidden=true}});
function aimAt(){if(!G)return;const w=uniso((M.sx-G.vx)/G.cam.z,(M.sy-G.vy)/G.cam.z+20);M.wx=w.x;M.wy=w.y}
const key=(id,dn,up)=>{const e=$(id);e.addEventListener('pointerdown',v=>{v.preventDefault();if(!playing())return;SND.start();try{e.setPointerCapture(v.pointerId)}catch(_){}e.classList.add('down');dn()});for(const n of['pointerup','pointercancel','lostpointercapture'])e.addEventListener(n,()=>{e.classList.remove('down');up&&up()})};
const press=()=>{if(G.act&&!G.act.h)G.act.f();else I.act=1};
key('kAct',press,()=>I.act=0);key('kEar',()=>I.ear=1,()=>I.ear=0);key('kDash',dash);key('kBow',bow);key('kAlt',()=>I.alt=1,()=>I.alt=0);
$('me').onclick=()=>{SND.start();toggleHood()};$('jn').onclick=$('sus').onclick=()=>playing()&&journal();$('pz').onclick=()=>playing()&&pauseMenu();
const axes=()=>{const k=I.k;let x=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0),y=(k.KeyS||k.ArrowDown?1:0)-(k.KeyW||k.ArrowUp?1:0);const m=Math.hypot(x,y)||1;I.x=x/m;I.y=y/m;I.slow=k.ShiftLeft||k.ShiftRight};
addEventListener('keydown',e=>{if(e.code==='Escape'){if(playing())pauseMenu();else if(G&&!G.over&&$('paper').querySelector('h2')?.textContent==='Paused')shut();return}if(!playing())return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;I.k[e.code]=1;axes();if(e.code==='KeyE')press();else if(e.code==='KeyQ')I.ear=1;else if(e.code==='KeyT')I.alt=1;else if(e.code==='Space')dash();else if(e.code==='KeyF')bow();else if(e.code==='KeyH')toggleHood();else if(e.code==='KeyJ')journal()});
addEventListener('keyup',e=>{delete I.k[e.code];if(!playing())return;axes();if(e.code==='KeyE')I.act=0;if(e.code==='KeyT')I.alt=0;if(e.code==='KeyQ')I.ear=0});
addEventListener('contextmenu',e=>e.preventDefault());addEventListener('blur',()=>I.reset());document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing())pauseMenu()});addEventListener('resize',size);

/* ================= the loop ================= */
const memo={},set=(id,k,v)=>{const m=id+k;if(memo[m]===v)return;memo[m]=v;const e=$(id);if(k==='t')e.textContent=v;else if(k==='c')e.className=v;else e.style[k]=v};
function hud(){const p=G.p,A=G.act;set('hp','width',p.hp+'%');set('gr','width',p.gr+'%');set('obj','t',objective());chips();set('bolts','t',p.bolts);{const n=G.wn&&isWet(G.wn);set('sky','t',G.grease>0&&!G.hood&&isWet(G.w)&&G.w!=='fog'?`Grease ${Math.ceil(G.grease)}`:G.wn?(n?WX[G.wn].s+' soon':'Easing off'):WX[G.w].s);set('sky','c',G.wn?(n?'wet soon':'soon'):isWet(G.w)?'wet':'')}set('bowL','t',G.aim?G.aim.l:'Bolt');set('actL','t',A?A.l:'Act');set('actS','t',A?A.s||'':'');
 {const L=G.alt,k=$('kAlt');k.hidden=!L;if(L){set('altL','t',L.l);k.classList.toggle('talk',L.l==='Talk')}if(L)k.firstElementChild.style.height=clamp((G.altH||0)/.5,0,1)*100+'%'}const a=$('kAct');a.classList.toggle('on',!!A);a.classList.toggle('none',!A);a.classList.toggle('calm',!!(A&&A.calm));a.firstElementChild.style.height=A&&A.h?clamp(G.hold/A.h,0,1)*100+'%':'0';$('kDash').classList.toggle('off',p.gr<32);$('kBow').classList.toggle('off',p.bolts<1||(!G.aim&&!M.desk));set('pic','c',G.peak>.35?'seen':!G.hood&&G.glow>.4?'glow':'')}
let chipS='';
function chips(){const s=G.med||!G.mages.some(loose)?'':G.sus.map(v=>`<span class="${cleared(v)||v.spared?'out':sure(v)?'hit':''}">${initial(v)}${CAT.map(c=>`<i class="${v.known[c]===undefined?'':v.known[c]?'y':'n'}"></i>`).join('')}</span>`).join('');if(s!==chipS){chipS=s;$('sus').innerHTML=s}}
let last=0,slowN=0,odd=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-(last||now))/1000);last=now;if(G&&!LOWQ&&playing()){slowN=dt>.03?slowN+1:Math.max(0,slowN-1);if(slowN>70){LOWQ=true;size()}}if(G){if(M.desk)aimAt();if(playing())step(dt);if(G){draw(G.pause?0.0001:dt);hud();if(odd^=1)LIRA.draw({mood:G.mood,glow:G.hood?G.glow*0:G.glow,hood:G.hood,closed:G.listen,talk:G.bark>.6&&!G.pause,red:G.p.hurt>0?1:0,look:null},(dt||.016)*2)}}
 else{const t=now/1000%13;LIRA.draw({big:1,hood:t<5.5,mood:t>3&&t<5.5?1:0,glow:t>7.5&&t<12?1:0,look:M.sx?[clamp(M.sx/innerWidth*2-1,-1,1),clamp(M.sy/innerHeight*2-1,-1,1)]:null},dt)}}
size();LIRA=Portrait();ART.then(()=>{const m=load();setTown(m?m.town:0);toTitle();requestAnimationFrame(frame)});
window.UW={setTown,shop,ready,STORE,get G(){return G},get META(){return META},I,M,step,start,endNight,reveal,harm,finish,shut,findPath,solid,begin};

