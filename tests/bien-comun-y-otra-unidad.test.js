/* Bien común del mismo lote, líneas de construcción, CRC de otra unidad, entradas, NO APLICA explicado por otra hoja y porcentajes.
   Corre el motor real (compareCtx + c2rows) con stubs mínimos (sin DOM). Datos sintéticos.
   Uso: node tests/bien-comun-y-otra-unidad.test.js */
'use strict';
var fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
var html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function cut(from,to){var i=html.indexOf(from),j=html.indexOf(to,i);assert(i>=0&&j>i,'no se halló: '+from);return html.slice(i,j);}
var src=[cut('var CAMPOS_VALIDADOR','/* ============ Configuración de reportes'),cut('var IGNORE_ALWAYS','var CRITICOS'),cut('function stripAccents','\n'),cut('function txt(v){','function normVal'),
  cut('function normVal','function normKey'),cut('function normKey','\n'),cut('function comparedColumns','/* ============ Render'),
  cut('var CRC_PARTS','function crcHtml'),cut('function c2norm','function c2state'),cut('function c2keys','function c2summary')].join('\n');
var stubs='var opts={normalize:true,tolerance:true,ignoreTramite:true};var POLY_ACTIVE=null, BOARD=[], FILES=[];function BOARD_(){return BOARD;}function c2files(){return FILES;}function gapNow(){return null;}'+
  'function filterActive(){return false;}function filterPass(){return true;}function mzKeyOf(k){return k.slice(6,8)+"|"+k.slice(8,11);}function $(id){return {checked:true,value:""};}';
var T=vm.runInNewContext(stubs+src+'\n({set:function(b,f){BOARD=b;FILES=f;},c2rows:c2rows,compareCtx:compareCtx,bucket:c2bucket,via:c2mencionaVia,bc:typeof c2mencionaBC=="function"?c2mencionaBC:function(){return null;},lineas:typeof c2mencionaLineas=="function"?c2mencionaLineas:function(){return null;}});');

var KEY='Código de Referencia Catastral', AREA='Área De Terreno Verificada (M2)', USO='Código De Uso', NMUN='Número Municipal', COND='Condición del Titular', PCT='% de Bien Común - Terreno Legal';
var HUA=[KEY,'Código Predial de Rentas','Tipo de Edificación',AREA,USO,'Clasificación Del Predio',NMUN,COND,PCT];
var HCON=[KEY,'N° Piso','Área Verificada','Fecha Construcción'];
function o(h,v){var r={};h.forEach(function(c,i){r[c]=v[i];});return r;}
/* Unidad: 1 renglón UA; CON con los pisos indicados (por defecto 1 y 2). */
function unidad(k,u){u=u||{};var pisos=u.pisos||[['1','80.00','2010-01-01'],['2','60.00','2010-01-01']];
  return {UA:[o(HUA,[k,'P'+k.slice(11,14),'CASA / CHALET',u.area||'120.50',u.uso||'010101','PREDIO INDEPENDIENTE',u.nmun||'123',u.cond||'PROPIETARIO',u.pct==null?'':u.pct])],
    CON:pisos.map(function(p){return o(HCON,[k,p[0],p[1],p[2]]);})};}
function board(antes,despues){
  return [['UA',HUA],['CON',HCON]].map(function(p){var c={preset:{id:p[0],key:KEY},A:{headers:p[1],rows:[]},B:{headers:p[1],rows:[]}};
    antes.forEach(function(u){c.A.rows=c.A.rows.concat(u[p[0]]);});despues.forEach(function(u){c.B.rows=c.B.rows.concat(u[p[0]]);});c.RES=T.compareCtx(c);return c;});
}
function fila(validator,code,state,obs,piso,msg){return {tecnico:'TEC SINTETICO',polygon:'260210019',sheet:validator,validator:validator,rawCode:code,partial:'',numeric:false,piso:piso||'',state:state,observation:obs||'',message:msg||'',noState:false};}
function run(b,rows){T.set(b,[{rows:rows}]);return T.c2rows();}
var SIN='⚠ SIN CAMBIO EN SICUN', OTRA='✔ CAMBIÓ (otra unidad del lote)', CAMBIO='✔ CAMBIÓ';

