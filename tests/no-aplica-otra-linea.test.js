/* NO APLICA en validadores por línea de construcción (mismo CRC y piso, varias filas): un cambio de CON se atribuye a la línea cuyo
   Fecha Construcción / Área Verificada coincide con el renglón ANTES; si no se identifica, a otra fila APLICA / OTRO CAMBIO del mismo
   validador, CRC y piso. Motor real (compareCtx + c2rows), datos inventados. Uso: node tests/no-aplica-otra-linea.test.js */
'use strict';
var vm=require('vm'),assert=require('assert');
var H=require('./estado-final-helper');
var T=vm.runInNewContext(H.stubs+H.src+'\n'+H.cut('function c2state','function c2files')+'\n'+H.cut('var PUB_OTRO_CAMPO','function pubPayload')+
  '\n({set:function(b,f){BOARD=b;FILES=f;},c2rows:c2rows,compareCtx:compareCtx});');
var KEY='Código de Referencia Catastral', HCON=[KEY,'N° Piso','Fecha Construcción','Área Verificada','Techo'];
function o(h,v){var r={};h.forEach(function(c,i){r[c]=v[i];});return r;}
var CRC='990111990010010101010011';
/* líneas: [fecha, área, techo] del piso 3 */
function board(antes,despues){var x={preset:{id:'CON',key:KEY},A:{headers:HCON,rows:[]},B:{headers:HCON,rows:[]}};
  antes.forEach(function(l){x.A.rows.push(o(HCON,[CRC,'3',l[0],l[1],l[2]]));});despues.forEach(function(l){x.B.rows.push(o(HCON,[CRC,'3',l[0],l[1],l[2]]));});x.RES=T.compareCtx(x);return [x];}
function fila(validator,state,n,l,obs){var ini={};if(l){ini['Fecha Construcción']=l[0];ini['Área Verificada']=l[1];}
  return {tecnico:'TEC',polygon:'999999999',sheet:validator,validator:validator,rawCode:CRC,partial:'',numeric:false,piso:'3',state:state,observation:obs||'',message:'',revision:'',referencia:'',noState:false,fila:n,inicial:ini};}
function run(b,rows){T.set(b,[{rows:rows}]);return T.c2rows();}
var L1=['2010-01-01','80.00','C'],L2=['2012-06-15','60,50','C'],L3=['2015-03-10','40.00','C'];
var antes=[L1,L2,L3], V='VAL_PISO_CATEGORIA_TECHO';
function filas(v){v=v||V;return [fila(v,'NO APLICA',2,L1),fila(v,'APLICA',3,L2,'SE CORRIGE A D'),fila(v,'APLICA',4,L3,'SE CORRIGE A D')];}
function res(r,n){return r.filter(function(x){return x.fila===n;})[0];}
var r;
// a) cambia el techo de la línea 2 (APLICA): NO APLICA confirmado con nota; la APLICA correspondiente ✔
r=run(board(antes,[L1,['2012-06-15','60.5','D'],L3]),filas());
assert.strictEqual(res(r,2).result,'✔ NO APLICA CONFIRMADO','a: '+res(r,2).result);assert(/atribuido a la otra línea del piso \(fila 3\)/.test(res(r,2).note),res(r,2).note);
assert.strictEqual(res(r,3).result,'✔ VERIFICADO','a APLICA: '+res(r,3).result);
console.log('ok a · '+res(r,2).result+' · '+res(r,2).note);
// b) cambia la línea de la fila NO APLICA: sigue el aviso
r=run(board(antes,[['2010-01-01','80.00','D'],L2,L3]),filas());
assert.strictEqual(res(r,2).result,'ℹ NO APLICA pero SICUN cambió','b: '+res(r,2).result);
console.log('ok b · '+res(r,2).result);
// c) sin fecha/área en el Excel: se atribuye a la otra fila APLICA del piso
var sin=[fila(V,'NO APLICA',2),fila(V,'APLICA',3,null,'SE CORRIGE A D')];
r=run(board([L1,L2],[L1,['2012-06-15','60.50','D']]),sin);
assert.strictEqual(res(r,2).result,'✔ NO APLICA CONFIRMADO','c: '+res(r,2).result);assert(/otra línea del piso \(fila 3\)/.test(res(r,2).note),res(r,2).note);
console.log('ok c · sin identificar → '+res(r,2).result);
// d) NO APLICA sola en su CRC y piso: sigue el aviso
r=run(board([L1],[['2010-01-01','80.00','D']]),[fila(V,'NO APLICA',2,L1)]);
assert.strictEqual(res(r,2).result,'ℹ NO APLICA pero SICUN cambió','d: '+res(r,2).result);
console.log('ok d · '+res(r,2).result);
// e) la otra fila del piso es de OTRO validador: se mantiene lo de hoy
r=run(board([L1,L2],[L1,['2012-06-15','60.50','D']]),[fila(V,'NO APLICA',2,L1),fila('VAL_USO_CIIU','APLICA',3,L2,'x')]);
assert.strictEqual(res(r,2).result,'ℹ NO APLICA pero SICUN cambió','e: '+res(r,2).result);
console.log('ok e · otro validador → '+res(r,2).result);
// f) VAL_X_2 cuenta como el mismo validador
r=run(board(antes,[L1,['2012-06-15','60.5','D'],L3]),[fila(V,'NO APLICA',2,L1),fila(V+'_2','APLICA',3,L2,'x')]);
assert.strictEqual(res(r,2).result,'✔ NO APLICA CONFIRMADO','f: '+res(r,2).result);
console.log('ok f · VAL_X_2 = VAL_X');
