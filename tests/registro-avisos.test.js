/* Carga desde Drive: tras recibir el registro de descargas, el texto final de drvProgressText debe leer el panel
   de avisos (gapPanel) ya actualizado, no el de antes del registro. Corre el tramo final real de drvCargar con
   gapRender, c2invalidate y c2renderNow reales; registro y avisos sintéticos, sin Drive.
   Uso: node tests/registro-avisos.test.js */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function cut(from,to){const i=html.indexOf(from),j=html.indexOf(to,i);assert(i>=0&&j>i,'no se halló: '+from);return html.slice(i,j);}
const tramo=cut('  // Registro del descargador (solo lectura): explica los reportes faltantes.','  DRV.files=[];');
const AVISO=' · Revisa los avisos de reportes faltantes.';

function armar(codigo){
  const stubs=`
var CUR=0,DISTRICTS=[{board:[],c2:[],registro:null,registroError:false}],REP_NOMBRE={UA:'UA'},AVISOS_SIN_REGISTRO=[],AVISOS_CON_REGISTRO=[];
function esc(v){return String(v);}function asgRender(){}function c2files(){return [];}function showErr(m){throw new Error(m);}
/* gapNow sintético: los avisos dependen de si ya llegó el registro de descargas. */
function gapNow(){var d=DISTRICTS[CUR];return {bloquea:false,gaps:[],avisos:Array.isArray(d.registro)?AVISOS_CON_REGISTRO:AVISOS_SIN_REGISTRO,sectores:['15011219']};}
function el(id){var cls=new Set();return {id:id,value:'',checked:false,innerHTML:'',textContent:'',disabled:false,classList:{add:function(c){cls.add(c);},remove:function(c){cls.delete(c);},toggle:function(c,f){if(f===undefined?!cls.has(c):f)cls.add(c);else cls.delete(c);},contains:function(c){return cls.has(c);}}};}
var DOM={};function $(id){return DOM[id]||(DOM[id]=el(id));}
var REGISTRO=null;async function drvGet(){return {registro:REGISTRO};}
`;
  const src=[cut('function gapRender(){','\nfunction '),cut('/* ---- Memoria del cruce','function c2sheets(')].join('\n');
  return vm.runInNewContext(stubs+src+`
({DOM:DOM,
  preparar:function(sin,con,registro,panelVisible){AVISOS_SIN_REGISTRO=sin;AVISOS_CON_REGISTRO=con;REGISTRO=registro;DISTRICTS[0].registro=null;DISTRICTS[0].registroError=false;
    $('gapPanel').classList.toggle('hidden',!panelVisible);$('drvProgressText').textContent='';},
  tramo:async function(){var faltantes=[],excluidos=[],a='2026-11-01',b='2026-11-02',plan={dias:[a,b],sinArchivos:[],auto:null,target:{}},DRV={};
    function avance(){return '3/3';}
    ${codigo}
  }})`,{Promise,console});
}

async function caso(T,nombre,sin,con,panelAntes){
  T.preparar(sin,con,[{codigo:'15011219',reporte:'UA',fecha:'2026-11-02',estado:'FALLO'}],panelAntes);
  await T.tramo();
  const visible=!T.DOM.gapPanel.classList.contains('hidden'), texto=T.DOM.drvProgressText.textContent;
  assert.strictEqual(visible,con.length>0,nombre+': el panel no quedó actualizado');
  assert.strictEqual(texto.endsWith(AVISO),visible,nombre+': drvProgressText no coincide con el panel actualizado → «'+texto+'»');
}
async function probar(T){
  // El registro agrega avisos: el panel pasa de oculto a visible y el texto lo menciona.
  await caso(T,'registro agrega avisos',[],['⚠ UA S19: falló la descarga, vuelve a bajarlo'],false);
  // El registro quita los avisos: el panel pasa de visible a oculto y el texto ya no lo menciona.
  await caso(T,'registro quita avisos',['⚠ UA S19: no se descargó'],[],true);
  // Sin cambio de avisos: se mantiene coherente.
  await caso(T,'mismos avisos',['⚠ aviso'],['⚠ aviso'],true);
  await caso(T,'sin avisos',[],[],false);
}

(async function(){
  assert(/c2invalidate\(\);c2renderNow\(\);\n  \$\('drvProgressText'\)/.test(tramo),'drvCargar debe dibujar al momento antes de leer gapPanel');
  await probar(armar(tramo));
  // Control: con el dibujado agrupado (c2render) el texto se arma con el panel viejo; la prueba debe detectarlo.
  await assert.rejects(probar(armar(tramo.replace('c2invalidate();c2renderNow();','c2invalidate();c2render();'))),/no coincide con el panel actualizado|no quedó actualizado/);
  console.log('Registro de descargas: drvProgressText coincide con los avisos actualizados de gapPanel.');
})().catch(e=>{console.error(e);process.exitCode=1;});
