/* Prueba de avisarAvance (título «⏳ …» + anillo en el ícono) y su convivencia con avisarFin. Datos inventados; sin Drive.
   Uso: node tests/aviso-avance.test.js */
'use strict';
var fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
var html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function cut(from,to){var i=html.indexOf(from),j=html.indexOf(to,i);assert(i>=0&&j>i,'no se halló: '+from);return html.slice(i,j);}
var bloque=cut('/* ============ Aviso de fin de proceso largo','/* ============ Fin aviso ============ */');
var wrapper=cut('async function drvCargarAviso(','\n}\n')+'\n}';

function entorno(o){
  o=o||{};var L={win:{},doc:{}},store=o.store||{},creadas=[],dibujos=0,pend=[];
  var link={a:{href:'ICONO_ORIGINAL'},getAttribute:function(k){return this.a[k];},setAttribute:function(k,v){this.a[k]=v;}};
  var doc={visibilityState:o.visible===false?'hidden':'visible',_foco:o.foco!==false,title:'Título original',hasFocus:function(){return this._foco;},
    querySelector:function(){return link;},
    createElement:function(){return {getContext:function(){return new Proxy({},{get:function(){return function(){};},set:function(){return true;}});},toDataURL:function(){dibujos++;return 'ICONO#'+dibujos;}};},
    addEventListener:function(e,f){L.doc[e]=f;}};
  var btn={hidden:true,addEventListener:function(){},setAttribute:function(){},textContent:''};
  function Noti(t,opt){this.opt=opt;this.cerrada=false;creadas.push(this);}Noti.prototype.close=function(){this.cerrada=true;};Noti.permission=o.permiso||'default';
  var win={addEventListener:function(e,f){L.win[e]=f;},focus:function(){}};
  function Img(){var self=this;if(o.imgManual)pend.push(function(){self.onload&&self.onload();});else setTimeout(function(){self.onload&&self.onload();},0);}
  var ctx={document:doc,window:win,Notification:Noti,Image:Img,localStorage:{getItem:function(k){return k in store?store[k]:null;},setItem:function(k,v){store[k]=String(v);}},
    $:function(id){return id==='avisoBtn'?btn:id==='avisoMsg'?{textContent:''}:null;},setTimeout:setTimeout,Promise:Promise};
  ctx.drvCargar=o.drvCargar;ctx.DRV={};
  vm.createContext(ctx);vm.runInContext(bloque+'\n'+(o.drvCargar?wrapper:'')+'\nthis.avisarAvance=avisarAvance;this.avisarFin=avisarFin;this.avisoCerrarAvance=avisoCerrarAvance;',ctx);
  return {ctx:ctx,doc:doc,link:link,creadas:creadas,L:L,dibujos:function(){return dibujos;},cargar:function(){pend.splice(0).forEach(function(f){f();});}};
}
var tick=function(){return new Promise(function(r){setTimeout(r,5);});};
var ORIG='Título original',ICO='ICONO_ORIGINAL';
function volver(e){e.doc.visibilityState='visible';e.doc._foco=true;e.L.doc.visibilitychange();e.L.win.focus();}
function salir(e){e.doc.visibilityState='hidden';e.doc._foco=false;}