var L='15011235007009', L2='15011235007010';
var U1=L+'0101010013', U2=L+'0101020017', BCU=L+'0199010011', BCL2=L2+'0199010011', V2=L2+'0101010014';
var VAL_TECHO='VAL_PISO_CATEGORIA_TECHO';   /* solo observa CON · techo, muros y puertas: UA no es su reporte */
var NOMBRE_VAL='VAL_TITULAR_INSCRIPCION';   /* mapa sin CON ni área: lo demás solo cuenta si la observación lo declara */
var antes=function(){return [unidad(U1),unidad(U2),unidad(BCU),unidad(V2),unidad(BCL2)];};
function cambiando(mod){return antes().map(function(u,i){return mod[i]||u;});}   /* mod: {índice: unidad nueva} */
var iU1=0,iU2=1,iBC=2,iV2=3,iBCL2=4;
function fechas(k,f5,f3){return unidad(k,{pisos:[['1','80.00','2010-01-01'],['3','60.00',f3||'2010-01-01'],['5','50.00',f5||'2010-01-01']]});}
function bcBase(){return antes().map(function(u,i){return i===iBC?fechas(BCU):i===iBCL2?fechas(BCL2):u;});}
function bcCon(mod){return bcBase().map(function(u,i){return mod[i]||u;});}

// 1) VAL_FECHA_PISO APLICA: la fecha del piso 5 cambió en el bien común → verificado
var r=run(board(bcBase(),bcCon({2:fechas(BCU,'2015-06-01')})),[fila('VAL_FECHA_PISO',U1,'APLICA','','5')]);
assert.strictEqual(r[0].result,'✔ VERIFICADO','1: '+r[0].result+' ‖ '+r[0].note);assert(/Fecha Construcción/.test(r[0].campos),r[0].campos);
console.log('ok 1 · fecha del piso 5 en el bien común → '+r[0].result);
// …y también cuando el piso viene en el mensaje, no en la fila
r=run(board(bcBase(),bcCon({2:fechas(BCU,'2015-06-01')})),[fila('VAL_FECHA_PISO',U1,'APLICA','','','Revisar la fecha del piso 5')]);
assert.strictEqual(r[0].result,'✔ VERIFICADO','1 mensaje: '+r[0].result);
// 1b) la misma fecha en OTRO piso del bien común → no cuenta
r=run(board(bcBase(),bcCon({2:fechas(BCU,null,'2015-06-01')})),[fila('VAL_FECHA_PISO',U1,'APLICA','','5')]);
assert.strictEqual(r[0].result,SIN,'1b otro piso: '+r[0].result);
// 1c) en el bien común de OTRO lote → no cuenta
r=run(board(bcBase(),bcCon({4:fechas(BCL2,'2015-06-01')})),[fila('VAL_FECHA_PISO',U1,'APLICA','','5')]);
assert.strictEqual(r[0].result,SIN,'1c otro lote: '+r[0].result);
console.log('ok 1b/1c · otro piso y otro lote → '+SIN);
// 1d) fila a nivel lote (8 dígitos): mismo resultado
r=run(board(bcBase(),bcCon({2:fechas(BCU,'2015-06-01')})),[fila('VAL_FECHA_PISO','35007009','APLICA','','5')]);
assert.strictEqual(r[0].result,'✔ VERIFICADO','1d lote: '+r[0].result);

// 2) VAL_AREA_TERR_PISO: área de terreno del bien común (campo observado) → verificado
r=run(board(antes(),cambiando({2:unidad(BCU,{area:'300.00'})})),[fila('VAL_AREA_TERR_PISO',U1,'APLICA')]);
assert.strictEqual(r[0].result,'✔ VERIFICADO','2 área terr: '+r[0].result);
console.log('ok 2 · área de terreno del bien común en VAL_AREA_TERR_PISO → '+r[0].result);

