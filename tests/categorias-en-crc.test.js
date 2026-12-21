/* Categorías en VAL_CRC (OTRO CAMBIO): "se actualiza categoría de ventana" cuenta el cambio de CON · Puertas y Ventanas / Techo /
   Muros y Columna como cambio declarado, en la propia unidad o en otra del mismo lote (nunca en otro lote). Si la observación menciona
   categoría y no cambió nada: mensaje propio, sin sugerir NO APLICA ni falso error. Motor real (compareCtx + c2rows), datos sintéticos.
   Uso: node tests/categorias-en-crc.test.js */
'use strict';
var vm=require('vm'),assert=require('assert');
var H=require('./estado-final-helper');
var T=vm.runInNewContext(H.stubs+H.src+'\n'+H.cut('function c2state','function c2files')+'\n'+H.cut('var PUB_OTRO_CAMPO','function pubPayload')+
  '\n({set:function(b,f){BOARD=b;FILES=f;},c2rows:c2rows,compareCtx:compareCtx,bucket:c2bucket,men:c2mencionaCategoria,detalle:c2SinCambioDetalle,pub:pubResultado,OTRO_LOTE:C2_OTRO_CAMBIO_LOTE});');

var KEY='Código de Referencia Catastral';
var HUA=[KEY,'Área De Terreno Verificada (M2)','Código De Uso','Número Municipal'];
var HCON=[KEY,'N° Piso','Área Verificada','Muros y Columna','Techo','Puertas y Ventanas'];
function o(h,v){var r={};h.forEach(function(c,i){r[c]=v[i];});return r;}
/* Unidad k; c = cambios {muros, techo, pv, area}. Categoría por defecto C-C-E. */
function unidad(k,c){c=c||{};return {UA:[o(HUA,[k,'120.50','010101','123'])],CON:[o(HCON,[k,'1',c.area||'80.00',c.muros||'C',c.techo||'C',c.pv||'E'])]};}
function board(antes,despues){
  return [['UA',HUA],['CON',HCON]].map(function(p){var x={preset:{id:p[0],key:KEY},A:{headers:p[1],rows:[]},B:{headers:p[1],rows:[]}};
    antes.forEach(function(u){x.A.rows=x.A.rows.concat(u[p[0]]);});despues.forEach(function(u){x.B.rows=x.B.rows.concat(u[p[0]]);});x.RES=T.compareCtx(x);return x;});
}
function fila(validator,code,state,obs,msg,piso){return {tecnico:'TEC SINTETICO',polygon:'999999999',sheet:validator,validator:validator,rawCode:code,partial:'',numeric:false,
  piso:piso||'',state:state,observation:obs||'',message:msg||'',revision:'',referencia:'',noState:false,inicial:{}};}
function run(b,rows){T.set(b,[{rows:rows}]);return T.c2rows();}
function todo(r){return [r.result,r.note,T.detalle(r),T.pub(r)].join(' ¦ ');}

/* Códigos sintéticos: U1 y U2 en el mismo lote, OTRO en el lote vecino. */
var L='99011199001001', U1=L+'0101010011', U2=L+'0101020012', OTRO='990111990010020101010013';
var base=[unidad(U1),unidad(U2),unidad(OTRO)];
var OBS='se actualiza categoría de ventana', r, x;

// 1) Ventana E → D en la propia unidad: ✔ CAMBIÓ y muestra el campo.
r=run(board(base,[unidad(U1,{pv:'D'}),unidad(U2),unidad(OTRO)]),[fila('VAL_CRC',U1,'OTRO CAMBIO',OBS)]);
assert.strictEqual(r[0].result,'✔ CAMBIÓ','propia unidad: '+r[0].result);
assert(/CON · Puertas y Ventanas/.test(r[0].campos)&&/CON · Puertas y Ventanas: E → D/.test(r[0].change),r[0].campos+' ¦ '+r[0].change);
assert(!/NO APLICA/.test(r[0].note),r[0].note);

