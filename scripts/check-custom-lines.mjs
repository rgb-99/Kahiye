import { readdirSync,readFileSync } from 'node:fs';
const files=readdirSync('src',{recursive:true}).filter(p=>/\.(ts|tsx)$/.test(p)&&!/(fixtures|domainFixtures)\.ts$/i.test(p));
const counts=files.map(file=>({file,lines:readFileSync('src/'+file,'utf8').split(/\r?\n/).filter(l=>l.trim()&&!/^\s*(\/\/|\/\*|\*)/.test(l)).length}));
const total=counts.reduce((sum,c)=>sum+c.lines,0);
console.log(JSON.stringify({method:'Nonblank, non-comment TS/TSX lines; excludes fixture loaders, JSON, tests, dependencies and generated schemas',total,files:counts},null,2));
if(total<300)process.exitCode=1;
