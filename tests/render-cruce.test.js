/* Tabla del cruce: memoria de c2rows(), invalidación, dibujado agrupado y paginación (100 filas).
   Motor real (compareCtx + c2rows + c2assign + c2sheets + pubPayload + pubPreparar) con un DOM mínimo simulado. Datos sintéticos.
   Uso: node tests/render-cruce.test.js */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');

/* Arma un contexto con el código de index.html (html) y devuelve funciones de prueba. Exportado para comparar con otra versión. */
function armar(html){
  function cut(from,to){const i=html.indexOf(from),j=html.indexOf(to,i);assert(i>=0&&j>i,'no se halló: '+from);return html.slice(i,j);}
  const src=[cut('var CAMPOS_VALIDADOR','/* ============ Configuración de reportes'),cut('var IGNORE_ALWAYS','var CRITICOS'),cut('function stripAccents','\n'),cut('function txt(v){','function normVal'),
    cut('function normVal','function normKey'),cut('function normKey','\n'),cut('function comparedColumns','/* ============ Render'),
    cut('var CRC_PARTS','function crcHtml'),cut('function c2norm','function c2state'),cut('function c2keys','function c2summary'),cut('function c2summary','\n'),
    cut('function c2assign','function asgRender'),cut('// Presentación exclusiva de la tabla','function c2sheets('),cut('function c2sheets(','\n'),
    cut('var PUB_LABELS','/* Prepara la publicación'),cut('function pubPreparar','async function pubPost')].join('\n');
  const stubs=`
var opts={normalize:true,tolerance:true,ignoreTramite:true};var POLY_ACTIVE=null,POLYGONS=[],ACTIVE=null,CUR=0,DISTRICTS=[{board:[],c2:[],registro:null}];
var FILTER_STATE={f:[new Set(),new Set(),new Set()],l:[new Set(),new Set(),new Set()]},CF_SEGS=[{id:'fLote'}],LOC_SEGS=[{id:'lLote'}];
function BOARD_(){return CUR>=0?DISTRICTS[CUR].board:[];}function c2files(){return CUR<0?[]:(DISTRICTS[CUR].c2||[]);}
function detectPreset(){return null;}function gapNow(){return {bloquea:false,gaps:[],avisos:[]};}function gapRender(){}function asgRender(){}function showErr(m){ERRORES.push(m);}var ERRORES=[];
function pasted(p){return DOM[p+'Paste'].value.split(/\\n/).filter(Boolean);}
function filterActive(p){return FILTER_STATE[p][0].size>0||pasted(p).length>0;}
function filterPass(k,p){return (!FILTER_STATE[p][0].size||FILTER_STATE[p][0].has(k.slice(6,8)))&&(!pasted(p).length||pasted(p).indexOf(k)>=0);}
function mzKeyOf(k){return k.slice(6,8)+"|"+k.slice(8,11);}
var ASG={};function asgRead(p){return ASG[p]||{};}function esc(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function fileDate(f){return {day:f.day||''};}function mergeFiles(list){return list.length===1?list[0]:Object.assign({},list[0]);}
function pubLoaded(){return {};}function gapPresent(){return {};}function pubOpciones(items){return items.map(function(i){return {code:i.code,habilitado:true,marcado:true};});}
function pubSectoresExcel(){return {sectors:new Set(),ilegibles:0};}function pubFaltantes(){return [];}function pubFechasSector(){return null;}function pubReporteDatos(){return function(){return null;};}
function el(id){return {id:id,value:'',checked:id==='c2NoAplica',innerHTML:'',textContent:'',disabled:false,classList:{toggle(){},add(){},remove(){}}};}
var DOM={};['c2Section','c2Load','c2FilesSummary','c2Stats','c2Summary','c2Technician','c2Validator','c2Result','c2Body','c2NoAplica','c2PageInfo','c2Prev','c2Next','fLote','lLote','fPaste','lPaste','polySelect'].forEach(function(id){DOM[id]=el(id);});
function $(id){return DOM[id]||(DOM[id]=el(id));}
`;
  const api=`
var LLAMADAS=0,_c2rows=c2rows;c2rows=function(){LLAMADAS++;return _c2rows.apply(this,arguments);};
({DOM:DOM,ERRORES:ERRORES,llamadas:function(){return LLAMADAS;},compare:compareCtx,
  set:function(f){f({DISTRICTS:DISTRICTS,FILTER_STATE:FILTER_STATE,ASG:ASG});},
  setCur:function(i){CUR=i;},setDistricts:function(d){DISTRICTS=d;},setPoly:function(p){POLY_ACTIVE=p;},
  rowsDirectas:function(){return _c2rows();},assign:c2assign,summary:c2summary,bucket:c2bucket,sheets:c2sheets,payload:pubPayload,preparar:pubPreparar,
  draw:typeof c2draw==='function'?c2draw:c2render,render:c2render,renderNow:typeof c2renderNow==='function'?c2renderNow:c2render,
  invalidate:typeof c2invalidate==='function'?c2invalidate:function(){},page:function(n){if(typeof C2_PAGE!=='undefined'){if(n!=null)C2_PAGE.n=n;return C2_PAGE.n;}return 1;}})`;
  return vm.runInNewContext(stubs+src+api,{console,Promise,setTimeout});
}

