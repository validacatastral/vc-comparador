/* OTRO CAMBIO cuenta cualquier cambio real de la MISMA unidad (mismo CRC, cualquier reporte), aunque el mapa del validador no use ese reporte:
   ✔ CAMBIÓ (campo no anotado). Otras unidades del lote sin mención, ruido de SICUN, área sin mención y lo atribuido a otro validador no cuentan.
   Motor real (compareCtx + c2rows), datos inventados. Uso: node tests/otro-cambio-cualquier-reporte.test.js */
'use strict';
var vm=require('vm'),assert=require('assert');
var H=require('./estado-final-helper');
var T=vm.runInNewContext(H.stubs+H.src+'\n'+H.cut('function c2state','function c2files')+'\n'+H.cut('var PUB_OTRO_CAMPO','function pubPayload')+
  '\n({set:function(b,f){BOARD=b;FILES=f;},c2rows:c2rows,compareCtx:compareCtx,bucket:c2bucket,pubRes:pubResultadoSicun,NA:C2_CAMPO_NO_ANOTADO,OTRA:C2_OTRO_CAMBIO_LOTE});');

var KEY='Código de Referencia Catastral', BC='% de Bien Común - Terreno Legal';
var HUA=[KEY,'Código De Uso','Número Municipal',BC];
var HCON=[KEY,'N° Piso','Fecha Construcción','Área Verificada'];
var HTIT=[KEY,'Nombres'];
function o(h,v){var r={};h.forEach(function(c,i){r[c]=v[i];});return r;}
function unidad(k,c){c=c||{};return {UA:[o(HUA,[k,'010101','123',c.bc==null?'':c.bc])],CON:[o(HCON,[k,'1',c.fecha||'2010-01-01',c.area||'80.00'])],TIT:[o(HTIT,[k,c.tit||'JUAN'])]};}
function board(antes,despues){
  return [['UA',HUA],['CON',HCON],['TIT',HTIT]].map(function(p){var x={preset:{id:p[0],key:KEY},A:{headers:p[1],rows:[]},B:{headers:p[1],rows:[]}};
    antes.forEach(function(u){x.A.rows=x.A.rows.concat(u[p[0]]);});despues.forEach(function(u){x.B.rows=x.B.rows.concat(u[p[0]]);});x.RES=T.compareCtx(x);return x;});
}
function fila(validator,code,state,obs,piso){return {tecnico:'TEC',polygon:'999999999',sheet:validator,validator:validator,rawCode:code,partial:'',numeric:false,
  piso:piso||'',state:state,observation:obs||'',message:'',revision:'',referencia:'',noState:false,inicial:{}};}
function run(b,rows){T.set(b,[{rows:rows}]);return T.c2rows();}

var L='99011199001001', U1=L+'0101010011', U2=L+'0101020012';
var r;
// a) VAL_CRC + OTRO CAMBIO, cambia CON · Fecha Construcción (año) de la misma unidad → confirmado, campo no anotado
r=run(board([unidad(U1),unidad(U2)],[unidad(U1,{fecha:'2015-05-01'}),unidad(U2)]),[fila('VAL_CRC',U1,'OTRO CAMBIO','se cambió algo')])[0];
assert.strictEqual(r.result,T.NA,'a: '+r.result);assert.strictEqual(T.bucket(r.result),0);assert(/CON · Fecha Construcción/.test(r.campos),'a campos: '+r.campos);
assert.strictEqual(T.pubRes(r).indexOf('✔ CAMBIÓ'),0,'a publicado como confirmado: '+T.pubRes(r));
console.log('ok a · fecha de construcción de la misma unidad → '+r.result+' · '+r.campos);
// b) cambia TIT de la misma unidad
r=run(board([unidad(U1),unidad(U2)],[unidad(U1,{tit:'PEDRO'}),unidad(U2)]),[fila('VAL_CRC',U1,'OTRO CAMBIO','x')])[0];
assert.strictEqual(r.result,T.NA,'b: '+r.result);assert(/TIT/.test(r.campos));
console.log('ok b · titular de la misma unidad → '+r.result);
// c) el cambio es de OTRA unidad del lote sin mención → sigue sin cambio
r=run(board([unidad(U1),unidad(U2)],[unidad(U1),unidad(U2,{tit:'PEDRO'})]),[fila('VAL_CRC',U1,'OTRO CAMBIO','x')])[0];
assert.strictEqual(r.result,'⚠ SIN CAMBIO EN SICUN','c: '+r.result);
console.log('ok c · otra unidad sin mención → ⚠');
// d) solo cambia el área, sin mención → ignorado
r=run(board([unidad(U1)],[unidad(U1,{area:'95.00'})]),[fila('VAL_CRC',U1,'OTRO CAMBIO','x')])[0];
assert.strictEqual(r.result,'⚠ SIN CAMBIO EN SICUN','d: '+r.result);
console.log('ok d · solo área sin mención → ⚠');
// e) solo ruido: % de bien común vacío → 0
r=run(board([unidad(U1)],[unidad(U1,{bc:'0'})]),[fila('VAL_CRC',U1,'OTRO CAMBIO','x')])[0];
assert.strictEqual(r.result,'⚠ SIN CAMBIO EN SICUN','e: '+r.result);
console.log('ok e · ruido de SICUN → ⚠');
// f) otra fila (VAL_FECHA_PISO) observa la fecha del mismo CRC: el cambio se atribuye a ella
r=run(board([unidad(U1)],[unidad(U1,{fecha:'2015-05-01'})]),[fila('VAL_CRC',U1,'OTRO CAMBIO','x'),fila('VAL_FECHA_PISO',U1,'APLICA','x','1')]);
var rc=r.filter(function(x){return x.validator==='VAL_CRC';})[0];
assert.notStrictEqual(rc.result,T.NA,'f: '+rc.result);assert.strictEqual(rc.result,'⚠ SIN CAMBIO EN SICUN');assert(/atribuido a VAL_FECHA_PISO/.test(rc.note),rc.note);
console.log('ok f · fecha atribuida a VAL_FECHA_PISO → '+rc.result);
// g) APLICA de VAL_CRC con solo cambio de fecha: sigue ◐ otro campo
r=run(board([unidad(U1)],[unidad(U1,{fecha:'2015-05-01'})]),[fila('VAL_CRC',U1,'APLICA','x')])[0];
assert(/^◐ CAMBIÓ OTRO CAMPO/.test(r.result),'g: '+r.result);
console.log('ok g · APLICA → '+r.result);
