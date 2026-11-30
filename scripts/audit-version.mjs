import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync,readFileSync } from 'node:fs';
export function auditVersion(){
  const files=readdirSync('src',{recursive:true}).filter(p=>/\.(ts|tsx|css|json)$/.test(p)).sort();
  const hash=createHash('sha256');for(const file of files)hash.update(file).update(readFileSync('src/'+file));
  return {testedCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
    workingTreeModified:!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),sourceSha256:hash.digest('hex')};
}
