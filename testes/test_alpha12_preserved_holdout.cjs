'use strict';
const assert=require('node:assert/strict'),L=require('../programa/motores/laboratory'),A=require('../programa/motores/core');
const clone=x=>JSON.parse(JSON.stringify(x));
const seeds=[3301,3307,3313,3319,3323,3329,3331,3343,3347,3359,3361,3371,3373,3389,3391,3407],worlds=[],search=[];let cycles=0;
for(const seed of seeds){const w=L.create(seed,1).worlds[0];L.autoDiscoveryEnable(w,true);for(let n=0;n<300;n++){L.tick(w);cycles++;assert(A.check(w.agent)&&L.geometryOK(w.mesh));}worlds.push(w);const lib=w.functional?.library||[];search.push({seed,automation:clone(w.functionalAutomation),library:lib.length,support:lib.filter(x=>x.origin?.robust?.support).length,transmission:lib.filter(x=>x.origin?.robust?.transmission).length});}
const a=worlds.filter((w,i)=>search[i].support>0),m=worlds.filter((w,i)=>search[i].transmission>0),rows=[];
for(const parent of a){const motors=m.filter(w=>w.seed!==parent.seed).slice(0,3);
 for(const motor of motors){const w=L.create((parent.seed*1009+motor.seed)>>>0||1,1).worlds[0];const before=clone({parent,motor});const r=L.composeAutonomousParents(w,[parent,motor],'preserved');assert.deepEqual({parent,motor},before);assert.deepEqual(L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0],w);rows.push({supportSeed:parent.seed,motorSeed:motor.seed,...r});}}
console.log(JSON.stringify({cycles,seeds,search,parents:a.length,motors:m.length,rows,notes:'Preselected new seeds, 300 cycles each, no imported donor or manual geometry. Per support world first three different motor worlds by seed order. All pairs reported, including unselectable and failed. Support-parent geometry reused; not novel topology transfer.'},null,2));
