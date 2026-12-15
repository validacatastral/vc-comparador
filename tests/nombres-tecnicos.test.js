/* Técnico desde el nombre de pestaña: nombres cortados a 31 caracteres por Excel, VAL_TITULARES_1..4,
   COMPARTIDO/TODOS/NOMBRE, columna ENCARGADO y asignaciones guardadas. Nombres sintéticos; sin datos reales.
   Uso: node tests/nombres-tecnicos.test.js */
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const {cut,stubs,src}=require('./estado-final-helper');
const T=vm.runInNewContext(stubs+src+'\n'+[
  cut('function c2state','function c2files'),cut('function c2assign','function asgRender'),
  'var ASG={};function asgRead(p){return ASG[p]||{};}',
  '({leer:c2read,tec:c2technician,full:c2fullTechs,assign:c2assign,setAsg:a=>{ASG=a;}})'
].join('\n'),{XLSX:{utils:{decode_range:()=>({s:{r:0,c:0},e:{r:1,c:2}}),encode_cell:({r,c})=>String.fromCharCode(65+c)+(r+1),format_cell:x=>String(x.v)}}});
function libro(hojas,encargado){
  const Sheets={};hojas.forEach(n=>{Sheets[n]={'!ref':'A1:C2',A1:{t:'s',w:'CRC'},B1:{t:'s',w:'Estado'},C1:{t:'s',w:encargado==null?'Otra':'Encargado'},
    A2:{t:'s',w:'000001010010010101010011'},B2:{t:'s',w:'APLICA'},C2:{t:'s',w:encargado||''}};});
  return T.leer({SheetNames:hojas,Sheets},'260000001_sintetico.xlsx');
}
const tecs=(f)=>Object.fromEntries(f.rows.map(r=>[r.sheet,r.tecnico]));
const PISO='VAL_PISO_CATEGORIA_TECHO-(';
const corta=n=>(PISO+n).slice(0,31);
assert.equal(corta('CARLOS').length,31);assert.equal(corta('CARLOS'),'VAL_PISO_CATEGORIA_TECHO-(CARLO');

// A) nombre cortado: se completa con la única coincidencia por prefijo del mismo archivo
assert.deepEqual(tecs(libro(['VAL_CRC-(CARLOS)',corta('CARLOS')])),{'VAL_CRC-(CARLOS)':'CARLOS',[corta('CARLOS')]:'CARLOS'});
assert.deepEqual(tecs(libro(['VAL_USOS-(TECNICOZETA)',corta('TECNICOZETA')]))[corta('TECNICOZETA')],'TECNICOZETA');
// cero coincidencias: queda el texto actual
assert.equal(tecs(libro(['VAL_CRC-(LUIS)',corta('CARLOS')]))[corta('CARLOS')],'CARLO');
assert.equal(tecs(libro([corta('CARLOS')]))[corta('CARLOS')],'CARLO');
// varias coincidencias: queda el texto actual
assert.equal(tecs(libro(['VAL_CRC-(CARLOSA)','VAL_USOS-(CARLOSB)',corta('CARLOS')]))[corta('CARLOS')],'CARLO');
// el mismo técnico en varias pestañas cuenta una sola vez
assert.equal(tecs(libro(['VAL_CRC-(CARLOS)','VAL_USOS-(CARLOS)',corta('CARLOS')]))[corta('CARLOS')],'CARLOS');
// solo aplica a 31 caracteres con paréntesis abierto
assert.equal(T.tec('','VAL_CRC-(CARLO',['CARLOS']),'CARLO');
assert.equal(T.tec('','VAL_PISO_CATEGORIA_TECHO-(ANA)',['ANAMARIA']),'ANA');
// las pestañas cortadas no aportan nombres completos
assert.deepEqual(Array.from(T.full(['VAL_CRC-(CARLOS)',corta('CARLOS'),'Resumen','VAL_USOS-TODOS'])),['CARLOS']);

// B) VAL_TITULARES_1..4: técnico reconocido, validador VAL_TITULARES
for(const i of [1,2,3,4]){
  const f=libro(['VAL_TITULARES_'+i+'-(TECNICOA)']);
  assert.equal(f.rows[0].tecnico,'TECNICOA');assert.equal(f.rows[0].validator,'VAL_TITULARES');
}
assert.equal(T.tec('','VAL_TITULARES-(TECNICOA)'),'TECNICOA');

// COMPARTIDO = TODOS = NOMBRE → SIN ASIGNAR
for(const s of ['COMPARTIDO','TODOS','NOMBRE','(COMPARTIDO)'])assert.equal(T.tec('','VAL_CRC-'+s),'SIN ASIGNAR');
assert.equal(T.tec('','VAL_TITULARES_2-(COMPARTIDO)'),'SIN ASIGNAR');

// ENCARGADO manda sobre la pestaña (también en pestañas cortadas)
assert.equal(tecs(libro(['VAL_CRC-(CARLOS)',corta('CARLOS')],'Tecnico B'))[corta('CARLOS')],'TECNICOB');
assert.equal(libro(['VAL_TITULARES_1-(TECNICOA)'],'Otro Tec').rows[0].tecnico,'OTROTEC');

// Asignaciones guardadas: solo llenan SIN ASIGNAR, igual que antes
T.setAsg({'260000001':{VAL_TITULARES:'tecnico c',VAL_CRC:'tecnico d'}});
const out=T.assign(libro(['VAL_TITULARES_1-(COMPARTIDO)','VAL_CRC-(CARLOS)']).rows);
assert.deepEqual(Array.from(out,r=>r.tecnico),['TECNICO C','CARLOS']);
console.log('Nombres de técnicos: cortados a 31, VAL_TITULARES_1..4, COMPARTIDO, ENCARGADO y asignaciones OK.');
