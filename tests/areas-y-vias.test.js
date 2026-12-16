/* Áreas y vías: los ajustes de área de los editores solo cuentan en validadores de área (o en OTRO CAMBIO que menciona área),
   dentro del mismo lote; los cambios de vía / numeración se ignoran salvo que el mapa de la fila los observe.
   También: nombres de pestaña con guion dentro del paréntesis. Motor real (compareCtx + c2rows), datos sintéticos.
   Uso: node tests/areas-y-vias.test.js */
'use strict';
var vm=require('vm'),assert=require('assert');
var H=require('./estado-final-helper');
var T=vm.runInNewContext(H.stubs+H.src+'\n'+H.cut('function c2state','function c2files')+
  '\n({set:function(b,f){BOARD=b;FILES=f;},c2rows:c2rows,compareCtx:compareCtx,bucket:c2bucket,val:c2val,tec:c2technician,OTRO_LOTE:C2_OTRO_CAMBIO_LOTE});');

var KEY='Código de Referencia Catastral';
var HUA=[KEY,'Área De Terreno Verificada (M2)','Código De Uso','Número Municipal','Condición del Titular'];
var HCON=[KEY,'N° Piso','Área Verificada','Techo'];
var HREC=[KEY,'Recapitulación Edificas - % Area ocupada','Recapitulación Edificas - Area terreno ocupada'];
function o(h,v){var r={};h.forEach(function(c,i){r[c]=v[i];});return r;}
/* Unidad k con valores por defecto; c = cambios {terreno, area, uso, municipal, rec}. */
function unidad(k,c){c=c||{};return {UA:[o(HUA,[k,c.terreno||'120.50',c.uso||'010101',c.municipal||'123','PROPIETARIO'])],
  CON:[o(HCON,[k,'1',c.area||'80.00','LOSA'])],REC:[o(HREC,[k,c.rec||'50.00','60.25'])]};}
function board(antes,despues){
  return [['UA',HUA],['CON',HCON],['REC',HREC]].map(function(p){var x={preset:{id:p[0],key:KEY},A:{headers:p[1],rows:[]},B:{headers:p[1],rows:[]}};
    antes.forEach(function(u){x.A.rows=x.A.rows.concat(u[p[0]]);});despues.forEach(function(u){x.B.rows=x.B.rows.concat(u[p[0]]);});x.RES=T.compareCtx(x);return x;});
}
function fila(validator,code,state,obs,msg,piso){return {tecnico:'TEC SINTETICO',polygon:'260210019',sheet:validator,validator:validator,rawCode:code,partial:'',numeric:false,
  piso:piso||'',state:state,observation:obs||'',message:msg||'',revision:'',referencia:'',noState:false,inicial:{}};}
function run(b,rows){T.set(b,[{rows:rows}]);return T.c2rows();}
function sinArea(r,msg){var t=[r.result,r.change,r.changeView,r.campos,r.note,r.otraUnidad].join(' ¦ ');assert(!/[ÁA]rea/i.test(t),msg+': '+t);}

var L='15011235007009', U1=L+'0101010013', U2=L+'0101020017', OTRO='150112350070100101010014';
var base=[unidad(U1),unidad(U2),unidad(OTRO)];
var r;

