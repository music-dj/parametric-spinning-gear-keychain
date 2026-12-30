import fs from 'node:fs';
import opentype from 'opentype.js';
import {cad,solidPart} from './cad-core.mjs';
import {defaults} from './defaults.mjs';
export {defaults};
const fonts=new Map(),cache=new Map();
const chunkyTooth=JSON.parse(fs.readFileSync(new URL('./assets/chunky-tooth.json',import.meta.url))).points;
const files={'Baloo 2':'Baloo2.ttf',Fredoka:'Fredoka.ttf',Chewy:'Chewy.ttf',Coiny:'Coiny.ttf'};
export function settings(input={}){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid settings.');
 const s={...defaults,...input};
 if(typeof s.name_text!=='string'||!s.name_text.trim()||Array.from(s.name_text).length>20)throw Error('Enter a name with 1–20 characters.');
 if(!['Baloo 2','Fredoka','Chewy','Sniglet','Coiny','DejaVu Serif'].includes(s.font_choice)||!['Regular','Bold','ExtraBold'].includes(s.font_style))throw Error('Choose a listed font and style.');
 if(!['classic','chunky'].includes(s.gear_style))throw Error('Choose Classic or Chunky gears.');
 if(!['wide','compact'].includes(s.base_style))throw Error('Choose Wide or Compact base.');
 s.compact_base_width=Number(s.compact_base_width);if(!Number.isFinite(s.compact_base_width)||s.compact_base_width<12||s.compact_base_width>50)throw Error('Compact base width must be between 12 and 50 mm.');
 for(const [k,min,max]of [['letter_size',3,30],['letter_depth',.2,5],['letter_boldness',0,1],['gear_module',.6,4],['gear_teeth',6,40],['gear_thickness',2,15],['top_cap_thickness',.4,5],['mesh_clearance',0,3],['spin_angle',0,360],['axle_dia',2,14],['axle_clearance',.05,1.5],['base_thickness',1,10],['standoff_height',.1,3],['axle_lip_height',.3,3],['axle_lip_overhang',.2,2.5],['split_slot_width',.3,3],['loop_outer_dia',6,30],['loop_inner_dia',2,20],['base_padding',1,10]]){
  s[k]=Number(s[k]);if(!Number.isFinite(s[k])||s[k]<min||s[k]>max)throw Error(`${k} must be between ${min} and ${max}.`);
 }
 if(!Number.isInteger(s.gear_teeth)||s.gear_teeth%2)throw Error('Gear teeth must be an even whole number.');
 if(s.gear_thickness-s.top_cap_thickness<=s.axle_lip_height+.5)throw Error('Increase gear thickness or reduce the top cap / axle lip height.');
 if(s.loop_outer_dia-s.loop_inner_dia<2)throw Error('The loop needs a wall of at least 1 mm.');
 if(s.split_slot_width>s.axle_dia-1)throw Error('Reduce the split slot width to keep the axle strong.');
 if(s.base_style==='compact'&&s.compact_base_width/2<Math.max(s.loop_inner_dia/2+3.3,s.axle_dia/2+1.8))throw Error('Increase compact base width or reduce the hole / axle diameter.');
 const rootRadius=s.gear_teeth*s.gear_module/2-1.25*s.gear_module-s.mesh_clearance/4;
 if(rootRadius<(s.axle_dia+s.axle_lip_overhang+2*s.axle_clearance)/2+.8)throw Error('The socket is too wide for the gear. Increase module / teeth or reduce axle diameter.');
 if(!['plate','assembled'].includes(s.view_mode)||!['all','layer1_base','layer2_gears','layer3_letters'].includes(s.export_layer)||!['fast','3d'].includes(s.previewMode)||!['iso','side','top'].includes(s.view))throw Error('Choose a listed layout, layer and preview mode.');
 for(const k of ['base_color','gear_color','letter_color'])if(!/^#[a-f\d]{6}$/i.test(s[k]))throw Error('Choose valid colors.');
 return s;
}
function fontFor(s){
 const filename=s.font_choice==='DejaVu Serif'?(s.font_style==='Regular'?'DejaVuSerif.ttf':'DejaVuSerif-Bold.ttf'):s.font_choice==='Sniglet'?(s.font_style==='Regular'?'Sniglet-Regular.ttf':'Sniglet-ExtraBold.ttf'):files[s.font_choice];
 if(!fonts.has(filename)){const bytes=fs.readFileSync(new URL('./assets/fonts/'+filename,import.meta.url));fonts.set(filename,opentype.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)));}
 const font=fonts.get(filename),weight={Regular:400,Bold:700,ExtraBold:800}[s.font_style],axis=font.tables.fvar?.axes.find(a=>a.tag==='wght');
 if(axis)font.variation.set({wght:Math.min(axis.maxValue,Math.max(axis.minValue,weight))});
 return {font,weightFallback:axis?weight>axis.maxValue:!['Sniglet','DejaVu Serif'].includes(s.font_choice)&&s.font_style!=='Regular'};
}
export function gearProfile(s,segments=64){
 if(s.gear_style==='chunky'){
  const pitch=s.gear_module*s.gear_teeth/2,step=2*Math.PI/s.gear_teeth,points=[];
  for(let i=0;i<s.gear_teeth;i++)for(const [phase,delta]of chunkyTooth.slice(0,-1)){const angle=(i+phase)*step,r=pitch+s.gear_module*delta-s.mesh_clearance/4;points.push([r*Math.cos(angle),r*Math.sin(angle)]);}
  return new cad.CrossSection([points],'NonZero');
 }
 const pitch=s.gear_module*s.gear_teeth/2,outer=pitch+s.gear_module-s.mesh_clearance/4,root=pitch-1.25*s.gear_module-s.mesh_clearance/4;
 const items=[cad.CrossSection.circle(root,segments)],step=2*Math.PI/s.gear_teeth;
 for(let i=0;i<s.gear_teeth;i++)items.push(new cad.CrossSection([[root,-.28],[outer,-.14],[outer,.14],[root,.28]].map(([r,a])=>[r*Math.cos((i+a)*step),r*Math.sin((i+a)*step)])));
 const result=cad.CrossSection.union(items);items.forEach(p=>p.delete());return result;
}
export async function generate(input={},fast=false){
 const s=settings(input),key=JSON.stringify({...s,view:undefined,previewMode:undefined,fast});if(cache.has(key))return {...structuredClone(cache.get(key)),settings:s};
 const owned=[],own=x=>(owned.push(x),x),M=cad.Manifold,CS=cad.CrossSection,segments=fast?32:64,warnings=[],parts=[],stlParts=[],{font,weightFallback}=fontFor(s);
 try{
  const chars=Array.from(s.name_text),count=chars.length,pitch=s.gear_module*s.gear_teeth,outerDia=pitch+2*s.gear_module,centerDist=pitch+s.mesh_clearance,span=(count-1)*centerDist;
  const depth=s.gear_thickness-s.top_cap_thickness,shaftHeight=s.standoff_height+depth-s.axle_lip_height-.25,bore=s.axle_dia+2*s.axle_clearance,undercut=bore+s.axle_lip_overhang;
  if(weightFallback)warnings.push(`${s.font_choice} uses its closest available native weight; Letter boldness remains adjustable.`);
  const union=items=>own(M.union(items)),circle=(r,x=0,y=0)=>own(CS.circle(r,segments).translate([x,y]));
  const cylinder=(h,d,x=0,y=0,z=0,dTop=d)=>own(M.cylinder(h,d/2,dTop/2,segments).translate([x,y,z]));
  let basePlate;
  if(s.base_style==='compact'){
   // Reference: 15.5 mm pill, an integrated hole 2.5 mm left of the end-arc center, and a small lower chamfer.
   const radius=s.compact_base_width/2,left=-s.loop_outer_dia/2-radius/2,loopX=left-2.5;
   const frame=own(CS.hull([circle(radius,left),circle(radius,span)]));
   const lower=own(M.hull([cylinder(.4,2*(radius-.16),left,0,0,2*radius),cylinder(.4,2*(radius-.16),span,0,0,2*radius)]));
   const upper=own(frame.extrude(s.base_thickness-.4).translate([0,0,.4]));
   const hole=cylinder(s.base_thickness+.2,s.loop_inner_dia,loopX,0,-.1),chamfer=cylinder(.5,s.loop_inner_dia+.4,loopX,0,0,s.loop_inner_dia);
   basePlate=own(union([lower,upper]).subtract(union([hole,chamfer])));
  }else{
   const frameRadius=outerDia/2+s.base_padding,loopX=-frameRadius-s.loop_outer_dia/2+2;
   const frame=own(CS.hull([circle(frameRadius),circle(frameRadius,span)])),ringOuter=circle(s.loop_outer_dia/2,loopX),ringInner=circle(s.loop_inner_dia/2,loopX);
   const baseProfile=own(own(frame.add(ringOuter)).subtract(ringInner));basePlate=own(baseProfile.extrude(s.base_thickness));
  }
  const collar=cylinder(s.standoff_height,s.axle_dia+2),shaft=cylinder(shaftHeight,s.axle_dia),lip1=cylinder(s.axle_lip_height*.55,s.axle_dia,0,0,shaftHeight,s.axle_dia+s.axle_lip_overhang),lip2=cylinder(s.axle_lip_height*.45,s.axle_dia+s.axle_lip_overhang,0,0,shaftHeight+s.axle_lip_height*.55,s.axle_dia-.6);
  const slotWidth=s.axle_dia+s.axle_lip_overhang+1,slot=own(M.cube([slotWidth,s.split_slot_width,shaftHeight+s.axle_lip_height+1]).translate([-slotWidth/2,-s.split_slot_width/2,s.standoff_height+.15]));
  const axle=own(union([collar,shaft,lip1,lip2]).subtract(slot));
  const base=union([basePlate,...chars.map((_,i)=>own(axle.translate([i*centerDist,0,s.base_thickness])))]);
  const profile=own(gearProfile(s,segments)),gearBlank=own(profile.extrude(s.gear_thickness));
  const entry=cylinder(depth-s.axle_lip_height,bore,0,0,-.1),groove=cylinder(s.axle_lip_height+.25,undercut,0,0,depth-s.axle_lip_height-.15),chamfer=cylinder(.6,bore+.9,0,0,-.05,bore);
  const gear=own(gearBlank.subtract(union([entry,groove,chamfer])));
  function letter(ch){
   if(!ch.trim())return null;
   if(font.charToGlyphIndex(ch)===0)throw Error(`The selected font does not contain “${ch}”.`);
   const loops=[];let loop=[],p=[0,0];const close=()=>{if(loop.length>2)loops.push(loop);loop=[];};
   for(const c of font.getPath(ch,0,0,s.letter_size/.72).commands){
    if(c.type==='M'){close();p=[c.x,-c.y];loop.push(p);}else if(c.type==='L'){p=[c.x,-c.y];loop.push(p);}
    else if(c.type==='Q'||c.type==='C'){
     const a=p,b=[c.x1,-c.y1],d=[c.x,-c.y],r=c.type==='C'?[c.x2,-c.y2]:d,n=Math.max(5,Math.ceil((Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(d[0]-b[0],d[1]-b[1]))/(fast?.16:.06)));
     for(let i=1;i<=n;i++){const t=i/n,u=1-t;loop.push(c.type==='Q'?[u*u*a[0]+2*u*t*b[0]+t*t*d[0],u*u*a[1]+2*u*t*b[1]+t*t*d[1]]:[u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*r[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*r[1]+t*t*t*d[1]]);}p=d;
    }else if(c.type==='Z')close();
   }close();if(!loops.length)return null;
   let shape=own(new CS(loops,'NonZero'));const b=shape.bounds();shape=own(shape.translate([-(b.min[0]+b.max[0])/2,-(b.min[1]+b.max[1])/2]));
   if(s.letter_boldness)shape=own(shape.offset(s.letter_boldness,'Round',2,segments));
   const overhang=own(shape.subtract(profile));if(overhang.area()>.01&&!warnings.includes('Some letters extend past the gear. Reduce letter size or boldness.'))warnings.push('Some letters extend past the gear. Reduce letter size or boldness.');
   return own(shape.extrude(s.letter_depth));
  }
  const selected=s.export_layer,includeBase=selected==='all'||selected==='layer1_base',includeGears=selected==='all'||selected==='layer2_gears',includeLetters=selected==='all'||selected==='layer3_letters';
  const solids=[];if(includeBase)solids.push({solid:base,name:'Base and snap axles',role:'base',color:s.base_color});
  for(let i=0;i<count;i++){
   const x=s.view_mode==='assembled'?i*centerDist:i*(outerDia+4),y=s.view_mode==='assembled'?0:-(outerDia+10),z=s.view_mode==='assembled'?s.base_thickness+s.standoff_height+.05:0;
   const angle=(i%2?180/s.gear_teeth:0)+(i%2?-1:1)*s.spin_angle,g=own(gear.rotate([0,0,angle]).translate([x,y,z])),l=includeLetters?letter(chars[i]):null,raised=l?own(l.translate([x,y,z+s.gear_thickness])):null;
   if(includeGears)solids.push({solid:g,name:`Gear ${i+1}`,role:'gear',color:s.gear_color});
   if(raised)solids.push({solid:raised,name:`Letter ${i+1} ${chars[i]}`,role:'letter',color:s.letter_color});
   if(!fast&&(includeGears||raised)){const whole=includeGears&&raised?union([g,raised]):includeGears?g:raised;stlParts.push({solid:whole,name:`Gear letter ${i+1}`,role:'gear',color:s.gear_color});}
  }
  if(!solids.length)throw Error('This selection has no printable letters.');
  const bounds=solids.map(p=>p.solid.boundingBox()),min=[0,1,2].map(k=>Math.min(...bounds.map(b=>b.min[k]))),max=[0,1,2].map(k=>Math.max(...bounds.map(b=>b.max[k]))),shift=[-(min[0]+max[0])/2,-(min[1]+max[1])/2,-min[2]];
  const convert=(p)=>{const solid=own(p.solid.translate(shift));if(!fast)return solidPart(solid,p.name,p.role,p.color,[0,0,0]);const mesh=solid.getMesh();return {name:p.name,role:p.role,color:p.color,pivot:[0,0,0],vertices:new Float32Array(mesh.vertProperties),triangles:new Uint32Array(mesh.triVerts)};};
  parts.push(...solids.map(convert));
  if(!fast){if(includeBase)stlParts.unshift({solid:base,name:'Base and snap axles',role:'base',color:s.base_color});}
  const model={text:s.name_text,settings:s,parts,dimensions:max.map((n,i)=>n-min[i]),fast,warnings,...(!fast?{stlParts:stlParts.map(convert)}:{})};
  cache.set(key,structuredClone(model));if(cache.size>12)cache.delete(cache.keys().next().value);return model;
 }finally{owned.reverse().forEach(x=>x.delete());}
}
export const preview=input=>generate(input,true);
