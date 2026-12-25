'use strict';
/* MULTIPLAYER STUB: ghost vs human hunters.
   Nothing here talks to a server yet. The solo game already runs through this seam:
   - every ghost action is a plain command object sent through Session.send(), never a direct call;
   - the hunter is driven by a controller, so the AI can be swapped for a person;
   - Game.snapshot() returns the whole changeable state as JSON.
   To go online, write a Session with the same four members whose send() posts to a host,
   run Game on the host, and broadcast snapshot() about 15 times a second. */
const ROLE={GHOST:'ghost',HUNTER:'hunter'};
const COMMANDS={ // t, and the fields each one carries
  grab:['id'], throw:['dir'], use:['id'], power:['dir'], hunt:[], move:['x','z','layer','yaw'],
  // hunter side, for human players later
  h_move:['x','z','layer','yaw'], h_scan:['x','z'], h_light:['on'], h_guess:['ghost'],
};
class LocalSession{ // one ghost, one AI hunter, same machine
  constructor(){ this.role=ROLE.GHOST; this.online=false; this.players=[{id:'me',role:ROLE.GHOST},{id:'ai',role:ROLE.HUNTER,ai:true}]; this.onCommand=null; }
  send(cmd){ if(COMMANDS[cmd.t]) this.onCommand?.({...cmd,by:'me'}); }
}
/* Human hunters win by naming the ghost. The journal rules already work from the roster's evidence sets. */
function possibleGhosts(found){ return GHOSTS.filter(g=>found.every(e=>g.evidence.includes(e))); }
class RemoteHunterController{ // placeholder: apply the latest input from a human hunter instead of AI decisions
  constructor(hunter){ this.h=hunter; this.input=null; } receive(cmd){ this.input=cmd; } update(){ /* TODO: move this.h from this.input */ } }
