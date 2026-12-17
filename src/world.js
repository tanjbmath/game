export const limits={edge:24,pieces:100};
export const kit={
 cottage:{label:'Cottage',radius:2.2,seconds:7}, mountain:{label:'Mountain',radius:4,seconds:9},
 river:{label:'Waterway',radius:3.1,seconds:7},rock:{label:'Rock',radius:.6,seconds:2},
 platform:{label:'Platform',radius:1.2,seconds:4},ladder:{label:'Ladder',radius:.7,seconds:4},
 slide:{label:'Slide',radius:.85,seconds:5},bridge:{label:'Bridge',radius:1,seconds:5},
 trail:{label:'Trail flag',radius:.25,seconds:2}
};
export const storageKey='gameon:town-workshop:1';
export const tau=2*Math.PI;
export const fresh=()=>({format:1,pieces:[]});
const isId=id=>Number.isSafeInteger(id)&&id>0&&id<1e9;
export function decode(text) {
  if(typeof text!=='string'||text.length>40000)throw Error('Map file is too large.');
  const a=JSON.parse(text);
  if(a?.format!==1||!Array.isArray(a.pieces)||a.pieces.length>limits.pieces)throw Error('Unsupported map.');
  const ids=new Set();
  const pieces=a.pieces.map(p=>{
    if(!p||!isId(p.id)||ids.has(p.id)||!Object.hasOwn(kit,p.kind)||
      ![p.x,p.z,p.angle].every(Number.isFinite)||Math.abs(p.x)>limits.edge||Math.abs(p.z)>limits.edge||Math.abs(p.angle)>tau*2)
      throw Error('Invalid map piece.');
    ids.add(p.id);
    return {id:p.id,kind:p.kind,x:p.x,z:p.z,angle:p.angle,
      attached:isId(p.attached)?p.attached:null,built:p.built!==false};
  });
  for(const p of pieces) if(p.attached&&!pieces.some(a=>a.id===p.attached&&a.kind==='platform')||
    p.attached&&!['ladder','slide'].includes(p.kind))throw Error('Invalid attachment.');
  return {format:1,pieces};
}
export function rotated(x,z,a) {return {x:x*Math.cos(a)+z*Math.sin(a),z:-x*Math.sin(a)+z*Math.cos(a)};}
export function snap(piece,pieces,enabled=true) {
  if(!enabled||!['ladder','slide'].includes(piece.kind))return {...piece,attached:null};
  let best=null,dist=1.65;
  for(const node of pieces.filter(p=>p.kind==='platform'))for(let side=0;side<4;side++){
    const angle=(node.angle+side*Math.PI/2)%tau, offset=rotated(0,piece.kind==='slide'?2.39:1.64,angle);
    const x=node.x+offset.x,z=node.z+offset.z;
    if(Math.abs(x)>limits.edge||Math.abs(z)>limits.edge)continue;
    // A port can hold one piece, regardless of its length.
    if(pieces.some(p=>p.id!==piece.id&&p.attached===node.id&&Math.abs(Math.sin((p.angle-angle)/2))<.01))continue;
    const d=Math.hypot(piece.x-x,piece.z-z);
    if(d<dist){dist=d;best={...piece,x,z,angle,attached:node.id};}
  }
  return best??{...piece,attached:null};
}
export function moveGroup(pieces,id,target) {
  const base=pieces.find(p=>p.id===id);
  if(!base)return pieces;
  const group=pieces.map(p=>{
    if(p.id===id)return {...p,...target};
    if(p.attached!==id)return p;
    const a=target.angle-base.angle, d=rotated(p.x-base.x,p.z-base.z,a);
    return {...p,x:target.x+d.x,z:target.z+d.z,angle:(p.angle+a)%tau};
  });
  return group.some(p=>Math.abs(p.x)>limits.edge||Math.abs(p.z)>limits.edge)?pieces:group;
}
export function surprise(seed) {
  let n=seed>>>0;
  const rnd=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
  const flip=rnd()<.5?-1:1,jitter=()=>rnd()*2-1;
  const pieces=[];
  const put=(kind,x,z,angle=0,attached=null)=>pieces.push({id:pieces.length+1,kind,x,z,angle,attached,built:false});
  put('river',-10*flip,-2+jitter());
  put('bridge',-10*flip,pieces[0].z);
  put('mountain',10*flip,-11+jitter(),rnd()*tau);
  put('cottage',-2*flip,-7+jitter(),.25*flip);
  put('rock',7*flip,-11+jitter());
  put('platform',4*flip,3);
  put('ladder',4*flip,4.64,0,6);
  put('slide',4*flip,.61,Math.PI,6);
  for(const [x,z] of [[-3,8],[5,11],[12,6]])put('trail',x*flip,z+jitter());
  return {format:1,pieces};
}
export function traversal(piece) {
  const transform=(z,y)=>{const v=rotated(0,z,piece.angle);return {x:piece.x+v.x,y,z:piece.z+v.z};};
  return {low:transform(piece.kind==='slide'?1.22:.3,0),high:transform(piece.kind==='slide'?-1.44:-.47,2.12)};
}
