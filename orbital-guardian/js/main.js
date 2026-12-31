/* Orbital Guardian · main.js
   Load order 13 (last). The animation loop and boot: resume the autosave if present, otherwise start a fresh world. */
/* ================= loop ================= */
addEventListener('resize',resize);resize();
let last=performance.now(),acc=0;
function loop(n){const rdt=Math.min(.1,(n-last)/1000);last=n;let sdt=0;
 if(S.started&&!S.paused&&!S.over){const sl=S.slow>0?.3:1;S.slow-=rdt;for(let i=0;i<S.speed;i++)step(rdt*TS*sl);sdt=rdt*TS*S.speed*sl;if(S.offer&&!S.over&&!S.paused)offerDirective()}
 partUpdate(sdt);if(!S.started)yaw+=rdt*.06;
 if(camGoal){const w=(a,b)=>((a-b+Math.PI)%TAU+TAU)%TAU-Math.PI,dy=w(camGoal.yaw,yaw),dp=camGoal.pitch-pitch;yaw+=dy*Math.min(1,rdt*6);pitch+=dp*Math.min(1,rdt*6);if(Math.abs(dy)<.01&&Math.abs(dp)<.01)camGoal=null}
 measure();placeCam(rdt);pointTick();visuals(rdt);drawRadar();
 if(fxOn&&composer)composer.render();else renderer.render(scene,camera);
 acc+=rdt;if(acc>.25){acc=0;refresh();coach()}requestAnimationFrame(loop)}
/* ================= boot =================
   Resume the autosave if there is one, otherwise found a fresh world with one Sentinel in orbit. */
let booted=false;
if(SAVE){try{loadGame(SAVE);booted=true;const y=Math.floor(SAVE.s.t/YEAR)+1;$('start').textContent=`Continue · Year ${y}`;$('start').onclick=goOn;
 const nb=$('start2');nb.textContent='New game';nb.onclick=()=>{clearSave();location.reload()}}
 catch(e){console.error('Save could not be loaded, starting fresh',e);clearSave();location.reload()}}
if(!booted){initWorld();calcPower();addPlat('sentinel',0,45*D2R);log('Sentinel #1 online. Hold the sky.');
 /* someone who has played before starts at year 1; someone new starts with training. Both can choose the other. */
 const again=store.get('trainNext',false);store.set('trainNext',false);const vet=!again&&(store.get('trained',false)||store.get('best',0)>0||endsSeen().length>0),b1=$('start'),b2=$('start2');
 b1.textContent=vet?'Start year one':'Start training';b1.onclick=()=>go(vet?'skip':'train');b2.textContent=vet?'Training first':'Skip training';b2.onclick=()=>go(vet?'train':'skip')}
S.yearN=Math.floor(S.t/YEAR);if(!S.yr0)S.yr0={pop:S.popT,born:0,lost:0,up:[]};
calcMod();refresh();requestAnimationFrame(loop);
