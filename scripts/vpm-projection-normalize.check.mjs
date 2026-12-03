import { VPM_TABLES, normalizeVpmGraph } from './vpm-projection-normalize.mjs';
function tests(){
 const empty=()=>Object.fromEntries(VPM_TABLES.map(([n])=>[n,[]]));
 const record=(id,canonical,name,fields={})=>({id,fields:{"Canonical ID":canonical,Name:name,...fields}});
 const t=empty(), d=record("rec00000000000001","DEPT-01","Product"), w=record("rec00000000000002","VPM-00","Constitution",{Departments:[d.id]});
 t["Work Packages"]=[w];t["Business Departments"]=[d];const g=normalizeVpmGraph(t);
 if(g.objects.length!==2||g.edges.length!==1||g.edges[0].to_key!=="DEPT-01")throw Error("Valid graph failed");
 let pass=1;
 const rejects=(f)=>{let ok=false;try{f()}catch{ok=true}if(!ok)throw Error("Expected rejection");pass++};
 rejects(()=>{const x={...t};delete x["Holons"];normalizeVpmGraph(x)});
 rejects(()=>normalizeVpmGraph({...t,"Work Packages":[w,w]}));
 rejects(()=>normalizeVpmGraph({...t,"Business Departments":[]}));
 rejects(()=>normalizeVpmGraph({...t,"Work Packages":[record("rec00000000000003","VPM-01","Bad URL",{"Source URL":"https://invalid.example/path"})]}));
 rejects(()=>normalizeVpmGraph({...t,"Work Packages":[record("rec00000000000003","VPM-01","Bad relation",{Departments:[d.id,d.id]})]}));
 rejects(()=>normalizeVpmGraph({...t,"Work Packages":[record("rec00000000000003","VPM-01","Bad status",{Status:123})]}));
 return pass;
}
console.log('PASS: '+tests()+' normalization assertions');