(async function(){
  // El avance se muestra aunque el usuario esté mirando; sube en orden; sin Windows.
  var e=entorno({permiso:'granted',store:{'vc-cmp-aviso':'1'}}),t=[];
  for(var i=0;i<=3;i++){e.ctx.avisarAvance('Bajando '+i+' de 3',i,3);await tick();t.push(e.doc.title);}
  assert.deepStrictEqual(t,[0,1,2,3].map(function(i){return '⏳ Bajando '+i+' de 3 · '+ORIG;}));
  assert.notStrictEqual(e.link.a.href,ICO);assert.strictEqual(e.creadas.length,0,'el avance no envía avisos de Windows');
  // Redibuja solo si cambió el avance.
  var d=e.dibujos();e.ctx.avisarAvance('Bajando 3 de 3 (otra vez)',3,3);await tick();assert.strictEqual(e.dibujos(),d);
  e.ctx.avisarAvance('Bajando 3 de 3',2,3);await tick();assert.strictEqual(e.dibujos(),d+1);
  // Sin total: anillo completo, una sola vez.
  e=entorno();e.ctx.avisarAvance('Comparando');await tick();var d1=e.dibujos();e.ctx.avisarAvance('Comparando');await tick();
  assert.strictEqual(e.doc.title,'⏳ Comparando · '+ORIG);assert.strictEqual(e.dibujos(),d1);

  // Salir y volver a mitad del proceso conserva el avance.
  e=entorno();e.ctx.avisarAvance('Polígono 2 de 5',1,5);await tick();salir(e);e.ctx.avisarAvance('Polígono 3 de 5',2,5);await tick();
  var ic=e.link.a.href;volver(e);assert.strictEqual(e.doc.title,'⏳ Polígono 3 de 5 · '+ORIG);assert.strictEqual(e.link.a.href,ic);
  // Terminar mirando la página: exactamente los originales (ok, parcial y error).
  ['ok','parcial','error'].forEach(function(tipo){});
  for(var tipo of ['ok','parcial','error']){
    e=entorno();e.ctx.avisarAvance('Publicando 1 de 2',0,2);await tick();e.ctx.avisarFin(tipo,'x');await tick();
    assert.strictEqual(e.doc.title,ORIG,tipo);assert.strictEqual(e.link.a.href,ICO,tipo);
  }
  // Terminar fuera de la página: punto final; al volver se limpia.
  var pref={ok:'✔ Cruce listo · ',parcial:'⚠ Carga parcial · ',error:'✖ Falló · '};
  for(var tipo of ['ok','parcial','error']){
    e=entorno();e.ctx.avisarAvance('Publicando 1 de 2',0,2);await tick();salir(e);e.ctx.avisarFin(tipo,'x');await tick();
    assert.strictEqual(e.doc.title,pref[tipo]+ORIG,tipo);assert.notStrictEqual(e.link.a.href,ICO);assert(!/⏳/.test(e.doc.title));
    volver(e);assert.strictEqual(e.doc.title,ORIG);assert.strictEqual(e.link.a.href,ICO);
  }
  // Un solo aviso de Windows por proceso (aunque haya muchos avances).
  e=entorno({permiso:'granted',store:{'vc-cmp-aviso':'1'}});salir(e);
  for(i=0;i<5;i++)e.ctx.avisarAvance('Polígono '+(i+1)+' de 5',i,5);
  e.ctx.avisarFin('ok','Lote terminado: 5 polígonos');assert.strictEqual(e.creadas.length,1);
  // Dos procesos seguidos no mezclan textos.
  e=entorno();e.ctx.avisarAvance('Bajando 1 de 2',1,2);e.ctx.avisarFin('ok','x');await tick();
  e.ctx.avisarAvance('Publicando 1 de 3',0,3);await tick();assert.strictEqual(e.doc.title,'⏳ Publicando 1 de 3 · '+ORIG);
  salir(e);e.ctx.avisarFin('ok','Publicado: 3 polígonos');assert.strictEqual(e.doc.title,'✔ Publicado · '+ORIG);
  // Avance que empieza con un punto final puesto: lo reemplaza, sin acumular.
  e=entorno();salir(e);e.ctx.avisarFin('error','x');e.ctx.avisarAvance('Comparando');assert.strictEqual(e.doc.title,'⏳ Comparando · '+ORIG);
  // Imagen lenta: no repinta un avance viejo ni un punto viejo.
  e=entorno({imgManual:true});e.ctx.avisarAvance('Bajando 1 de 3',1,3);e.ctx.avisarFin('ok','x');e.cargar();assert.strictEqual(e.link.a.href,ICO,'la imagen tardía no debe pintar el avance');
  e=entorno({imgManual:true});e.ctx.avisarAvance('Bajando 1 de 3',1,3);e.ctx.avisarAvance('Bajando 2 de 3',2,3);e.cargar();assert.strictEqual(e.dibujos(),1,'solo se pinta el último avance');
  // Red de seguridad: un proceso que acaba sin avisarFin no deja «⏳» pegado.
  e=entorno();e.ctx.avisarAvance('x',1,2);e.ctx.avisoCerrarAvance();await tick();assert(!/⏳/.test(e.doc.title));assert.strictEqual(e.doc.title,ORIG);assert.strictEqual(e.link.a.href,ICO);
  // Nunca lanza.
  e=entorno();e.doc.querySelector=function(){throw new Error('boom');};e.ctx.avisarAvance('x',1,2);e.ctx.avisarFin('ok','x');

  // Sectores excluidos: parcial con la cantidad; la carga completa sin excluidos sigue 'ok'.
  async function carga(r){var e=entorno({visible:false,permiso:'granted',store:{'vc-cmp-aviso':'1'},drvCargar:async function(){return r;}});await e.ctx.drvCargarAviso(false);return e;}
  e=await carga({faltantes:0,excluidos:2,poligono:'260210019'});assert.match(e.doc.title,/^⚠ Carga parcial/);assert.match(e.creadas[0].opt.body,/2 sectores excluidos/);
  e=await carga({faltantes:0,excluidos:1,poligono:''});assert.match(e.creadas[0].opt.body,/1 sector excluido/);
  e=await carga({faltantes:3,excluidos:2,poligono:''});assert.match(e.creadas[0].opt.body,/3 archivos.*2 sectores excluidos/);
  e=await carga({faltantes:0,excluidos:0,poligono:''});assert.match(e.doc.title,/^✔ Cruce listo/);
  // Error en la carga con avance en curso: se limpia y el error se vuelve a lanzar igual.
  var boom=new Error('mensaje técnico');
  e=entorno({drvCargar:async function(){e.ctx.avisarAvance('Bajando 1 de 2',1,2);throw boom;}});var err=null;try{await e.ctx.drvCargarAviso(true);}catch(x){err=x;}
  assert.strictEqual(err,boom);assert.strictEqual(e.doc.title,ORIG);assert.strictEqual(e.link.a.href,ICO);

  // Cableado y textos (solo cantidades y etapa).
  assert(/avisarAvance\('Bajando '\+done\+' de '\+files\.length,done,files\.length\)/.test(html));
  assert(/avisarAvance\('Comparando'\);await new Promise\(function\(r\)\{setTimeout\(r,30\);\}\);[^\n]*\n\s*runAll\(\);/.test(html),'Comparando cede antes de runAll');
  assert(/avisarAvance\('Consultando Drive'\);\n\s*drvOptions\('drvPolygon'/.test(html));
  assert(/avisarAvance\('Polígono '\+\(n\+1\)\+' de '\+total,n,total\)/.test(html));
  assert(/avisarAvance\('Publicando '\+\(n\+1\)\+' de '\+elegidos\.length,n,elegidos\.length\)/.test(html));
  assert(/finally\{DRV\.busy=false;avisoCerrarAvance\(\);/.test(html)&&/finally\{L\.busy=false;avisoCerrarAvance\(\);/.test(html));
  assert(/id="avisoBtn" class="rbtn"/.test(html));
  (html.match(/avisarAvance\('[^']*'[^)]*\)/g)||[]).forEach(function(c){assert(!/crc|clave|url|name|nombre/i.test(c),c);});
  console.log('Aviso de avance: orden, convivencia con avisarFin y limpieza correctos.');
})().catch(function(e){console.error(e);process.exitCode=1;});
