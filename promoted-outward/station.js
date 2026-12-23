/* Promoted outward: who else is aboard. Named sections, gunners and what they say.
   Section: [name, kind, bearing, distance, width, height, depth, top, colour, flags]. Low ones sit in front of your gun, tall ones behind it. */
const ME=['Turret 6','Turret 114','Toll gun one','Dorsal gun','Reach gun','Fore gun','Commodore','Admiral'];
const HALF=[45,45,60,60,90,90,115,180];/* half the width of your sector: fewer hands, wider sky */
const GUNS=[[['Turret 9',90,40,24],['Turret 40',-90,40,20],['Turret 12',180,44,40]],[['Turret 113',90,38,8],['Turret 115',-90,38,8],['Turret 60',180,88,30]],[['Toll gun two',120,46,26],['Toll gun three',-120,44,24]],[['Port gun',-120,38,18],['Starboard gun',120,38,18]],[['Osei',180,34,22]],[['Aft gun',180,50,24]],[['Old Tam',180,34,20]],[]];
const SECTIONS=[
[['Admin offices','box',-34,54,28,30,16,-6,0],['Commissary','box',20,47,20,20,18,-6,2,'food'],['Observation deck','box',-7,82,30,14,14,-9,0],['Docks','box',46,64,28,14,28,-7,1,'dock'],['Refinery','box',106,66,22,60,22,18,2],['Arboretum','ball',-82,64,15,0,0,-2,1],['Residential','box',160,74,24,70,20,36,0],['Schoolhouse','box',-140,62,20,46,18,16,1],['Promenade ring','ring',0,0,120,6,0,-26,0]],
[['Officers\u2019 mess','box',0,100,32,12,46,-9,0,'food'],['Forward battery','box',0,152,24,12,56,-10,1],['Concert hall','box',0,51,36,12,48,-8.5,0],['Hangar two','box',62,46,22,10,34,-9,2,'dock'],['Coffee room','box',-62,46,22,10,34,-9,1],['Laundry','box',180,34,34,12,28,-8,0],['Bridge','box',180,62,24,44,20,24,0],['Engine hall','box',180,118,44,30,50,6,2]],
[['Toll office','box',-40,50,24,18,16,-6,1],['Mail room','box',14,60,22,18,14,-7,0],['Noodle bar','box',50,48,16,16,14,-6,2,'food'],['Docks','box',-8,88,34,10,24,-11,0,'dock'],['Reactor','box',104,66,24,54,24,18,2],['Bunk rooms','box',-100,62,22,46,18,14,0],['Customs shed','box',178,62,30,40,16,20,1],['Toll ring','ring',0,0,120,4,0,-30,1]],
[['Galley','box',0,47,24,10,38,-8.5,0,'food'],['Forward magazine','box',0,90,18,10,46,-9.5,1],['Sick bay','box',68,38,18,10,20,-9,2],['Marine barracks','box',-68,38,18,10,20,-9,1],['Boat bay','box',110,44,16,10,20,-8,0,'dock'],['Bridge','box',180,36,15,30,12,14,0],['Engineering','box',180,72,30,32,36,12,1]],
[['Schoolroom','box',-38,42,16,12,12,-6,2],['Onion garden','box',30,46,20,8,16,-7,1,'food'],['Landing pad','box',-3,64,22,3,22,-12,0,'dock'],['Pump house','box',78,48,12,22,12,-3,1],['Long quarters','box',-104,46,26,16,12,2,0],['Relay dish','ball',128,46,10,0,0,6,0],['Parts store','box',-160,50,16,34,14,14,2]],
[['Chart room','box',0,43,22,10,30,-8.5,0],['Forward hold','box',0,80,16,10,36,-9.5,1],['Ration locker','box',62,34,15,9,16,-8.5,2,'food'],['Crew bunks','box',-62,34,15,9,16,-8.5,0],['Boat bay','box',112,38,16,8,16,-8,1,'dock'],['Bridge','box',180,30,13,28,10,12,0],['Engine room','box',180,74,26,24,30,6,2]],
[['Nursery','box',-28,43,14,12,12,-6,2],['Piano wall','box',20,47,24,14,6,-6,1],['Tam\u2019s shed','box',64,41,10,12,10,-5,0],['Landing pad','box',-64,56,20,3,20,-11,0,'dock'],['Still house','box',106,46,12,28,12,5,1,'food'],['Water tank','ball',-100,46,8,0,0,-1,2],['Town hall','box',165,52,18,34,16,12,0]],
[['Port claw','box',-36,42,4,6,40,-8,1],['Starboard claw','box',36,42,4,6,40,-8,1],['Drill head','drill',0,44,7,0,0,-12,2],['Ore hold','box',180,32,22,12,28,-7,0],['Engines','box',180,60,16,14,22,-6,2],['Galley','box',90,21,9,7,11,-7.5,1,'food'],['Cat\u2019s hoist','box',-90,21,7,8,9,-7,2]]];
/* what a section says when: s = you shot it, f = it is under fire, h = something hit it, b = breached */
const LINES={
 _:{s:['Stop shooting at us!','That was you, {me}. We can see you from here.','We\u2019re on your side. We\u2019re also on your station.','Wrong way, {me}!'],
  f:['We\u2019re taking fire. Isn\u2019t someone supposed to be defending us?','Rounds coming through the wall in here.','Could somebody shoot that, please?','{me}? Hello? They\u2019re shooting at us!'],
  h:['Something just came through the ceiling.','Impact here. We\u2019re all right. The ceiling isn\u2019t.','That was structural. Was that structural?'],
  b:['Breach! Sealing the doors.','We have a breach. We also have a view, now.']},
 'Admin offices':{s:['Stop shooting the admin offices! We process your pay.'],f:['Admin is taking fire. Isn\u2019t someone supposed to be defending us?'],h:['A stroid is in the filing. It has been filed.'],b:['Admin breach. All leave requests have been granted, outward.']},
 'Commissary':{s:['Stop shooting the commissary! You hit the soup.'],f:['We\u2019re under fire and the bread is rising. One of these is urgent.'],h:['Direct hit on the salad bar. Nobody noticed at first.'],b:['Commissary breach. Lunch will be served outside the hull for anyone still interested.']},
 'Refinery':{s:['Who is shooting the refinery? Think about what a refinery is.'],f:['They are shooting at the fuel. The fuel!'],h:['Impact on tank four. Everyone please breathe calmly and not near tank four.'],b:['Refinery breach. Put that out. Put all of that out.']},
 'Observation deck':{s:['We came to observe the shooting. Not like this.'],b:['Observation deck breach. Visibility is excellent.']},
 'Arboretum':{s:['You shot a two-hundred-year-old oak.'],b:['Arboretum breach. The ducks are out. Repeat, the ducks are out.']},
 'Schoolhouse':{s:['The children have drawn what you did, {me}.'],b:['Schoolhouse breach. Class is dismissed.']},
 'Residential':{s:['Some of us work nights, {me}!'],b:['Residential breach. The good news is it was the landlord\u2019s.']},
 'Promenade ring':{b:['Promenade breach. The sale continues in both halves.']},
 'Officers\u2019 mess':{s:['That was a commander\u2019s dessert, {me}.'],b:['The officers\u2019 mess is now an actual mess.']},
 'Concert hall':{s:['You hit a cello. You were told about the cellos.'],h:['That was not in the score.'],b:['Concert hall breach. The brass section played on.']},
 'Coffee room':{s:['Not the coffee! Shoot anything else!'],b:['Coffee room breach. Morale is venting to space.']},
 'Laundry':{b:['Laundry breach. If a uniform passes your dome, please catch it.']},
 'Bridge':{s:['Gunner, you are shooting the captain.'],b:['Bridge breach. We are steering from the hallway.']},
 'Toll office':{s:['That will be added to your toll.'],b:['Toll office breach. Exact change is now everywhere.']},
 'Mail room':{s:['You shot a birthday card, {me}.'],b:['Mail room breach. Everything is now airmail.']},
 'Noodle bar':{s:['The noodles did nothing to you!'],b:['Noodle bar breach. The soup is free. It is completely free.']},
 'Sick bay':{s:['We have enough patients, thank you!'],b:['Sick bay breach. Hold your breath and say ah.']},
 'Galley':{s:['You shot the oven. It was just getting warm.'],b:['Galley breach. Dinner has left the ship.']},
 'Schoolroom':{s:['The kids were cheering for you until just now.'],b:['Schoolroom breach. All six kids are safe. They want to see it again.']},
 'Onion garden':{s:['Those were good onions.'],b:['Garden breach. Everyone\u2019s crying. It\u2019s the onions. Mostly.']},
 'Ration locker':{b:['Ration locker breach. The picklebutter survived. Of course it did.']},
 'Chart room':{b:['Chart room breach. The little fish got away.']},
 'Nursery':{s:['She was asleep, Commodore.'],f:['They\u2019re shooting at the nursery. Please.'],b:['Nursery breach. Imke has the baby. They\u2019re fine. Keep shooting.']},
 'Piano wall':{s:['That was a middle C.'],h:['B flat. It hit B flat.'],b:['Piano wall breach. She held as long as she could.']},
 'Tam\u2019s shed':{b:['My shed. Forty years, that shed.']},
 'Cat\u2019s hoist':{s:['She is glaring at you, Admiral.'],h:['The cat is fine. The cat is furious.'],b:['Hoist breach. Cat\u2019s in my jacket. We\u2019re good.']},
 'Drill head':{s:['We need that drill to eat, Admiral.'],b:['Drill head breach. She\u2019ll still turn if we push.']}};
