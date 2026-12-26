'use strict';
const fs=require('node:fs'),Q=require('./qd_native_persist.cjs');
const q=JSON.parse(fs.readFileSync(0,'utf8'));
console.log(JSON.stringify(Q.run(q)));

