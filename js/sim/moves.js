// Attack data. Times in seconds; kb = launch speed at 0 %, kg = extra launch speed per %, up = share of lift.
export const MOVES={
  jab:{clip:'Punch_Jab',rate:1.65,hit:.12,act:.08,end:.33,dmg:4,stun:.34,push:2.4,reach:1.55,arc:.25,step:2.6,next:'cross',win:.22,snd:'fist'},
  cross:{clip:'Punch_Cross',rate:1.75,hit:.15,act:.08,end:.38,dmg:5,stun:.38,push:2.8,reach:1.6,arc:.25,step:2.6,next:'hook',win:.24,snd:'fist'},
  hook:{clip:'Melee_Hook',rate:1.05,hit:.19,act:.10,end:.60,dmg:8,kb:7.5,kg:.115,up:.62,reach:1.75,arc:.05,step:2.4,win:.50,snd:'fist',heavy:1},
  smash:{clip:'Punch_Cross',rate:1.15,at:.12,hit:.13,act:.10,end:.62,dmg:14,kb:10.5,kg:.165,up:.55,reach:1.95,arc:0,step:6.5,win:.6,snd:'heavy',heavy:2,charge:{clip:'Punch_Cross',t:.10}},
  air:{clip:'Sword_Regular_A',rate:1.15,hit:.12,act:.16,end:.45,dmg:8,kb:7,kg:.105,up:.55,reach:1.9,arc:-.4,step:0,win:.4,snd:'fist',heavy:1,air:1},
  slam:{clip:'TreeChopping_Loop',rate:1,at:.22,hit:0,act:9,end:9,dmg:12,kb:9,kg:.12,up:.95,reach:2.9,arc:-1,step:0,win:.4,snd:'heavy',heavy:2,air:1},
  c1:{clip:'Sword_Regular_A',rate:1.12,hit:.15,act:.10,end:.40,dmg:6,stun:.40,push:3,reach:2.15,arc:-.1,step:2.6,next:'c2',win:.27,snd:'metal'},
  c2:{clip:'Sword_Regular_B',rate:1.15,hit:.17,act:.10,end:.45,dmg:7,stun:.42,push:3.2,reach:2.15,arc:-.1,step:2.6,next:'c3',win:.30,snd:'metal'},
  c3:{clip:'Sword_Regular_C',rate:1.35,at:.10,hit:.26,act:.12,end:.74,dmg:11,kb:9,kg:.13,up:.55,reach:2.3,arc:-.1,step:3,win:.6,snd:'metal',heavy:1},
  cS:{clip:'Sword_Attack',rate:1.25,at:.36,hit:.16,act:.12,end:.72,dmg:17,kb:11.5,kg:.185,up:.52,reach:2.5,arc:-.1,step:6,win:.7,snd:'metal',heavy:2,charge:{clip:'Sword_Attack',t:.34}},
  h1:{clip:'Sword_Regular_C',rate:1.15,at:.05,hit:.36,act:.13,end:.92,dmg:14,kb:10,kg:.15,up:.5,reach:2.5,arc:-.25,step:3,win:.72,next:'h1',snd:'heavy',heavy:2},
  hS:{clip:'TreeChopping_Loop',rate:1.1,at:.28,hit:.20,act:.12,end:.86,dmg:22,kb:14.5,kg:.225,up:.5,reach:2.7,arc:-.25,step:6,win:.8,snd:'heavy',heavy:3,charge:{clip:'TreeChopping_Loop',t:.24}},
};
export const SET={ fist:{tap:'jab',smash:'smash'}, crowbar:{tap:'c1',smash:'cS'}, hammer:{tap:'h1',smash:'hS'} };
// loot: slot w = held weapon, i = tool. n = uses
export const LOOT={ crowbar:{slot:'w',n:0,name:'バール',w:17}, hammer:{slot:'w',n:0,name:'大ハンマー',w:12}, pistol:{slot:'i',n:10,name:'拳銃',w:14}, rifle:{slot:'i',n:5,name:'ライフル',w:9}, grenade:{slot:'i',n:3,name:'手榴弾',w:16}, medkit:{slot:'i',n:1,name:'救急箱',w:15} };
export const GUN={ pistol:{cd:.26,dmg:5,push:3.2,stun:.20,range:42,spread:.018,rate:2}, rifle:{cd:.95,dmg:13,kb:12,kg:.13,up:.35,range:90,spread:.004,rate:1.1} };
