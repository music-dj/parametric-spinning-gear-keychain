import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {defaults} from './defaults.mjs';
import {sections} from './config.mjs';
const $=id=>document.getElementById(id),fields=sections.flatMap(([,items])=>items);
let model=null,ticket=0,busy=false,view='iso',meshes=[];
for(const [name,items]of sections){
 const section=document.createElement('details'),summary=document.createElement('summary');summary.textContent=name;section.open=name==='Name & text';section.append(summary);
 for(const f of items){
  const label=document.createElement('label'),input=document.createElement(f.type==='select'?'select':'input');label.htmlFor=f.key;label.textContent=f.label;input.id=f.key;
  if(f.type==='select')for(const [value,text]of f.options){const o=document.createElement('option');o.value=value;o.textContent=text;input.append(o);}
  else{input.type=f.type||'number';if(input.type==='number'){input.min=f.min;input.max=f.max;input.step=f.step;}if(input.type==='checkbox')label.className='check';}
  if(f.key==='name_text'){input.maxLength=20;input.autocomplete='off';input.spellcheck=false;}
  input.addEventListener('input',()=>{if(f.key==='gear_style')stageGearPreset(input.value);if(f.key==='base_style')stageBasePreset(input.value);dirty();});label.append(input);section.append(label);
 }if(name==='Gear settings'){const hint=document.createElement('p');hint.className='hint';hint.textContent='Gear and base styles are independent editable presets. Adjust any value, then press Generate.';section.append(hint);}if(name==='Keychain loop'){const hint=document.createElement('p');hint.className='hint';hint.textContent='Compact base integrates the ring hole into a smaller pill. Base padding applies only to the wide base.';section.append(hint);}$('fields').append(section);
}
function stageGearPreset(style){const preset=style==='chunky'?{gear_teeth:10,gear_module:1.4,gear_thickness:7.4,letter_depth:.6,letter_size:7,font_choice:'DejaVu Serif',font_style:'Bold'}:{gear_teeth:12,gear_module:1.5,gear_thickness:5,letter_depth:1.2,letter_size:9.5,font_choice:'Baloo 2',font_style:'Bold'};for(const [key,value]of Object.entries(preset))$(key).value=value;}
function stageBasePreset(style){const preset=style==='compact'?{compact_base_width:15.5,base_thickness:2.8,loop_inner_dia:5.2}:{base_thickness:2.6,loop_inner_dia:6};for(const [key,value]of Object.entries(preset))$(key).value=value;}
function syncBase(){const compact=$('base_style').value==='compact';$('compact_base_width').disabled=!compact;$('base_padding').disabled=compact;}
function values(){const s={previewMode:$('previewMode').value,view};for(const f of fields){const el=$(f.key);s[f.key]=el.type==='checkbox'?el.checked:el.type==='number'?(el.value===''?NaN:Number(el.value)):el.value;}return s;}
function apply(s){for(const [k,v]of Object.entries(s)){const el=$(k);if(el){if(el.type==='checkbox')el.checked=v;else el.value=v;}}view=s.view||'iso';syncBase();}
function enabled(value){for(const id of ['save','export3mf','exportStl'])$(id).disabled=!value;}
function dirty(){++ticket;syncBase();enabled(false);$('status').textContent='Settings changed. Press Generate to update the design.';}
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.1,4000);camera.up.set(0,0,1);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0,0);$('viewport').append(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=15;controls.maxDistance=1800;
scene.add(new THREE.HemisphereLight(0xffffff,0x69798c,1.9));const keyLight=new THREE.DirectionalLight(0xffffff,2.7);keyLight.position.set(-50,-60,100);scene.add(keyLight);const fill=new THREE.DirectionalLight(0xc2d6ff,.7);fill.position.set(60,80,50);scene.add(fill);
const grid=new THREE.GridHelper(600,120,0x49677d,0x2c4556);grid.rotation.x=Math.PI/2;grid.position.z=-.05;grid.material.transparent=true;grid.material.opacity=.16;scene.add(grid);
function resize(){const r=$('viewport').getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();if(model&&!model.fast)fit();}
new ResizeObserver(resize).observe($('viewport'));
function fit(){
 if(!model)return;const [w,d,h]=model.dimensions,target=h*.45;
 const distance=Math.max(w/camera.aspect,d,25)*2.05+15;
 controls.target.set(0,0,target);
 if(view==='top')camera.position.set(0,0,target+distance);
 else if(view==='side')camera.position.set(0,-distance,target);
 else camera.position.set(-w*.20,-distance*.76,target+distance*.62);
 controls.update();for(const id of ['iso','side','top'])$(id).setAttribute('aria-pressed',String(view===id));
}
async function fixedImage(){
 fit();renderer.render(scene,camera);$('staticPreview').src=renderer.domElement.toDataURL('image/png');await $('staticPreview').decode();$('staticPreview').hidden=false;renderer.domElement.hidden=true;
}
async function show(result){
 for(const mesh of meshes){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}meshes=[];
 for(const part of result.parts){
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(part.vertices),3));geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(part.triangles),1));geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:part.color,roughness:.48,metalness:0}));meshes.push(mesh);scene.add(mesh);
 }
 model=result;controls.enabled=!result.fast;controls.enableDamping=!result.fast;$('staticPreview').hidden=true;renderer.domElement.hidden=false;
 $('previewTitle').textContent=result.fast?'Fast static preview':'Interactive 3D preview';document.querySelector('.help').textContent=result.fast?'Fixed image · use Angled, Side or Top':'Drag to rotate · Scroll to zoom';
 fit();if(result.fast)await fixedImage();
 $('dimensions').textContent=result.dimensions.map(v=>v.toFixed(2)).join(' × ');
}
async function rebuild(){
 const id=++ticket,start=performance.now();busy=true;enabled(false);$('generate').disabled=true;$('busy').hidden=false;$('busy').textContent='Generating…';
 try{const result=await window.studio.generate(values());if(id!==ticket)return;await show(result);if(id!==ticket)return;window.lastGenerationMs=performance.now()-start;enabled(true);$('status').textContent=(result.warnings.join(' ')||'Ready to export.')+` · ${(window.lastGenerationMs/1000).toFixed(2)} s`;}
 catch(e){if(id===ticket)$('status').textContent=e.message;}
 finally{busy=false;$('busy').hidden=true;$('generate').disabled=false;window.initialComplete=true;}
}
$('generate').onclick=rebuild;$('previewMode').onchange=dirty;
for(const id of ['iso','side','top'])$(id).onclick=async()=>{view=id;fit();if(model?.fast)await fixedImage();};
$('reset').onclick=()=>{apply(defaults);dirty();};
$('load').onclick=async()=>{try{apply({...defaults,...await window.studio.loadSettings()});dirty();}catch(e){$('status').textContent=e.message;}};
$('save').onclick=async()=>{try{await window.studio.saveSettings(values());$('status').textContent='Settings saved. They will be restored next time.';}catch(e){$('status').textContent=e.message;}};
for(const [id,type]of [['exportStl','stl'],['export3mf','3mf']])$(id).onclick=async()=>{
 const exportTicket=ticket;enabled(false);$('generate').disabled=true;$('busy').textContent='Building full-quality print file…';$('busy').hidden=false;
 try{const file=await window.studio.export(type);if(file)$('status').textContent='Saved: '+file;}catch(e){$('status').textContent=e.message;}finally{$('busy').hidden=true;$('generate').disabled=false;enabled(!!model&&exportTicket===ticket);}
};
function animate(){requestAnimationFrame(animate);if(model&&!model.fast){controls.update();renderer.render(scene,camera);}}animate();
window.captureModel=()=>{fit();renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');};
window.verifyGear=async()=>{
 const initial=!!model?.fast&&!$('staticPreview').hidden,ms=window.lastGenerationMs,fieldsPresent=fields.every(f=>!!$(f.key));
 const old=$('staticPreview').src,oldMs=window.lastGenerationMs;
 $('name_text').value='ALEX';$('name_text').dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,850));
 const manual=old===$('staticPreview').src&&oldMs===window.lastGenerationMs&&$('exportStl').disabled;
 $('generate').click();while(busy)await new Promise(r=>setTimeout(r,30));const changed=model?.text==='ALEX'&&!$('exportStl').disabled,changedMs=window.lastGenerationMs;
 const beforePreset=$('staticPreview').src,paddingBefore=Number($('base_padding').value);
 $('gear_style').value='chunky';$('gear_style').dispatchEvent(new Event('input',{bubbles:true}));
 const presetStaged=$('staticPreview').src===beforePreset&&$('exportStl').disabled&&Number($('base_padding').value)===paddingBefore;
 await rebuild();const chunky=model?.settings.gear_style==='chunky'&&model.settings.gear_teeth===10&&model.settings.gear_module===1.4&&model.settings.gear_thickness===7.4&&model.settings.letter_depth===.6&&model.settings.font_choice==='DejaVu Serif'&&model.settings.font_style==='Bold';
 await window.studio.saveSettings(values());const chunkySettings=await window.studio.loadSettings();const chunkySaved=chunkySettings.gear_style==='chunky'&&chunkySettings.font_choice==='DejaVu Serif';
 const beforeBase=$('staticPreview').src;$('base_style').value='compact';$('base_style').dispatchEvent(new Event('input',{bubbles:true}));
 const compactStaged=$('staticPreview').src===beforeBase&&$('exportStl').disabled&&$('gear_style').value==='chunky'&&Number($('compact_base_width').value)===15.5&&Number($('base_thickness').value)===2.8&&Number($('loop_inner_dia').value)===5.2&&!$('compact_base_width').disabled&&$('base_padding').disabled;
 $('compact_base_width').value=16.2;dirty();await rebuild();const compact=model?.settings.base_style==='compact'&&model.settings.compact_base_width===16.2&&model.settings.gear_style==='chunky';
 await window.studio.saveSettings(values());const compactSettings=await window.studio.loadSettings();apply({...defaults,...compactSettings});const compactSaved=compactSettings.base_style==='compact'&&Number($('compact_base_width').value)===16.2&&$('gear_style').value==='chunky';
 $('gear_style').value='classic';$('gear_style').dispatchEvent(new Event('input',{bubbles:true}));const independent=$('base_style').value==='compact'&&Number($('base_thickness').value)===2.8;
 apply(defaults);await rebuild();const classic=model?.settings.gear_style==='classic'&&model.settings.gear_teeth===12&&model.settings.font_choice==='Baloo 2';
 const angle=$('staticPreview').src;await $('side').onclick();const side=$('staticPreview').src!==angle;await $('top').onclick();const top=$('staticPreview').src!==angle;await $('iso').onclick();
 $('view_mode').value='assembled';dirty();await rebuild();const assembled=model?.settings.view_mode==='assembled';
 $('spin_angle').value=25;dirty();await rebuild();const spin=model?.settings.spin_angle===25;
 $('export_layer').value='layer2_gears';dirty();await rebuild();const layer=model?.settings.export_layer==='layer2_gears'&&model.parts.length>0;
 apply({...defaults,name_text:'XEV'});await rebuild();const exported=await window.studioVerify.export();
 $('previewMode').value='3d';dirty();await rebuild();const rotatable=!model?.fast&&controls.enabled&&!renderer.domElement.hidden;
 await $('side').onclick();await window.studio.saveSettings(values());const saved=await window.studio.loadSettings();const persistence=saved.previewMode==='3d'&&saved.name_text==='XEV'&&saved.view==='side';
 apply(defaults);await rebuild();
 return {ok:initial&&fieldsPresent&&manual&&changed&&presetStaged&&chunky&&chunkySaved&&compactStaged&&compact&&compactSaved&&independent&&classic&&side&&top&&assembled&&spin&&layer&&exported&&rotatable&&persistence&&changedMs<2000,initial,fieldsPresent,manual,changed,presetStaged,chunky,chunkySaved,compactStaged,compact,compactSaved,independent,classic,side,top,assembled,spin,layer,exported,rotatable,persistence,initialMs:ms,changedMs,finalMs:window.lastGenerationMs,dimensions:model?.dimensions,fields:fields.map(f=>f.key)};
};
apply(defaults);if(!location.search.includes('verify')){try{apply({...defaults,...await window.studio.loadSettings()});}catch(e){console.warn(e);}}enabled(false);resize();await rebuild();