// 2) En otra unidad del mismo lote: ✔ CAMBIÓ (otra unidad del lote).
r=run(board(base,[unidad(U1),unidad(U2,{pv:'D'}),unidad(OTRO)]),[fila('VAL_CRC',U1,'OTRO CAMBIO',OBS)]);
assert.strictEqual(r[0].result,T.OTRO_LOTE,'otra unidad: '+r[0].result);assert.strictEqual(r[0].result,'✔ CAMBIÓ (otra unidad del lote)');
assert(r[0].otraUnidad.indexOf(U2)===0&&/Puertas y Ventanas/.test(r[0].otraUnidad),r[0].otraUnidad);

// 3) En otro lote: sin cambio.
r=run(board(base,[unidad(U1),unidad(U2),unidad(OTRO,{pv:'D'})]),[fila('VAL_CRC',U1,'OTRO CAMBIO',OBS)]);
assert.strictEqual(r[0].result.indexOf('⚠ SIN CAMBIO EN SICUN'),0,'otro lote: '+r[0].result);
assert(!/Puertas y Ventanas/.test([r[0].campos,r[0].change,r[0].otraUnidad].join(' ')),r[0].change);

// 4) Menciona categoría y no cambió nada: mensaje nuevo, sin NO APLICA ni falso error (pantalla, exportación y publicación).
r=run(board(base,base),[fila('VAL_CRC',U1,'OTRO CAMBIO',OBS)]);
assert.strictEqual(r[0].result,'⚠ SIN CAMBIO EN SICUN','sin cambio: '+r[0].result);
assert.strictEqual(T.bucket(r[0].result),2,'sigue pendiente');
assert(/La observación dice que se cambió la categoría, pero en SICUN no cambió; revisar que se haya guardado/.test(r[0].note),r[0].note);
assert.strictEqual(T.detalle(r[0]),'⚠ Sin cambio en SICUN · La observación dice que se cambió la categoría, pero en SICUN no cambió; revisar que se haya guardado');
assert.strictEqual(T.pub(r[0]),T.detalle(r[0]));
assert(!/NO APLICA|falso error/i.test(todo(r[0])),todo(r[0]));
// Control: sin mención de categoría la sugerencia de siempre sigue.
r=run(board(base,base),[fila('VAL_CRC',U1,'OTRO CAMBIO','se corrige el piso')]);
assert(/debería ser NO APLICA/.test(r[0].note),r[0].note);

// 5) "TIENDA DE VENTA" (y "compra venta") con cambio de ventana: no cuenta.
for(var nv of ['TIENDA DE VENTA','compra venta del inmueble']){
  assert(!T.men(nv),'no es categoría: '+nv);
  r=run(board(base,[unidad(U1,{pv:'D'}),unidad(U2),unidad(OTRO)]),[fila('VAL_CRC',U1,'OTRO CAMBIO',nv)]);
  /* no es categoría declarada, pero el cambio es de la misma unidad: cuenta como campo no anotado (otro-cambio-cualquier-reporte) */
  assert.strictEqual(r[0].result,'✔ CAMBIÓ (campo no anotado)',nv+': '+r[0].result);
  assert(/Puertas y Ventanas/.test(r[0].campos),r[0].campos);
}

// 6) NO APLICA con cambio de ventana: resultado igual que hoy (mención o no, da lo mismo).
var noA=run(board(base,[unidad(U1,{pv:'D'}),unidad(U2),unidad(OTRO)]),[fila('VAL_CRC',U1,'NO APLICA','')]);
x=run(board(base,[unidad(U1,{pv:'D'}),unidad(U2),unidad(OTRO)]),[fila('VAL_CRC',U1,'NO APLICA',OBS)]);
assert.strictEqual(x.length,noA.length,'NO APLICA: filas');
if(noA.length){assert.strictEqual(x[0].result,noA[0].result);assert.strictEqual(x[0].campos,noA[0].campos);assert.strictEqual(x[0].change,noA[0].change);}
// APLICA tampoco cambia.
var ap=run(board(base,[unidad(U1,{pv:'D'}),unidad(U2),unidad(OTRO)]),[fila('VAL_CRC',U1,'APLICA','')]);
x=run(board(base,[unidad(U1,{pv:'D'}),unidad(U2),unidad(OTRO)]),[fila('VAL_CRC',U1,'APLICA',OBS)]);
assert.strictEqual(x[0].result,ap[0].result,'APLICA: '+x[0].result);assert.strictEqual(x[0].campos,ap[0].campos);