// 3) OTRO CAMBIO: área del bien común, con y sin mención del bien común
var aBC=board(antes(),cambiando({2:unidad(BCU,{area:'300.00'})}));
r=run(aBC,[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se actualiza el área del bien común'),fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se actualiza el área ocupada'),fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se actualiza el área')]);
assert.strictEqual(r[0].result,OTRA,'3 con mención: '+r[0].result);assert(r[0].otraUnidad.indexOf(BCU)>=0,r[0].otraUnidad);assert.strictEqual(T.bucket(r[0].result),0);
assert.strictEqual(r[1].result,OTRA,'3 área ocupada: '+r[1].result);
assert.strictEqual(r[2].result,SIN,'3 sin mención del bien común: '+r[2].result);
// …y el bien común de otro lote no cuenta
r=run(board(antes(),cambiando({4:unidad(BCL2,{area:'300.00'})})),[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se actualiza el área del bien común')]);
assert.strictEqual(r[0].result,SIN,'3 otro lote: '+r[0].result);
// …y, con mención del bien común, cualquier cambio real del bien común del lote cuenta aunque su grupo no esté declarado (uso)
r=run(board(antes(),cambiando({2:unidad(BCU,{uso:'020105'})})),[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se actualiza el área del bien común')]);
assert.strictEqual(r[0].result,OTRA,'3 grupo no declarado, con mención de BC: '+r[0].result);
console.log('ok 3 · área del bien común: con mención ✔, sin mención / otro lote ⚠');

// 4) Recálculo automático de % de Bien Común (vacío → 0): no cuenta aunque se mencione
r=run(board(antes(),cambiando({2:unidad(BCU,{pct:'0'}),0:unidad(U1,{pct:'0'})})),[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se corrige el % de bien común')]);
assert.strictEqual(r[0].result,SIN,'4 recálculo: '+r[0].result);
console.log('ok 4 · % de bien común vacío → 0: no cuenta');
// 4b) cambio real de % (no recálculo), mismo lote: cuenta; en otro lote: no
r=run(board(antes(),cambiando({1:unidad(U2,{pct:'12.5'})})),[fila(VAL_TECHO,U1,'OTRO CAMBIO','se corrige el porcentaje de bien común'),fila(VAL_TECHO,U1,'OTRO CAMBIO','se corrige la unidad')]);
assert.strictEqual(r[0].result,OTRA,'4b % otra unidad: '+r[0].result);assert.strictEqual(r[1].result,SIN,'4b sin mención: '+r[1].result);
r=run(board(antes(),cambiando({3:unidad(V2,{pct:'12.5'})})),[fila(VAL_TECHO,U1,'OTRO CAMBIO','se corrige el porcentaje de bien común')]);
assert.strictEqual(r[0].result,SIN,'4b otro lote: '+r[0].result);
r=run(board(antes(),cambiando({0:unidad(U1,{pct:'12.5'})})),[fila(VAL_TECHO,U1,'OTRO CAMBIO','se corrige el % de terreno legal')]);
assert.strictEqual(r[0].result,CAMBIO,'4b % propio: '+r[0].result);
console.log('ok 4b · % reales: mismo lote ✔, otro lote ⚠');

// 5) Renglón agregado y retirado de CON, con y sin mención
var tres=unidad(U1,{pisos:[['1','80.00','2010-01-01'],['2','60.00','2010-01-01'],['3','40.00','2010-01-01']]}), uno=unidad(U1,{pisos:[['1','80.00','2010-01-01']]});
r=run(board(antes(),cambiando({0:tres})),[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se agrega una línea constructiva'),fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se corrige el titular')]);
assert.strictEqual(r[0].result,CAMBIO,'5 agregado: '+r[0].result);assert(/renglón agregado/.test(r[0].campos),r[0].campos);
assert.strictEqual(r[1].result,SIN,'5 agregado sin mención: '+r[1].result);
r=run(board(antes(),cambiando({0:uno})),[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se retira una lina constructiva'),fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se elimina el piso 2'),fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se corrige el titular')]);
assert.strictEqual(r[0].result,CAMBIO,'5 retirado: '+r[0].result);assert(/renglón retirado/.test(r[0].campos),r[0].campos);
assert.strictEqual(r[1].result,CAMBIO,'5 eliminar piso: '+r[1].result);
assert.strictEqual(r[2].result,SIN,'5 retirado sin mención: '+r[2].result);
// …en otra unidad del lote: cuenta; en otro lote: no
r=run(board(antes(),cambiando({1:unidad(U2,{pisos:[['1','80.00','2010-01-01']]})})),[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se retira una línea constructiva')]);
assert.strictEqual(r[0].result,OTRA,'5 otra unidad: '+r[0].result);
r=run(board(antes(),cambiando({3:unidad(V2,{pisos:[['1','80.00','2010-01-01']]})})),[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se retira una línea constructiva')]);
assert.strictEqual(r[0].result,SIN,'5 otro lote: '+r[0].result);
// …en el bien común: solo si la observación también lo menciona
r=run(board(antes(),cambiando({2:unidad(BCU,{pisos:[['1','80.00','2010-01-01']]})})),[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se retira una línea constructiva del bien común'),fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se retira una línea constructiva')]);
assert.strictEqual(r[0].result,OTRA,'5 bien común con mención: '+r[0].result);assert.strictEqual(r[1].result,SIN,'5 bien común sin mención: '+r[1].result);
assert(T.lineas('lina constructiva')&&T.lineas('líneas constructivas')&&T.lineas('se agrega un piso')&&!T.lineas('construcción legal'));
console.log('ok 5 · líneas de construcción: con mención ✔, sin mención / otro lote ⚠');

// 6) Mensaje: lo declarado y no encontrado no sugiere NO APLICA
r=run(board(antes(),antes()),[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se agrega una línea constructiva')]);
assert.strictEqual(r[0].result,SIN);assert(/La observación dice que se hizo un cambio, pero no se encontró en SICUN; revisar/.test(r[0].note),r[0].note);assert(!/NO APLICA|falso error/.test(r[0].note),r[0].note);
console.log('ok 6 · declarado y no encontrado → mensaje de revisar');

// 7) CRC de otra unidad del lote: renombre real por huella (RES.renombrados)
var U2n=L+'0101030011', U2dv=L+'0101020016', V2n=L2+'0101030011';
function conRen(de,a,moverOtra){return board(antes().map(function(u,i){return u;}),antes().map(function(u,i){return [iU2,iV2].indexOf(i)>=0&&(i===iU2?de===U2:de===V2)?unidad(a):u;}));}
var bR=conRen(U2,U2n);assert.strictEqual(bR[0].RES.renombrados.length,1,'UA empareja el renombre');
r=run(bR,[fila('VAL_CRC',U1,'OTRO CAMBIO','se corrige el CRC del piso')]);
assert.strictEqual(r[0].result,OTRA,'7 renombre: '+r[0].result+' ‖ '+r[0].note);assert(r[0].otraUnidad.indexOf(U2+' → '+U2n)>=0,r[0].otraUnidad);
bR=conRen(U2,U2dv);r=run(bR,[fila('VAL_CRC',U1,'OTRO CAMBIO','se corrige el CRC del piso')]);
assert.strictEqual(r[0].result,SIN,'7 solo DV: '+r[0].result);
bR=conRen(V2,V2n);r=run(bR,[fila('VAL_CRC',U1,'OTRO CAMBIO','se corrige el CRC del piso')]);
assert.strictEqual(r[0].result,SIN,'7 otro lote: '+r[0].result);
bR=conRen(U2,U2n);r=run(bR,[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se corrige el CRC del piso')]);
assert.strictEqual(r[0].result,SIN,'7 otro validador: '+r[0].result);
console.log('ok 7 · renombre de otra unidad: real ✔, solo DV / otro lote / otro validador ⚠');

// 8) Entradas
assert.strictEqual(T.via('se modifican las entradas del lote'),true);assert.strictEqual(T.via('la entrada está mal'),true);
assert.strictEqual(T.via('se corrige edificación, entrada, piso y unidad'),false);assert.strictEqual(T.via('se corrige la edificación, entrada y piso'),false);
r=run(board(antes(),cambiando({1:unidad(U2,{nmun:'456'})})),[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se modifican las entradas del lote'),fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se corrige edificación, entrada, piso y unidad')]);
assert.strictEqual(r[0].result,OTRA,'8 entradas: '+r[0].result);assert.strictEqual(r[1].result,SIN,'8 CRC no es vía: '+r[1].result);
console.log('ok 8 · entradas');

// 9) NO APLICA con renglón retirado: explicado por otra hoja o no
var ret=board(antes(),cambiando({0:unidad(U1,{pisos:[['1','80.00','2010-01-01']]})}));
r=run(ret,[fila('VAL_USO_CIIU',U1,'NO APLICA'),fila('VAL_CATEGORIAS-AREAS',U1,'APLICA')]);
assert.strictEqual(r[0].result,'✔ NO APLICA CONFIRMADO','9 explicado: '+r[0].result);assert(/cambio atribuido a VAL_CATEGORIAS-AREAS/.test(r[0].note),r[0].note);
r=run(ret,[fila('VAL_USO_CIIU',U1,'NO APLICA'),fila('VAL_PISO_CATEGORIA_TECHO',U1,'OTRO CAMBIO','se retira una línea constructiva')]);
assert.strictEqual(r[0].result,'✔ NO APLICA CONFIRMADO','9 OTRO CAMBIO: '+r[0].result);
r=run(ret,[fila('VAL_USO_CIIU',U1,'NO APLICA')]);
assert.strictEqual(r[0].result,'ℹ NO APLICA pero SICUN cambió','9 sin explicación: '+r[0].result);
r=run(ret,[fila('VAL_USO_CIIU',U1,'NO APLICA'),fila('VAL_CATEGORIAS-AREAS',U1,'NO APLICA')]);
assert.strictEqual(r[0].result,'ℹ NO APLICA pero SICUN cambió','9 otra hoja NO APLICA no explica: '+r[0].result);
r=run(ret,[fila('VAL_USO_CIIU',U1,'NO APLICA'),fila('VAL_CATEGORIAS-AREAS',U2,'APLICA')]);
assert.strictEqual(r[0].result,'ℹ NO APLICA pero SICUN cambió','9 otro CRC no explica: '+r[0].result);
console.log('ok 9 · NO APLICA con renglón retirado: explicado ✔ / sin explicación ℹ');

// 10) Control: APLICA con un cambio de bien común que no es su campo → igual que hoy
r=run(board(bcBase(),bcCon({2:unidad(BCU,{pisos:[['1','80.00','2010-01-01'],['3','60.00','2010-01-01'],['5','55.00','2010-01-01']]})})),[fila('VAL_FECHA_PISO',U1,'APLICA','','5')]);
assert.strictEqual(r[0].result,SIN,'10 fecha pero cambió el área del bien común: '+r[0].result);
r=run(board(antes(),cambiando({2:unidad(BCU,{cond:'POSEEDOR'})})),[fila(NOMBRE_VAL,U1,'APLICA')]);
assert.strictEqual(r[0].result,SIN,'10 titular del bien común: '+r[0].result);
console.log('ok 10 · APLICA con cambio de bien común que no es su campo → ⚠ como hoy');

// 11) Área(s) ocupada(s) y construcción común, VAL_CRC + OTRO CAMBIO
['area ocupada','areas ocupadas','AREAS VERIFICADAS Y OCUPADAS','area total ocupada'].forEach(function(t){assert.strictEqual(T.bc('se modifican las '+t+' de las unidades'),true,'bc: '+t);});
assert.strictEqual(T.bc('se corrige el area de las unidades'),false);
var FA='SE MODIFICAN LAS AREAS OCUPADAS DE LAS UNIDADES', FB='SE AGREGA UNA CONSTRUCCION COMUN', FC='SE MODIFICA LAS CONSTRUCCIONES COMUNES';
var MSG='La observación dice que se hizo un cambio, pero no se encontró en SICUN; revisar';
var p3=[['1','80.00','2010-01-01'],['2','60.00','2010-01-01'],['3','40.00','2010-01-01']], pArea=[['1','95.00','2010-01-01'],['2','60.00','2010-01-01']];
function vc(b,obs){return run(b,[fila('VAL_CRC',U1,'OTRO CAMBIO',obs)])[0];}
// A: área ocupada del bien común (UA)
r=vc(board(antes(),cambiando({2:unidad(BCU,{area:'300.00'})})),FA);assert.strictEqual(r.result,OTRA,'11 A: '+r.result);
r=vc(board(antes(),cambiando({4:unidad(BCL2,{area:'300.00'})})),FA);assert.strictEqual(r.result,SIN,'11 A otro lote: '+r.result);
r=vc(board(antes(),antes()),FA);assert.strictEqual(r.result,SIN);assert(r.note.indexOf(MSG)>=0&&!/NO APLICA/.test(r.note),'11 A mensaje: '+r.note);
// B: renglón agregado en el bien común
r=vc(board(antes(),cambiando({2:unidad(BCU,{pisos:p3})})),FB);assert.strictEqual(r.result,OTRA,'11 B: '+r.result);
r=vc(board(antes(),cambiando({4:unidad(BCL2,{pisos:p3})})),FB);assert.strictEqual(r.result,SIN,'11 B otro lote: '+r.result);
r=vc(board(antes(),cambiando({1:unidad(U2,{pisos:p3})})),FB);assert.strictEqual(r.result,SIN,'11 B unidad que no es bien común: '+r.result);
r=vc(board(antes(),antes()),FB);assert.strictEqual(r.result,SIN);assert(r.note.indexOf(MSG)>=0&&!/NO APLICA/.test(r.note),'11 B mensaje: '+r.note);
// C: construcciones comunes + área (CON · Área Verificada) del bien común
r=vc(board(antes(),cambiando({2:unidad(BCU,{pisos:pArea})})),FC);assert.strictEqual(r.result,OTRA,'11 C: '+r.result);
r=vc(board(antes(),cambiando({4:unidad(BCL2,{pisos:pArea})})),FC);assert.strictEqual(r.result,SIN,'11 C otro lote: '+r.result);
r=vc(board(antes(),cambiando({1:unidad(U2,{pisos:pArea})})),FC);assert.strictEqual(r.result,SIN,'11 C unidad que no es bien común: '+r.result);
r=vc(board(antes(),cambiando({1:unidad(U2,{pisos:p3})})),FC);assert.strictEqual(r.result,SIN,'11 C renglón en unidad que no es bien común: '+r.result);
r=vc(board(antes(),antes()),FC);assert.strictEqual(r.result,SIN);assert(r.note.indexOf(MSG)>=0&&!/NO APLICA/.test(r.note),'11 C mensaje: '+r.note);
// "construcción legal" sigue siendo porcentaje: no es construcción común
r=vc(board(antes(),cambiando({2:unidad(BCU,{pisos:pArea})})),'se corrige la construccion legal');assert.strictEqual(r.result,SIN,'11 legal: '+r.result);
// con "línea constructiva" también cuentan las líneas de unidades que no son bien común
r=vc(board(antes(),cambiando({1:unidad(U2,{pisos:p3})})),FB+' y una linea constructiva');assert.strictEqual(r.result,OTRA,'11 línea constructiva: '+r.result);
console.log('ok 11 · áreas ocupadas y construcción común');

// 12) Bien común del mismo lote mencionado en la observación: OTRO CAMBIO (cualquier cambio real) y APLICA (campos del mapa)
var usoBC=board(antes(),cambiando({2:unidad(BCU,{uso:'020105'})}));
r=run(usoBC,[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se corrigió el uso en el bien común'),fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se corrigió el uso')]);
assert.strictEqual(r[0].result,OTRA,'12a uso en BC con mención: '+r[0].result);assert.strictEqual(T.bucket(r[0].result),0);
assert.strictEqual(r[1].result,SIN,'12b sin mención del bien común: '+r[1].result);
// c) APLICA: VAL_USO_CIIU observa el uso; "BC" en la observación → VERIFICADO
r=run(usoBC,[fila('VAL_USO_CIIU',U1,'APLICA','corregido en BC'),fila('VAL_USO_CIIU',U1,'APLICA','corregido')]);
assert.strictEqual(r[0].result,'✔ VERIFICADO','12c APLICA con mención: '+r[0].result+' ‖ '+r[0].note);
assert.strictEqual(r[1].result,SIN,'12c APLICA sin mención: '+r[1].result);
// d) APLICA con mención pero el campo cambiado (titular) no lo observa el validador de uso
r=run(board(antes(),cambiando({2:unidad(BCU,{cond:'POSEEDOR'})})),[fila('VAL_USO_CIIU',U1,'APLICA','corregido en BC')]);
assert.strictEqual(r[0].result,SIN,'12d campo no observado: '+r[0].result);
// e) bien común de OTRO lote con mención → no cuenta
r=run(board(antes(),cambiando({4:unidad(BCL2,{uso:'020105'})})),[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se corrigió el uso en el bien común'),fila('VAL_USO_CIIU',U1,'APLICA','corregido en BC')]);
assert.strictEqual(r[0].result,SIN,'12e OTRO CAMBIO otro lote: '+r[0].result);assert.strictEqual(r[1].result,SIN,'12e APLICA otro lote: '+r[1].result);
// f) % de Bien Común de vacío a 0 sigue siendo ruido aunque se mencione el bien común
var rz=board(antes(),cambiando({2:unidad(BCU,{pct:'0'})}));
r=run(rz,[fila(NOMBRE_VAL,U1,'OTRO CAMBIO','se corrigió el bien común'),fila('VAL_USO_CIIU',U1,'APLICA','corregido en BC')]);
assert.strictEqual(r[0].result,SIN,'12f OTRO CAMBIO ruido: '+r[0].result);assert.notStrictEqual(r[1].result,'✔ VERIFICADO','12f APLICA ruido: '+r[1].result);
// NO APLICA sin cambios: el bien común no cuenta ni con mención
r=run(usoBC,[fila('VAL_USO_CIIU',U1,'NO APLICA','en BC')]);
assert(!r.length||r[0].result==='✔ NO APLICA CONFIRMADO','12 NO APLICA: '+(r[0]&&r[0].result));   /* confirmado sin cambios: la fila se omite */
console.log('ok 12 · bien común mencionado: OTRO CAMBIO ✔, APLICA ✔ solo en campos del mapa, otro lote / ruido ⚠');
console.log('todo ok');
