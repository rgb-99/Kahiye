/** A warning classification is never an identity decision. Originals remain unchanged. */
export function spellingClass(a:string,b:string):'spelling_warning'|'material_name_conflict' {
  const key=(s:string)=>s.normalize('NFKC').toLowerCase().trim().replace(/aa/g,'a').replace(/ee/g,'i').replace(/oo/g,'u');
  const left=key(a),right=key(b);
  if(left===right)return 'spelling_warning';
  let row=Array.from({length:right.length+1},(_,i)=>i);
  for(let i=1;i<=left.length;i++){
    const next=[i];for(let j=1;j<=right.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+Number(left[i-1]!==right[j-1]));row=next;
  }
  // A different complete surname/middle-name token is material, even when short.
  const x=left.split(/\s+/),y=right.split(/\s+/);
  return x.length===y.length&&x.slice(1).join(' ')===y.slice(1).join(' ')&&row[right.length]<=1?'spelling_warning':'material_name_conflict';
}

export function recognizedIdentity(label:string){
  return /\b(aadhaar|aadhar|passport|voter\s*(id|card)|epic|pan\s*(card)?|driving\s*licen[cs]e|photo\s*ration\s*card)\b/i.test(label);
}
