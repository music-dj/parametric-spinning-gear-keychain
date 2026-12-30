const number=(key,label,min,max,step)=>({key,label,min,max,step});
export const sections=[
 ['Name & text',[
  {key:'name_text',label:'Name',type:'text'},
  {key:'font_choice',label:'Font',type:'select',options:['Fredoka','Chewy','Baloo 2','Sniglet','Coiny','DejaVu Serif'].map(x=>[x,x])},
  {key:'font_style',label:'Font style',type:'select',options:['Bold','ExtraBold','Regular'].map(x=>[x,x])},
  number('letter_size','Letter size (mm)',3,30,.1),number('letter_depth','Letter depth (mm)',.2,5,.1),number('letter_boldness','Letter boldness (mm)',0,1,.05),
 ]],
 ['Gear settings',[
  {key:'gear_style',label:'Gear style',type:'select',options:[['classic','Classic (original code)'],['chunky','Chunky (reference model)']]},
  {key:'base_style',label:'Base style',type:'select',options:[['wide','Wide (original base)'],['compact','Compact (second model)']]},
  number('gear_module','Gear module',.6,4,.05),number('gear_teeth','Gear teeth (even)',6,40,2),number('gear_thickness','Gear thickness (mm)',2,15,.1),number('top_cap_thickness','Solid top cap thickness (mm)',.4,5,.1),number('mesh_clearance','Mesh clearance (mm)',0,2,.05),number('spin_angle','Spin angle (degrees)',0,360,5),
 ]],
 ['Blind snap-fit axles',[
  number('axle_dia','Axle diameter (mm)',2,12,.1),number('axle_clearance','Axle radial clearance (mm)',.1,1,.05),number('base_thickness','Base thickness (mm)',1,10,.1),number('standoff_height','Standoff height (mm)',.2,3,.1),number('axle_lip_height','Retention lip height (mm)',.3,3,.1),number('axle_lip_overhang','Retention lip overhang (mm)',.2,2,.05),number('split_slot_width','Split slot width (mm)',.4,3,.1),
 ]],
 ['Keychain loop',[
  number('compact_base_width','Compact base width (mm)',12,50,.1),
  number('loop_outer_dia','Loop outer diameter (mm)',6,25,.1),number('loop_inner_dia','Loop inner diameter (mm)',2,15,.1),number('base_padding','Base padding (mm)',1,10,.1),
 ]],
 ['Layout & export',[
  {key:'view_mode',label:'Layout',type:'select',options:[['plate','Print plate — separate parts'],['assembled','Assembled — visual inspection']]},
  {key:'export_layer',label:'Export layer',type:'select',options:[['all','All layers'],['layer1_base','Layer 1 — base & axles'],['layer2_gears','Layer 2 — gears'],['layer3_letters','Layer 3 — letters']]},
 ]],
 ['Colors',[
  {key:'base_color',label:'Base color',type:'color'},
  {key:'gear_color',label:'Gear color',type:'color'},
  {key:'letter_color',label:'Letter color',type:'color'},
 ]],
];
