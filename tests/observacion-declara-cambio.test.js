/* (1) Observación que declara un cambio (verbo de cambio) y SICUN sin cambio: «⚠ Sin cambio en SICUN · La observación dice que se hizo un cambio,
   pero no está en SICUN: revisar que se haya guardado»; nunca NO APLICA ni «posible falso error». (2) 020304 / 020302 sin CIIU siguen cumpliendo (regla revertida). Motor real, datos inventados. Uso: node tests/observacion-declara-cambio.test.js */
'use strict';
var vm=require('vm'),assert=require('assert');
var H=require('./estado-final-helper');
var T=vm.runInNewContext(H.stubs+H.src+'\n'+H.cut('function c2state','function c2files')+'\n'+H.cut('var PUB_OTRO_CAMPO','function pubPayload')+
  '\n({set:function(b,f){BOARD=b;FILES=f;},c2rows:c2rows,compareCtx:compareCtx,det:c2SinCambioDetalle,decl:c2declaraCambio});');
var KEY=H.KEY,K='150110680440060102010015';
var HUA=[KEY,'Código De Uso','Clasificación Del Predio','Predio Catastral En'], HCON=[KEY,'N° Piso','Código De Actividad Económica (CIIU)','ECC','Techo'];
var MSG='Inconsistencia, código de actividad económica (CIIU) no debe estar vacío (FI.32.03)';
function o(h,v){var r={};h.forEach(function(c,i){r[c]=v[i];});return r;}
function ctx(id,h,a,b){var c={preset:{id:id,key:KEY},A:{headers:h,rows:a.map(function(v){return o(h,v);})},B:{headers:h,rows:(b||a).map(function(v){return o(h,v);})}};c.RES=T.compareCtx(c);return c;}
function board(usoA,usoB,ciiu,techoA,techoB){return [ctx('UA',HUA,[[K,usoA,'CASA HABITACION','PREDIO INDEPENDIENTE']],[[K,usoB||usoA,'CASA HABITACION','PREDIO INDEPENDIENTE']]),
  ctx('CON',HCON,[[K,'1',ciiu==null?'    ':ciiu,'TERMINADO',techoA||'C']],[[K,'1',ciiu==null?'    ':ciiu,'TERMINADO',techoB||techoA||'C']])];}
var USO='010201',CI='';   /* valor inicial = valor actual (nada se corrigió antes de la descarga) */
function fila(state,obs,ini){var f=H.fila('VAL_USO_CIIU',K,state,MSG,'1',ini||{codigodeuso:USO,codigodeactividadeconomicaciiu:CI});f.observation=obs||'';f.revision='';f.referencia='';return f;}
function run(b,f){T.set(b,[{rows:[f]}]);var r=T.c2rows()[0];r.det=T.det(r);return r;}
var NUEVO='⚠ Sin cambio en SICUN · La observación dice que se hizo un cambio, pero no está en SICUN: revisar que se haya guardado';
var SIN='⚠ SIN CAMBIO EN SICUN', r;
function todo(r){return r.result+' ¦ '+r.note+' ¦ '+r.det;}
// a) OTRO CAMBIO + «SE MODIFICO CODIGO DE USO A 010201 - COCHERA», uso ya cumple, sin cambio
r=run(board('010201'),fila('OTRO CAMBIO','SE MODIFICO CODIGO DE USO A 010201 - COCHERA'));
assert.strictEqual(r.result,SIN);assert.strictEqual(r.det,NUEVO,todo(r));assert(!/NO APLICA|falso error/.test(todo(r)),todo(r));console.log('ok a · '+r.det);
// b) APLICA + «SE AGREGO CIIU 9609»
USO='020105';CI='4719';r=run(board('020105',null,'4719'),fila('APLICA','SE AGREGO CIIU 9609'));
assert.strictEqual(r.result,SIN);assert.strictEqual(r.det,NUEVO,todo(r));assert(!/NO APLICA|falso error/.test(todo(r)),todo(r));console.log('ok b · APLICA → texto nuevo');
USO='010101';CI='';
// c) tipeo «MODICO»
r=run(board('010101'),fila('OTRO CAMBIO','SE MODICO CODIGO EN USO A 010101'));
assert.strictEqual(r.det,NUEVO,todo(r));console.log('ok c · MODICO');
USO='010201';CI='';
// d/e/f) sin declaración de cambio: igual que hoy (falso error)
['CRC CORRECTO','NO SE MODIFICA','NO CORRESPONDE','SIN CAMBIO',''].forEach(function(obs){
  r=run(board('010201'),fila('OTRO CAMBIO',obs));
  assert.strictEqual(r.result,SIN);assert(/posible falso error|NO APLICA/.test(todo(r)),'«'+obs+'»: '+todo(r));assert.notStrictEqual(r.det,NUEVO);});