// 7) El mismo cambio observado también por otro validador (VAL_PISO_CATEGORIA_TECHO): cuenta igual en VAL_CRC.
r=run(board(base,[unidad(U1,{pv:'D'}),unidad(U2),unidad(OTRO)]),[fila('VAL_PISO_CATEGORIA_TECHO',U1,'APLICA','','VAL_PISO_CATEGORIA_TECHO: Verificar categorías (FI.30.06)','1'),fila('VAL_CRC',U1,'OTRO CAMBIO',OBS)]);
x=r.find(function(f){return f.validator==='VAL_CRC';});
assert.strictEqual(x.result,'✔ CAMBIÓ','con otro validador: '+x.result);
assert(/CON · Puertas y Ventanas/.test(x.campos)&&!/atribuido a/.test(x.note),x.campos+' ¦ '+x.note);
// También en otra unidad del lote, aunque otro validador observe esa unidad.
r=run(board(base,[unidad(U1),unidad(U2,{pv:'D'}),unidad(OTRO)]),[fila('VAL_PISO_CATEGORIA_TECHO',U2,'APLICA','','VAL_PISO_CATEGORIA_TECHO: Verificar categorías (FI.30.06)','1'),fila('VAL_CRC',U1,'OTRO CAMBIO',OBS)]);
x=r.find(function(f){return f.validator==='VAL_CRC';});
assert.strictEqual(x.result,T.OTRO_LOTE,'otra unidad con otro validador: '+x.result);

// 8) Errores de tipeo y "C-C-F → C-C-D".
var menciones=['se actualiza cateogria','categora de pv','ventna','ventnana E a D','se corrige techos','muro','PV','CATEGORÍA','C-C-F → C-C-D','c–c–f a c–c–d'];
for(var m of menciones)assert(T.men(m),'sí es categoría: '+m);
for(var n of ['compra venta','TIENDA DE VENTA','se corrige el piso','area ocupada',''])assert(!T.men(n),'no es categoría: '+n);
var casos=[['cateogria de ventana',{pv:'D'},'Puertas y Ventanas'],['ventnana',{pv:'D'},'Puertas y Ventanas'],['C-C-F → C-C-D',{pv:'D'},'Puertas y Ventanas'],
  ['se modifica techos',{techo:'D'},'Techo'],['MUROS',{muros:'B'},'Muros y Columna']];
for(var c of casos){
  r=run(board(base,[unidad(U1,c[1]),unidad(U2),unidad(OTRO)]),[fila('VAL_CRC',U1,'OTRO CAMBIO',c[0])]);
  assert.strictEqual(r[0].result,'✔ CAMBIÓ','«'+c[0]+'»: '+r[0].result);assert(r[0].campos.indexOf('CON · '+c[2])>=0,r[0].campos);
}
// Sin mención, el cambio de la MISMA unidad ya no es «declarado» pero cuenta como campo no anotado (otro-cambio-cualquier-reporte).
r=run(board(base,[unidad(U1,{pv:'D'}),unidad(U2),unidad(OTRO)]),[fila('VAL_CRC',U1,'OTRO CAMBIO','se corrige el piso')]);
assert.strictEqual(r[0].result,'✔ CAMBIÓ (campo no anotado)','sin mención: '+r[0].result);
// Mención de categoría + solo cambió el área: el área sigue sin contar.
r=run(board(base,[unidad(U1,{area:'95.00'}),unidad(U2),unidad(OTRO)]),[fila('VAL_CRC',U1,'OTRO CAMBIO',OBS)]);
assert.strictEqual(r[0].result.indexOf('⚠ SIN CAMBIO EN SICUN'),0,'categoría + área: '+r[0].result);assert(!/Área/.test(r[0].campos+r[0].change),r[0].change);
assert(!/NO APLICA/.test(r[0].note),r[0].note);

console.log('Categorías en VAL_CRC: cambio declarado en la unidad y en el lote, nunca en otro lote; sin cambio → revisar que se haya guardado OK.');
