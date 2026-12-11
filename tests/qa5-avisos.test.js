'use strict';
// QA5 (11-12-2026): avisos del comparador que nunca cambian el estado.
const assert=require('node:assert/strict');
const {T,ctx,KEY,fila}=require('./estado-final-helper');
const K='150117220040020103010014', K2='150117220040020103010022';
const H=[KEY,'N° Piso','Techo','Fecha Construcción'];
function cross(b,rows){T.set(b,[{rows}]);return T.c2rows();}
function con(rowsA,rowsB){const c=ctx('CON',H,[]);c.A.rows=rowsA.map(v=>Object.fromEntries(H.map((h,i)=>[h,v[i]])));c.B.rows=rowsB.map(v=>Object.fromEntries(H.map((h,i)=>[h,v[i]])));c.RES=T.compareCtx(c);const u=ctx('UA',[KEY,'Tipo de Documento'],[[K,'X'],[K2,'X']]);return [u,c];}
const techo=fila('VAL_PISO_CATEGORIA_TECHO',K,'OTRO CAMBIO','','1');
// 2) OTRO CAMBIO sin cambio en SICUN → sugerencia NO APLICA
let r=cross(con([[K,'1','C','1990-01-01']],[[K,'1','C','1990-01-01']]),[techo])[0];
assert.match(r.result,/SIN CAMBIO/);assert.match(r.note,/debería ser NO APLICA/);
// Referencia otras validaciones: solo aviso
r=cross(con([[K,'1','C','1990-01-01']],[[K,'1','D','1990-01-01']]),[{...techo,state:'APLICA',referencia:'USO_CIIU'}])[0];
assert.equal(r.result,'✔ VERIFICADO');assert.match(r.note,/referencia otras validaciones: USO_CIIU/);
// 4/5) la fila ya verificada también avisa el cambio en otra unidad del lote
r=cross(con([[K,'1','C','1990-01-01'],[K2,'1','C','1990-01-01']],[[K,'1','D','1990-01-01'],[K2,'1','E','1990-01-01']]),[{...techo,state:'APLICA'}])[0];
assert.equal(r.result,'✔ VERIFICADO');assert.match(r.note,/Aviso: también cambió otra unidad del lote/);
console.log('QA5 avisos: ok');
// Solo cambió el mes (mismo año): no cuenta, queda ADVERTENCIA.
r=cross(con([[K,'1','C','1990-01-01']],[[K,'1','C','1990-05-01']]),[{...techo,state:'APLICA'}])[0];
assert.match(r.result,/SIN CAMBIO/);assert.match(r.note,/ADVERTENCIA: solo cambió el mes/);
// Cambió el año: sí cuenta.
r=cross(con([[K,'1','C','1990-01-01']],[[K,'1','C','1995-01-01']]),[{...techo,state:'OTRO CAMBIO'}])[0];
assert.match(r.result,/CAMBI/);assert(!/solo cambió el mes/.test(r.note));
console.log('QA5 mes/año: ok');
