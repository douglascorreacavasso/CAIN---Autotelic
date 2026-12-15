/* Reproduce: node documentos/experimentos/observatorio-alpha3.js */
const A=require('../../programa/motores/core'),L=require('../../programa/motores/laboratory');
const clone=x=>JSON.parse(JSON.stringify(x)),assert=(v,m)=>{if(!v)throw Error(m);};
const rows=[];
for(const seed of [911,919,929]){
 const lab=L.create(seed,8),student=lab.worlds[0],teachers=lab.worlds.slice(1,5),control=lab.worlds[5];
 L.importKnowledge(student);L.importKnowledge(control);control.agent.seed=student.agent.seed;
 L.makeMission(teachers[0],'triangle',1);L.makeMission(teachers[1],'square',1);L.setReference(teachers[2],A.scienceRef(6));L.setStrategy(teachers[3],'balanced');
 L.setObservers(lab,0,[1,2,3,4]);let ticks=0;
 for(let i=0;i<500;i++){
  for(const t of teachers){L.tick(t);ticks++;assert(A.check(t.agent),'teacher');}
  L.tick(student);L.tick(control);ticks+=2;assert(A.check(student.agent)&&A.check(control.agent),'student');
  if((i+1)%100===0){const before=JSON.stringify(student.agent),sources=JSON.stringify(teachers);L.observeTeachers(lab,0);assert(JSON.stringify(student.agent)===before,'teacher scan changed learner geometry or RNG');assert(JSON.stringify(teachers)===sources,'teacher modified');}
  assert(JSON.stringify(student.agent)===JSON.stringify(control.agent),'unapproved transfer changed behavior');
 }
 assert(student.learning.observationLog.length===5,'scan schedule');
 assert(new Set(student.learning.observationLog.map(x=>x.teacher)).size===4,'four teachers');
 assert(student.learning.transferAccepted===0,'unapproved admission');
 const checkpoint=L.restore(clone(lab));assert(JSON.stringify(checkpoint)===JSON.stringify(lab),'restore');
 rows.push({seed,ticks,teacherCycles:teachers.map(t=>t.agent.cycle),studentCycles:student.agent.cycle,observations:student.learning.observationLog,quarantine:student.learning.quarantine.map(q=>({source:q.source,status:q.status,results:q.results})),trials:student.learning.transferTrials,qualified:student.learning.quarantine.filter(q=>q.status==='qualified').length,admitted:student.learning.transferAccepted,controlIdentical:true});
}
console.log(JSON.stringify({cycles:rows.reduce((a,b)=>a+b.ticks,0),rows,note:'Four native CAIN teachers, one student and paired control per seed; interleaved ticks. Automatic examination only; no adoption, so equal student/control trajectory is expected. Not external creative neural inference.'}));
