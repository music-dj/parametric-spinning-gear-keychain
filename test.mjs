import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generate,preview,settings,gearProfile} from './gear.mjs';
import {cad} from './cad-core.mjs';
import {encodeSTL,encode3MF} from './exporters.mjs';
import {unzipSync,strFromU8} from 'fflate';
const chunky={gear_style:'chunky',gear_teeth:10,gear_module:1.4,gear_thickness:7.4,letter_depth:.6,letter_size:7,font_choice:'DejaVu Serif'};
const fromPart=p=>{const mesh=new cad.Mesh({numProp:3,vertProperties:p.vertices,triVerts:p.triangles});mesh.merge();return new cad.Manifold(mesh);};
try{
 const reports=[];
 for(const input of [{},{view_mode:'assembled',spin_angle:25},{...chunky,name_text:'NAME'}, {...chunky,view_mode:'assembled',spin_angle:17},{base_style:'compact',compact_base_width:15.5,base_thickness:2.8,loop_inner_dia:5.2,export_layer:'layer1_base'}, {...chunky,base_style:'compact',compact_base_width:15.5,base_thickness:2.8,loop_inner_dia:5.2,view_mode:'assembled'},{export_layer:'layer1_base'},{export_layer:'layer2_gears'},{export_layer:'layer3_letters'}, {name_text:'A B',font_choice:'Fredoka'}]){
  const start=performance.now(),quick=await preview(input),fastMs=performance.now()-start;assert.ok(fastMs<2000);
  const model=await generate(input),solids=model.parts.map(fromPart);
  for(const solid of solids){assert.equal(solid.status(),'NoError');assert.ok(solid.volume()>.0001);}
  const base=model.parts.findIndex(p=>p.role==='base');
  if(base>=0){const pieces=solids[base].decompose();assert.equal(pieces.length,1,'Base and axles must be joined');pieces.forEach(p=>p.delete());if(model.settings.base_style==='compact'){const box=solids[base].boundingBox();assert.ok(Math.abs(box.max[1]-box.min[1]-model.settings.compact_base_width)<.001);const footprint=solids[base].slice(.6);assert.equal(footprint.toPolygons().length,2,'Compact base must have one integrated loop hole');footprint.delete();}}
  for(let i=0;i<model.parts.length;i++)if(model.parts[i].role==='gear'){
   const box=solids[i].boundingBox(),bottom=solids[i].slice(box.min[2]+.25),roof=solids[i].slice(box.max[2]-.05);
   assert.equal(bottom.toPolygons().length,2,'Blind socket entry missing');assert.equal(roof.toPolygons().length,1,'The gear top must have no axle hole');bottom.delete();roof.delete();
   if(base>=0&&model.settings.view_mode==='assembled'){const collision=solids[i].intersect(solids[base]);assert.ok(collision.volume()<.00001,'Axle collides with the assembled gear');collision.delete();}
  }
  for(const p of model.stlParts){const m=fromPart(p);assert.equal(m.status(),'NoError');m.delete();}
  const stl=encodeSTL(model),three=encode3MF(model);assert.ok(stl.length>84);
  const zip=unzipSync(three),colors=JSON.parse(strFromU8(zip['Metadata/project_settings.config'])).filament_colour;
  assert.equal(colors.length,new Set(model.parts.map(p=>p.color)).size);
  if(input.export_layer){const role={layer1_base:'base',layer2_gears:'gear',layer3_letters:'letter'}[input.export_layer];assert.ok(model.parts.every(p=>p.role===role));}
  for(let i=0;i<3;i++)assert.ok(Math.abs(quick.dimensions[i]-model.dimensions[i])<.15);
  if(!Object.keys(input).length||input.name_text==='NAME'){fs.mkdirSync(new URL('./examples/',import.meta.url),{recursive:true});const prefix=input.gear_style==='chunky'?'Chunky-NAME':'Classic-XEV';fs.writeFileSync(new URL('./examples/'+prefix+'.stl',import.meta.url),stl);fs.writeFileSync(new URL('./examples/'+prefix+'.3mf',import.meta.url),three);}
  solids.forEach(s=>s.delete());const report={input,fastMs,parts:model.parts.length,dimensions:model.dimensions,closed:true,blindRoof:true,colors};reports.push(report);console.log('PASS',JSON.stringify(report));
 }
 for(const options of [{},chunky]){
  const s=settings(options),p=gearProfile(s);let overlap=0;
  for(let angle=0;angle<=180/s.gear_teeth;angle++){const a=p.rotate(angle),b=p.rotate(180/s.gear_teeth-angle).translate([s.gear_module*s.gear_teeth+s.mesh_clearance,0]),collision=a.intersect(b);overlap=Math.max(overlap,collision.area());a.delete();b.delete();collision.delete();}
  assert.ok(overlap<.00001,'Interlocking teeth collide');p.delete();
 }
 for(const font_choice of ['Fredoka','Chewy','Baloo 2','Sniglet','Coiny','DejaVu Serif'])for(const font_style of ['Regular','Bold','ExtraBold']){const p=await preview({name_text:'A',font_choice,font_style});assert.equal(p.parts.length,3);}
 for(const invalid of [{name_text:''},{gear_teeth:11},{gear_style:'bad'},{base_style:'bad'},{base_style:'compact',compact_base_width:12,loop_inner_dia:8},{gear_thickness:2,top_cap_thickness:2},{axle_dia:14},{split_slot_width:3,axle_dia:2},{loop_inner_dia:12},{name_text:'😀'}])await assert.rejects(generate(invalid));
 fs.mkdirSync(new URL('./docs/',import.meta.url),{recursive:true});fs.writeFileSync(new URL('./docs/geometry-test.json',import.meta.url),JSON.stringify({ok:true,fontFamilies:6,fontStyles:3,meshCollisionFree:true,cases:reports},null,2));process.exit(0);
}catch(e){console.error(e.stack);process.exit(1);}