/* Datos sintéticos: reporte UA con n CRC en 2 polígonos; la mitad cambia «Descripción Del Uso». */
const KEY='Código de Referencia Catastral',H=[KEY,'Descripción Del Uso'];
function crc(i){return '150112'+(i%2?'19':'20')+String(1+Math.floor(i/100)).padStart(3,'0')+String(i%100).padStart(3,'0')+'0101010010';}
function datos(T,n,tag){
  const rows=s=>Array.from({length:n},(_,i)=>{const r={};r[KEY]=crc(i);r['Descripción Del Uso']=s==='B'&&i%2===0?'DESPUES'+tag:'ANTES';return r;});
  const ctx={preset:{id:'UA',key:KEY},A:{headers:H,rows:rows('A'),day:'2026-11-01'},B:{headers:H,rows:rows('B'),day:'2026-11-02'}};ctx.RES=T.compare(ctx);
  const fila=(i,poly)=>({tecnico:i%3?'TEC'+(i%4):'SIN ASIGNAR',polygon:poly,sheet:'VAL_USO_CIIU',validator:i%5?'VAL_USO_CIIU':'VAL_CRC',rawCode:crc(i),partial:'',numeric:false,idLote:false,piso:'',
    state:['APLICA','NO APLICA','OTRO CAMBIO'][i%3],observation:'obs '+i,revision:'',message:'',referencia:'',noState:false,inicial:{}});
  const files=[{name:'r1_260000001.xlsx',polygon:'260000001',sheets:[],totals:{},rows:[]},{name:'r2_260000002.xlsx',polygon:'260000002',sheets:[],totals:{},rows:[]}];
  for(let i=0;i<n;i++)files[i%2].rows.push(fila(i,files[i%2].polygon));
  return {board:[ctx],files};
}
function cargar(T,n,tag){const d=datos(T,n,tag||'');T.set(s=>{s.DISTRICTS[0].board=d.board;s.DISTRICTS[0].c2=d.files;});return d;}
function cuerpo(T){return T.DOM.c2Body.innerHTML;}
function filasHtml(h){return h.split('</tr>').filter(Boolean);}

module.exports={armar,datos,cargar,cuerpo,filasHtml};
if(require.main!==module)return;