assert.strictEqual(T.decl('SE AGREGO X, NO SE MODIFICA Y'),true);assert.strictEqual(T.decl('NO SE PROCEDE'),false);
console.log('ok d/e/f · CRC CORRECTO, NO SE MODIFICA, vacía → como hoy');
// g) declara cambio y SICUN sí cambió (uso 010101 → 010201): confirmado
r=run(board('010101','010201'),fila('OTRO CAMBIO','SE MODIFICO CODIGO DE USO A 010201 - COCHERA',{codigodeuso:'010101',codigodeactividadeconomicaciiu:''}));
assert(/^✔/.test(r.result),'g: '+todo(r));console.log('ok g · SICUN cambió → '+r.result);
USO='010201';CI='';
// h) categoría sin guardar: sigue el texto específico
r=run(board('010201',null,'    ','C','C'),fila('OTRO CAMBIO','SE CAMBIO LA CATEGORIA DEL TECHO'));
assert(/categoría/.test(r.det),'h: '+todo(r));assert.notStrictEqual(r.det,NUEVO);console.log('ok h · categoría específica');
// i) 020304 sin CIIU cumple (el equipo lo acepta): sin observación de cambio → como antes (falso error / NO APLICA)
var INI0={codigodeuso:'020304',codigodeactividadeconomicaciiu:''};
r=run(board('020304'),fila('APLICA','',INI0));
assert.strictEqual(r.result,SIN);assert(/posible falso error/.test(todo(r)),todo(r));assert.notStrictEqual(r.det,NUEVO);console.log('ok i · 020304 sin CIIU sin observación → '+r.det);
// j) 020302 sin CIIU: esperado N/A, cumple
r=run(board('020302'),fila('APLICA','',{codigodeuso:'020302',codigodeactividadeconomicaciiu:''}));
assert.strictEqual(r.result,SIN);assert(/posible falso error/.test(todo(r)),todo(r));console.log('ok j · 020302 sin CIIU cumple');
// k) 020304 → 010101 sin CIIU: confirmado
r=run(board('020304','010101'),fila('OTRO CAMBIO','',INI0));
assert(/^✔/.test(r.result),'k: '+todo(r));console.log('ok k · '+r.result);
// m) 020304 sin CIIU, sin cambio en SICUN y la observación declara un cambio: texto de «revisar que se haya guardado», no «ya cumple» ni NO APLICA
r=run(board('020304'),fila('OTRO CAMBIO','SE MODIFICO CODIGO DE USO A 010201 - COCHERA',INI0));
assert.strictEqual(r.result,SIN);assert.strictEqual(r.det,NUEVO,todo(r));assert(!/ya cumple|falso error|NO APLICA/.test(todo(r)),todo(r));console.log('ok m · 020304 + observación declara cambio → '+r.det);
// l) el verbo cuenta solo con «se» delante o como primera palabra
[['CRC CORRECTO; UNIDADES CREADAS SIN SUSTENTO POR TANTO NO SE MODIFICAN AREAS',false],
 ['CRC CORRECTO; OTROS CAMBIOS INVOLUCRAN UNA ACUMULACIÓN, POR ENDE NO SE PROCEDE A OTRAS MODFICACIONES',false],
 ['SE AJUSTA ÁREA OCUPADA',true],['SE MODICO CODIGO EN USO A 010101',true],['MODIFICADO CODIGO DE USO',true],['CORREGIDO CIIU',true],['SE ELIMINO LA LINEA',true],['SE REDUCE EL AREA',true]
].forEach(function(c){assert.strictEqual(T.decl(c[0]),c[1],c[0]);});
console.log('ok l · verbo con «se» o primera palabra; ajust*');