// 1) VAL_CRC en NO APLICA + solo cambió el área construida o la de terreno → no sale como cambio (queda confirmado y no se lista).
for(var c of [{area:'95.00'},{terreno:'130.00'},{rec:'55.00'}]){
  r=run(board(base,[unidad(U1,c),unidad(U2),unidad(OTRO)]),[fila('VAL_CRC',U1,'NO APLICA')]);
  assert.strictEqual(r.length,0,'VAL_CRC NO APLICA + '+JSON.stringify(c)+': '+(r[0]&&r[0].result));
}
// 2) VAL_CATEGORIAS-AREAS_2 con FI.29.09, "categoría constructiva" + solo cambió el área → no cuenta.
r=run(board(base,[unidad(U1,{area:'95.00'}),unidad(U2),unidad(OTRO)]),[fila('VAL_CATEGORIAS-AREAS_2',U1,'APLICA','categoría constructiva','VAL_CATEGORIAS-AREAS_2: Verificar, ECC y categorías constructivas (FI.29.09)','1')]);
assert.strictEqual(r[0].result.indexOf('⚠ SIN CAMBIO EN SICUN'),0,'29.09: '+r[0].result);sinArea(r[0],'29.09');
// 3) VAL_CATEGORIAS-AREAS (FI.31.02) en APLICA + cambió el área → sí cuenta.
r=run(board(base,[unidad(U1,{area:'95.00'}),unidad(U2),unidad(OTRO)]),[fila('VAL_CATEGORIAS-AREAS',U1,'APLICA','','VAL_CATEGORIAS-AREAS: Verificar, área construida (FI.31.02)','1')]);
assert.strictEqual(r[0].result,'✔ VERIFICADO','31.02: '+r[0].result);assert(/CON · Área Verificada: 80.00 → 95.00/.test(r[0].change),r[0].change);
// 4) VAL_RECAPITULACION_AREA en APLICA + cambió REC → sí cuenta.
r=run(board(base,[unidad(U1,{rec:'55.00'}),unidad(U2),unidad(OTRO)]),[fila('VAL_RECAPITULACION_AREA',U1,'APLICA')]);
assert.strictEqual(r[0].result,'✔ VERIFICADO','REC: '+r[0].result);assert(/REC · Recapitulación Edificas - % Area ocupada/.test(r[0].change),r[0].change);
// VAL_AREA_TERR_PISO (nivel lote) también cuenta el área de terreno.
r=run(board(base,[unidad(U1,{terreno:'130.00'}),unidad(U2),unidad(OTRO)]),[fila('VAL_AREA_TERR_PISO',U1,'APLICA')]);
assert.strictEqual(r[0].result,'✔ VERIFICADO','AREA_TERR_PISO: '+r[0].result);
// 5) VAL_CRC en OTRO CAMBIO, "SE MODIFICA LAS AREAS OCUPADAS" + cambió el área en otra unidad del lote → la encuentra.
r=run(board(base,[unidad(U1),unidad(U2,{area:'95.00'}),unidad(OTRO)]),[fila('VAL_CRC',U1,'OTRO CAMBIO','SE MODIFICA LAS AREAS OCUPADAS')]);
assert.strictEqual(r[0].result,T.OTRO_LOTE,'otra unidad: '+r[0].result);assert(r[0].otraUnidad.indexOf(U2)===0&&/Área Verificada/.test(r[0].otraUnidad),r[0].otraUnidad);
// Con la mención en la propia unidad también cuenta (metraje / m2, sin tildes ni mayúsculas).
for(var obs of ['se corrigió el METRAJE','ajuste de m2','Área ocupada']){
  r=run(board(base,[unidad(U1,{terreno:'130.00'}),unidad(U2),unidad(OTRO)]),[fila('VAL_CRC',U1,'OTRO CAMBIO',obs)]);
  assert.strictEqual(r[0].result,'✔ CAMBIÓ','mención «'+obs+'»: '+r[0].result);
}
// 6) El mismo cambio en otro lote → no cuenta.
r=run(board(base,[unidad(U1),unidad(U2),unidad(OTRO,{area:'95.00'})]),[fila('VAL_CRC',U1,'OTRO CAMBIO','SE MODIFICA LAS AREAS OCUPADAS')]);
assert.strictEqual(r[0].result.indexOf('⚠ SIN CAMBIO EN SICUN'),0,'otro lote: '+r[0].result);sinArea(r[0],'otro lote');
// 7) Cambió área y también uso → solo se muestra el uso.
r=run(board(base,[unidad(U1,{area:'95.00',terreno:'130.00',uso:'020202'}),unidad(U2),unidad(OTRO)]),[fila('VAL_USO_PISO',U1,'APLICA')]);
assert.strictEqual(r[0].result,'✔ VERIFICADO','uso: '+r[0].result);assert(/UA · Código De Uso: 010101 → 020202/.test(r[0].change),r[0].change);sinArea(r[0],'uso');
// 8) Solo cambió la vía (numeración municipal) → no sale como cambio.
r=run(board(base,[unidad(U1,{municipal:'456'}),unidad(U2),unidad(OTRO)]),[fila('VAL_USO_PISO',U1,'APLICA'),fila('VAL_CRC',U1,'NO APLICA')]);
assert.strictEqual(r.length,1,'NO APLICA con solo vía no debe listarse');assert.strictEqual(r[0].result.indexOf('⚠ SIN CAMBIO EN SICUN'),0,'vía: '+r[0].result);
assert(!/Municipal/.test([r[0].change,r[0].note,r[0].campos].join(' ')),r[0].note);
// 9) OTRO CAMBIO sin mención de área y solo cambió el área → no sugerir NO APLICA; nota de ajuste de editores.
r=run(board(base,[unidad(U1,{area:'95.00'}),unidad(U2),unidad(OTRO)]),[fila('VAL_CRC',U1,'OTRO CAMBIO','se corrige el piso')]);
assert.strictEqual(r[0].result.indexOf('⚠ SIN CAMBIO EN SICUN'),0,r[0].result);
assert(/Solo cambió el área \(ajuste de editores\); revisar la observación/.test(r[0].note),r[0].note);assert(!/debería ser NO APLICA/.test(r[0].note),r[0].note);
// Sin ningún cambio sigue la sugerencia de siempre.
r=run(board(base,base),[fila('VAL_CRC',U1,'OTRO CAMBIO','se corrige el piso')]);
assert(/debería ser NO APLICA/.test(r[0].note)&&!/Solo cambió el área/.test(r[0].note),r[0].note);

// 10) Pestañas: guion dentro del paréntesis del técnico.
assert.strictEqual(T.val('VAL_CRC-(CARLOS- ERIKA)'),'VAL_CRC');assert.strictEqual(T.tec('','VAL_CRC-(CARLOS- ERIKA)'),'CARLOS-ERIKA');
assert.strictEqual(T.val('VAL_CATEGORIAS-AREAS_2-(X)'),'VAL_CATEGORIAS-AREAS_2');assert.strictEqual(T.tec('','VAL_CATEGORIAS-AREAS_2-(X)'),'X');
assert.strictEqual(T.val('VAL_CRC-TODOS'),'VAL_CRC');assert.strictEqual(T.tec('','VAL_CRC-TODOS'),'SIN ASIGNAR');
assert.strictEqual(T.val('VAL_PISO_CATEGORIA_TECHO-(CARLO'),'VAL_PISO_CATEGORIA_TECHO');assert.strictEqual(T.tec('','VAL_PISO_CATEGORIA_TECHO-(CARLO',['CARLOS']),'CARLOS');
assert.strictEqual(T.tec('','VAL_PISO_CATEGORIA_TECHO-(ANA-L',['ANA-LUZ']),'ANA-LUZ');
assert.strictEqual(T.val('VAL_TITULARES_2-(CARLOS- ERIKA)'),'VAL_TITULARES');assert.strictEqual(T.tec('','VAL_TITULARES_2-(CARLOS- ERIKA)'),'CARLOS-ERIKA');
console.log('Áreas y vías: solo cuentan donde corresponde, dentro del lote; pestañas con guion en el técnico OK.');
