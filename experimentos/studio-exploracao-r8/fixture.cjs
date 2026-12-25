'use strict';
const assert=require('node:assert/strict'),L=require('../../programa/motores/laboratory'),R=require('./preserve.cjs'),M=require('../studio-exploracao-r7/interfragment.cjs');
function simple(motor){return {nodes:[{id:1,x:0,y:1,z:0,v:[0,0,0],mass:.65,pin:true},{id:2,x:0,y:0,z:0,v:[0,0,0],mass:.65,pin:false},{id:3,x:0,y:-1,z:0,v:[0,0,0],mass:.65,pin:false}],edges:[{a:1,b:2,rest:1,stiff:.95,motor:motor?.12:0},{a:2,b:3,rest:1,stiff:.95,motor:0}],sourceCycle:0,time:0};}
const p=simple(false),m=simple(true),pre=R.prequal([{index:0,rig:p,evidence:[L.functionalAssay(p),L.functionalAssay(R.passivePerturb(p,1.1))]}]);assert.equal(pre.selected.length,1);
const c=R.compose(p,m);assert(!c.reason);assert.deepEqual(c.q.nodes.slice(0,p.nodes.length),p.nodes);assert.deepEqual(c.q.edges.slice(0,p.edges.length),p.edges);assert(c.options.length>0);
const base=M.assay(M.built(c,null),c),r=M.choose(c,1,0,o=>M.assay(M.built(c,o),c),base);assert(r.B.budget===r.H.budget&&r.H.budget===r.F.budget);
const v=R.retention(M.built(c,r.F.winner.o),c);assert(v.valid);const unpinned=structuredClone(m);unpinned.nodes.forEach(n=>n.pin=false);assert.equal(R.compose(p,unpinned).reason,'native-pinned-motor-subset-unavailable');
console.log(JSON.stringify({scope:'synthetic-contract-smoke-only',prequalified:pre.selected.length,posePreserved:true,bridgePool:c.options.length,matchedBudgets:r.F.budget,negativeNoPin:true,retentionValid:v.valid,notProspectiveEvidence:true}));
