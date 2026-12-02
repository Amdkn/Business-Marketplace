// Allowlisted planning projection; not a transactional or agent-runtime authority.
export const VPM_TABLES = [
  [
    "Work Packages",
    "work_package",
    [
      "Notion URL",
      "Sheet Reference",
      "Supabase Object ID"
    ],
    {
      "Life Domains": [
        "life_domain",
        "life_domain"
      ],
      "Departments": [
        "department",
        "department"
      ],
      "Evidence": [
        "evidence",
        "evidence"
      ],
      "Frameworks": [
        "framework",
        "framework"
      ],
      "Release Gates": [
        "release_gate",
        "release_gate"
      ],
      "Dependencies": [
        "work_package",
        "depends_on"
      ],
      "Risks": [
        "risk",
        "risk"
      ]
    }
  ],
  [
    "Life Domains",
    "life_domain",
    [],
    {}
  ],
  [
    "Frameworks",
    "framework",
    [],
    {}
  ],
  [
    "Business Departments",
    "department",
    [],
    {}
  ],
  [
    "Holons",
    "holon",
    [],
    {
      "Life Domain": [
        "life_domain",
        "owns_domain"
      ]
    }
  ],
  [
    "Decisions",
    "decision",
    [],
    {}
  ],
  [
    "Risks",
    "risk",
    [],
    {}
  ],
  [
    "Evidence",
    "evidence",
    [],
    {}
  ],
  [
    "Release Gates",
    "release_gate",
    [],
    {}
  ],
  [
    "Cycles 12WY",
    "cycle",
    [],
    {}
  ],
  [
    "DEAL Net",
    "deal_net",
    [
      "Baseline hours",
      "Administration hours",
      "Net hours",
      "Actual human hours"
    ],
    {}
  ],
  [
    "Source Registry",
    "source",
    [],
    {}
  ],
  [
    "Enterprises",
    "enterprise",
    [
      "Supabase Workspace ID",
      "Supabase Organization ID",
      "Identity Verification"
    ],
    {
      "Life Domain": [
        "life_domain",
        "life_domain"
      ]
    }
  ],
  [
    "Capabilities",
    "capability",
    [
      "Market Surface",
      "Risk Tier",
      "Pricing Model"
    ],
    {
      "Department": [
        "department",
        "department"
      ]
    }
  ],
  [
    "Projection Contracts",
    "projection_contract",
    [
      "Write Authority",
      "Sheets Tab",
      "Supabase Relation",
      "Identity Rule",
      "Sync Direction",
      "Verification"
    ],
    {}
  ]
];

export function normalizeVpmGraph(tables) {
 const byId=new Map(), all=[], ids=new Set();
 const allowedHosts=new Set(["docs.google.com","drive.google.com","app.notion.com","app.clickup.com","airtable.com","github.com","supabase.com","madinat-aspace-solarpunk-aeyw.vercel.app","business-marketplace-dun.vercel.app"]);
 for(const [name,kind,extra,rel] of VPM_TABLES){
  const records=tables[name];
  if(!Array.isArray(records))throw Error("Missing complete table: "+name);
  for(const row of records){
   const f=row.fields;
   if(!f||!/^rec[A-Za-z0-9]{14}$/.test(row.id)||!(/^[A-Z0-9][A-Z0-9_-]{0,95}$/.test(f["Canonical ID"]))||typeof f.Name!=="string"||!f.Name.trim()||f.Name.length>512)throw Error("Invalid source identity: "+name);
   const key=kind+":"+f["Canonical ID"];
   if(byId.has(row.id)||ids.has(key))throw Error("Duplicate source identity: "+key);
   const attrs={};
   for(const k of ["Description","Source URL",...extra]){
    const v=f[k];if(v===undefined||v===null)continue;
    if(typeof v!=="string"&&typeof v!=="number")throw Error("Unexpected attribute type: "+k);
    if(typeof v==="number"&&!Number.isFinite(v))throw Error("Nonfinite attribute: "+k);
    if(typeof v==="string"&&v.length>20000)throw Error("Attribute too long: "+k);
    if(k.endsWith("URL")||k==="Sheet Reference"){const u=new URL(v);if(u.protocol!=="https:"||!allowedHosts.has(u.hostname)||u.username||u.password||u.port)throw Error("Unapproved URL: "+k);}
    attrs[k]=v;
   }
   const status=f.Status??null;
   if(status!==null&&(typeof status!=="string"||status.length>512))throw Error("Invalid source status");
   const obj={object_type:kind,canonical_id:f["Canonical ID"],source_record_id:row.id,title:f.Name,source_status:status,attributes:attrs};
   ids.add(key);byId.set(row.id,obj);all.push({obj,f,rel});
  }
 }
 const objects=all.map(x=>x.obj),edges=[],edgeKeys=new Set();
 for(const {obj,f,rel} of all)for(const [field,[targetType,relation]] of Object.entries(rel)){
  const refs=f[field]??[];
  if(!Array.isArray(refs))throw Error("Invalid linked field: "+field);
  for(const id of refs){
   const target=byId.get(id);if(!target||target.object_type!==targetType)throw Error("Broken link: "+obj.canonical_id+" "+field);
   const edge={from_type:obj.object_type,from_key:obj.canonical_id,relation,to_type:target.object_type,to_key:target.canonical_id};
   const edgeKey=JSON.stringify(edge);if(edgeKeys.has(edgeKey))throw Error("Duplicate edge: "+edgeKey);edgeKeys.add(edgeKey);edges.push(edge);
  }
 }
 if(!objects.length||objects.length>5000||edges.length>30000)throw Error("Snapshot size invalid");
 const compare=(a,b)=>a<b?-1:a>b?1:0;
 objects.sort((a,b)=>compare(a.object_type+":"+a.canonical_id,b.object_type+":"+b.canonical_id));
 edges.sort((a,b)=>compare(JSON.stringify(a),JSON.stringify(b)));
 return {objects,edges};
}