const GUNNER={kill:['Splash one.','Got it. You\u2019re welcome.','That one was mine.','One less.'],own:['Storm on my side. I have it.','Busy over here. Mind your own patch.','Got company in my sector.'],yes:['I see it. Mine.','I have your mark. Swinging over.','On it. You owe me a coffee.'],no:['No angle from here. It\u2019s yours.','Can\u2019t see it past the station. Sorry.'],busy:['I\u2019ve got my hands full. One at a time.'],lost:['Lost it. Back to you.'],shot:['Hey! I\u2019m in here!','That\u2019s my window, {me}!','I can shoot back, you know.'],hit:['They got my dome. Still here.','I\u2019m hit. Keep going.']};
/* What each section does for you, and what you lose while it is breached. */
const ROLE={};
for(const[k,l]of Object.entries({
 power:'Refinery,Engine hall,Reactor,Engineering,Pump house,Engine room,Water tank,Engines',
 scope:'Observation deck,Bridge,Customs shed,Relay dish,Chart room,Town hall,Port claw',
 food:'Commissary,Officers\u2019 mess,Coffee room,Noodle bar,Galley,Onion garden,Ration locker,Still house',
 ammo:'Forward battery,Forward magazine,Forward hold,Parts store,Tam\u2019s shed,Cat\u2019s hoist,Ore hold',
 dock:'Docks,Hangar two,Boat bay,Landing pad,Drill head,Starboard claw',
 mail:'Admin offices,Toll office,Mail room,Schoolroom',
 home:'Arboretum,Residential,Schoolhouse,Promenade ring,Concert hall,Laundry,Bunk rooms,Toll ring,Sick bay,Marine barracks,Long quarters,Crew bunks,Nursery,Piano wall'}))for(const n of l.split(','))ROLE[n]=k;