(async function(){
  const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  const T=armar(html);
  cargar(T,250);

  // 1) Un dibujado calcula una vez; filtros de la tabla, páginas y asignaciones reutilizan la memoria.
  T.draw();assert.strictEqual(T.llamadas(),1);
  const total=T.assign(T.rowsDirectas()), visibles=total.length;assert(visibles>200,'se esperaban más de 200 filas: '+visibles);
  assert.strictEqual(filasHtml(cuerpo(T)).length,100);assert.match(T.DOM.c2PageInfo.textContent,new RegExp('Filas 1–100 de '+visibles+' · página 1 de 3'));
  assert(T.DOM.c2Prev.disabled&&!T.DOM.c2Next.disabled);
  const stats=T.DOM.c2Stats.innerHTML,summary=T.DOM.c2Summary.innerHTML;
  // Página 2 = filas 101..200 de la tabla completa; totales y resumen no cambian al paginar.
  const completo=filasHtml((function(){const out=[];for(let p=1;p<=3;p++){T.page(p);T.draw();out.push(cuerpo(T));}return out.join('');})());
  assert.strictEqual(completo.length,visibles);
  T.page(2);T.draw();assert.deepStrictEqual(filasHtml(cuerpo(T)),completo.slice(100,200));
  assert.strictEqual(T.DOM.c2Stats.innerHTML,stats);assert.strictEqual(T.DOM.c2Summary.innerHTML,summary);
  T.page(3);T.draw();assert.strictEqual(filasHtml(cuerpo(T)).length,visibles-200);assert(T.DOM.c2Next.disabled&&!T.DOM.c2Prev.disabled);
  T.DOM.c2Technician.value='TEC1';T.page(1);T.draw();T.DOM.c2Validator.value='VAL_USO_CIIU';T.draw();T.DOM.c2Result.value='';T.draw();
  assert(filasHtml(cuerpo(T)).every(f=>f.includes('<td>TEC1</td>')));
  T.set(s=>{s.ASG['260000001']={VAL_CRC:'tec asignado'};});T.DOM.c2Technician.value='';T.DOM.c2Validator.value='';T.draw();
  assert.strictEqual(T.llamadas(),1,'filtros, páginas y asignaciones no deben recalcular el cruce');
  assert(cuerpo(T).includes('TEC ASIGNADO'));assert(!T.rowsDirectas().some(r=>r.tecnico==='TEC ASIGNADO'),'las filas guardadas no se modifican');
  T.set(s=>{s.ASG={};});

  // 2) Exportación: mismas hojas que con un cálculo directo, sin recalcular.
  assert.deepStrictEqual(JSON.parse(JSON.stringify(T.sheets())),JSON.parse(JSON.stringify(T.sheets(T.assign(T.rowsDirectas())))));
  let n=T.llamadas();T.sheets();assert.strictEqual(T.llamadas(),n);

  // 3) Varias llamadas a c2render en una misma acción → un solo dibujado.
  let dibujos=0;const orig=T.DOM.c2Body;T.DOM.c2Body=new Proxy(orig,{set(o,k,v){if(k==='innerHTML')dibujos++;o[k]=v;return true;}});
  T.render();T.render();T.render();T.render();T.render();assert.strictEqual(dibujos,0);await Promise.resolve();await Promise.resolve();assert.strictEqual(dibujos,1);
  T.DOM.c2Body=orig;

  // 4) Sí recalcula ante cada cambio de entrada (aun sin llamar a c2invalidate).
  function recalcula(nombre,cambio){const a=T.llamadas();cambio();T.draw();assert.strictEqual(T.llamadas(),a+1,'no recalculó al '+nombre);T.draw();assert.strictEqual(T.llamadas(),a+1,'recalculó dos veces al '+nombre);}
  recalcula('reemplazar un Excel',()=>{const d=datos(T,250,'X');T.set(s=>{const f=s.DISTRICTS[0].c2.slice();f[0]=d.files[0];s.DISTRICTS[0].c2=f;});});
  recalcula('cargar otro Excel',()=>{T.set(s=>{s.DISTRICTS[0].c2=s.DISTRICTS[0].c2.concat([{name:'r3.xlsx',polygon:'260000003',sheets:[],totals:{},rows:[]}]);});});
  T.set(s=>{s.DISTRICTS[0].c2=[];});T.draw();assert.strictEqual(T.DOM.c2FilesSummary.textContent,'Ningún archivo cargado.');   // limpiar: sin filas que mostrar
  {const a=T.llamadas();assert.strictEqual(T.sheets()[0].aoa.length,1,'exportar tras limpiar no debe traer filas viejas');assert.strictEqual(T.llamadas(),a+1);}
  recalcula('volver a cargar',()=>cargar(T,250));
  recalcula('comparar de nuevo un reporte',()=>T.set(s=>{const c=s.DISTRICTS[0].board[0];c.RES=T.compare(c);}));
  recalcula('quitar un reporte',()=>T.set(s=>{const c=s.DISTRICTS[0].board[0];c.B=null;c.RES=null;}));
  recalcula('reponer el reporte',()=>cargar(T,250));
  recalcula('cambiar el registro de descargas',()=>T.set(s=>{s.DISTRICTS[0].registro=[];}));
  recalcula('agregar al registro',()=>T.set(s=>{s.DISTRICTS[0].registro.push({codigo:'x'});}));
  recalcula('cambiar el filtro de ubicación',()=>T.set(s=>{s.FILTER_STATE.l[0].add('19');}));
  recalcula('quitar el filtro de ubicación',()=>T.set(s=>{s.FILTER_STATE.l[0].clear();}));
  recalcula('pegar CRC',()=>{T.DOM.fPaste.value=crc(1);});
  recalcula('borrar CRC pegado',()=>{T.DOM.fPaste.value='';});
  recalcula('escribir un segmento',()=>{T.DOM.lLote.value='001';});
  T.DOM.lLote.value='';T.draw();
  recalcula('cambiar «Avisar NO APLICA»',()=>{T.DOM.c2NoAplica.checked=false;});
  T.DOM.c2NoAplica.checked=true;T.draw();
  recalcula('cambiar de polígono',()=>T.setPoly({code:'260000001',keys:new Set(['19|001','19|002','19|003'])}));
  recalcula('quitar el polígono',()=>T.setPoly(null));
  recalcula('cambiar de distrito',()=>T.set(s=>{const d=datos(T,50,'D2');s.DISTRICTS.push({board:d.board,c2:d.files,registro:null});T.setCur(1);}));
  recalcula('volver al distrito',()=>T.setCur(0));
  recalcula('restaurar la sesión',()=>{const d=datos(T,50,'S');T.setDistricts([{board:d.board,c2:JSON.parse(JSON.stringify(d.files)),registro:null}]);});
  cargar(T,250);T.draw();
  recalcula('c2invalidate',()=>T.invalidate());
  // c2invalidate vuelve a la página 1.
  T.page(3);T.invalidate();assert.strictEqual(T.page(),1);

  // 5) Publicar justo después de cargar un archivo usa el archivo nuevo, aunque la tabla no se haya redibujado.
  T.draw();const viejo=T.preparar('k','',false);
  const nuevo=datos(T,250,'NUEVO');nuevo.files.forEach(f=>f.rows.forEach(r=>{r.state='APLICA';}));T.set(s=>{s.DISTRICTS[0].c2=nuevo.files;});   // Excel nuevo, sin dibujar
  const prep=T.preparar('k','',false), esperado=T.assign(T.rowsDirectas());
  for(const p of ['260000001','260000002']){
    const filas=esperado.filter(r=>r.polygon===p);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(prep.payloads[p])),JSON.parse(JSON.stringify(T.payload(p,filas,'k',false,{parcial:false,parcialDetalle:[]}))));
    // 6) Varios polígonos seguidos: cada payload tiene solo sus filas.
    assert(prep.payloads[p].filas.every(f=>f.poligono===p));assert.strictEqual(prep.payloads[p].totales.filas,filas.length);
  }
  assert.notDeepStrictEqual(JSON.parse(JSON.stringify(prep.payloads)),JSON.parse(JSON.stringify(viejo.payloads)),'debía publicar los datos nuevos');
  // La publicación no altera lo que muestra la tabla.
  T.draw();const a=T.llamadas();T.draw();assert.strictEqual(T.llamadas(),a);assert.strictEqual(T.ERRORES.length,0,T.ERRORES.join(' | '));
  console.log('Cruce: memoria, invalidación, dibujado agrupado, paginación de 100 y publicación con datos frescos OK.');
})().catch(e=>{console.error(e);process.exitCode=1;});