const LOSS={/* tag on the HUD, repair card, radio line */
 power:['Slow gun','Your gun fires 25% slower.','Power is down. Your gun will cycle slow until that\u2019s patched.'],
 scope:['No scope','The scope is dark. You only have the radio.','We\u2019ve lost the scope. Listen for bearings. I\u2019ll call them.'],
 food:['Shaky aim','Nobody has eaten. Every gun aboard spreads wider.','No food, shaky hands. Everybody aim carefully.'],
 ammo:['Weak rounds','Your rounds hit 20% softer.','We\u2019re down to the old rounds. They\u2019ll hit softer.'],
 dock:['','Hull repairs between watches are halved.','Repair stores were in there. Patching will be slow.'],
 mail:['','Letters wait, and you get two upgrades to pick from.','Paperwork\u2019s gone. So is the post.'],
 home:['','People have nowhere to sleep. You lose 6 merit a watch.','That was where people live. They\u2019re out. They\u2019re not happy.']};
/* Letters from Juno, Turret 40. o answers the reply you sent two letters ago, because the post is slow. */
const LETTERS=[
{to:1,from:'Halcyon High',ago:'3 days',b:r=>`They gave your dome to a boy named Abel. He asked who scratched the tally marks by the trigger. I said a legend. ${r.tot.own?'The commissary kept the hole you made. They call it the window.':'Admin checked twice. You never hit them once. They find it suspicious.'}|My seat warmer is fixed. I missed three on purpose today. You could try it.`,r:['I can\u2019t miss on purpose.','I\u2019m thinking about missing.']},
{to:2,from:'Halcyon High',ago:'3 weeks',b:()=>'Abel hits everything. I told him to slow down. I told him about you, which was meant to be a warning. He took it as directions.|They shipped him out Tuesday with a cake. Your dome is empty again. I keep looking over to see if the light\u2019s on.',r:['Look after the next one.','Tell me about the cake.']},
{to:2,from:'Halcyon High',ago:'4 months',o:['You wrote that you can\u2019t miss on purpose. I know. I\u2019ve seen you try to lose at cards.','You wrote that you\u2019re thinking about missing. Think harder, please.'],b:()=>'The commissary has stopped doing jalape\u00f1os. Supply problem, somewhere out your way. I saved the seeds from my last sandwich and planted them in a helmet by the dome glass. Nothing yet.|What do they feed you out there?',r:['Noodles. The noodles are the soup.','Don\u2019t ask. Grow the peppers.']},
{to:3,from:'Halcyon High',ago:'14 months',o:['I looked after the next one, like you asked. She\u2019s called Bo. She misses beautifully.','The cake was lemon. Abel gave me the corner piece and I cried on it, if you must know.'],b:()=>'They closed Turret 12. The core is so quiet that they\u2019re cutting guns. I counted, and eleven of us have shipped out since you. I write to everyone. Three still answer.|The helmet has a sprout.',r:['I\u2019ll always answer.','How tall is the sprout?']},
{to:3,from:'Halcyon High',ago:'3 years',o:['Noodles that are the soup. I read that out at dinner and nobody believed me.','You said grow the peppers, so I grew the peppers.'],b:()=>'The first one came ripe near your birthday. I cut it into eleven pieces.|They\u2019ve made me an instructor. I teach the new ones to lead a target. Then I teach them to miss. The second class isn\u2019t on the schedule.',r:['Keep teaching the second class.','Save me a piece.']},
{to:3,from:'Halcyon High',ago:'6 years',o:['You said you\u2019d always answer. It\u2019s been a while. I\u2019m choosing to blame the post.','The sprout is taller than Bo now. You asked.'],b:()=>'We had a raid last night, the first in forty years. With Turret 12 closed there was a gap. Bo was in the commissary line.|I didn\u2019t miss. I didn\u2019t miss once. Nineteen for nineteen. You know what that means.',r:['I know what that means.','I\u2019m sorry, Juno.']},
{to:4,from:'Tollgate Nine',ago:'9 years',o:['I gave the second class one last time before I left. Full house.','I saved you a piece. It\u2019s dried. It\u2019s in my breast pocket.'],b:()=>'I\u2019m at Tollgate Nine now. They gave me toll gun one. Your initials are scratched under the seat, you vandal.|The mechanic says you were very good. Everyone says it in the same voice. They ask where you went and I point, and they go quiet.',r:['Stay there. It\u2019s good there.','Check under the other armrest.']},
{to:5,from:'Lantern Reach',ago:'5 years',o:['You wrote that you know what it means. So did I. I finished the watch anyway.','Don\u2019t be sorry. Bo got her sandwich.'],b:()=>'Osei says hello. He showed me the window he painted. You\u2019re in it, very small, on the left. Bettany\u2019s kids are grown, and two of them are gunners. I told them to miss.|This letter should reach you faster than the last one. I worked out why.',r:['Go home, Juno.','What did you work out?']},
{to:6,from:'Patient Margaret',ago:'2 years',o:['You told me to stay at Tollgate. Good advice. I shot eleven raiders the next day.','I checked under the other armrest. Very mature.'],b:()=>'Captain now. I outrank everyone aboard and I\u2019m still in the turret. There\u2019s singing on channel nine, and I\u2019ve started to know the tune.|The pepper plant made the trip in its helmet. It likes it out here. Worrying.',r:['Hum it for me.','Tell the plant hello.']},
{to:7,from:'Dregs Landing',ago:'3 months',o:['You told me to go home. I looked it up on the chart. You\u2019re closer.','You asked what I worked out. The letters get faster because I\u2019m getting closer.'],b:()=>'Old Tam says nobody promotes past here. There\u2019s only the breaker.|I\u2019ve been shooting very, very well. Leave the light on.',r:['The light\u2019s on.']}];
const JUNO=['Juno',180,48,12];
/* After Juno arrives, Little Mercy sounds different. */
const CHAT_JUNO=[['Juno','I wrote you ten letters and you never mentioned the view.'],['Juno','I haven\u2019t missed on purpose since Halcyon. It\u2019s exhausting.'],['Wren','The cat sleeps in Juno\u2019s helmet now. Around the plant. Neither will discuss it.'],['Pell','Four cups on the shelf. I had to look for the fourth.'],['Juno','Your side\u2019s quiet. Suspicious. Nice, but suspicious.'],['Pell','I said good night to the channel. This time someone said it back. It was Juno, from the next room.'],['Wren','Pepper number six is ripe. We\u2019re voting on it.']];
/* Earned over a career: [name, why, test(totals, run)] */
const MEDALS=[
['Shot the soup','You put a round through somebody\u2019s lunch.',t=>t.soup>0],
['Steady hand','Seven shots in ten found something.',t=>t.shots>150&&t.hits/t.shots>=.7],
['Clean sheet','Not one friendly scratched, not one wall.',t=>t.shots>150&&!t.coll],
['Good neighbor','You covered 25 for the other guns.',t=>t.help>=25],
['Asked nicely','The other guns took 15 of yours.',t=>t.called>=15],
['Harbor master','Fifteen friendlies made it home behind you.',t=>t.saved>=15],
['Open-plan architect','Fifteen breaches on your watch.',t=>t.holes>=15],
['Traffic hazard','Thirty friendly hits. Thirty.',t=>t.coll>=30],
['Sorry about the whale','It forgave you. We asked.',t=>t.whale>0],
['Faithful correspondent','You answered every letter.',(t,r)=>r.lt>=10]];
