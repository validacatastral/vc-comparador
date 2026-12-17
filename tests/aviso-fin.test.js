/* Prueba de avisarFin (punto en el ícono + título + notificación): datos inventados, sin Drive ni publicación real.
   Uso: node tests/aviso-fin.test.js */
'use strict';
var fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
var html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function cut(from,to){var i=html.indexOf(from),j=html.indexOf(to,i);assert(i>=0&&j>i,'no se halló: '+from);return html.slice(i,j);}
var bloque=cut('/* ============ Aviso de fin de proceso largo','/* ============ Fin aviso ============ */');
var wrapper=cut('async function drvCargarAviso(','\n}\n')+'\n}';

function entorno(o){
  o=o||{};var listeners={win:{},doc:{}},store=o.store||{},creadas=[],pedidos=0;
  var link={a:{href:'ICONO_ORIGINAL'},getAttribute:function(k){return this.a[k];},setAttribute:function(k,v){this.a[k]=v;}};
  var doc={visibilityState:o.visible===false?'hidden':'visible',_foco:o.foco!==false,title:'Título original',hasFocus:function(){return this._foco;},
    querySelector:function(){return link;},createElement:function(){return {width:0,height:0,getContext:function(){var calls=[];return new Proxy({calls:calls},{get:function(t,k){if(k==='calls')return calls;return function(){calls.push([k].concat([].slice.call(arguments)));};},set:function(t,k,v){calls.push(['set',k,v]);return true;}});},toDataURL:function(){return 'PUNTO:'+(this._c||'');}};},
    addEventListener:function(e,f){listeners.doc[e]=f;}};
  var btn={hidden:true,_h:{},attrs:{},addEventListener:function(e,f){this._h[e]=f;},setAttribute:function(k,v){this.attrs[k]=v;},textContent:''};
  var msg={textContent:''};
  function Noti(t,opt){this.t=t;this.opt=opt;this.cerrada=false;creadas.push(this);}
  Noti.prototype.close=function(){this.cerrada=true;};
  Noti.permission=o.permiso||'default';
  Noti.requestPermission=function(cb){pedidos++;Noti.permission=o.respuesta||'denied';if(cb)cb(Noti.permission);return Promise.resolve(Noti.permission);};
  var win={addEventListener:function(e,f){listeners.win[e]=f;},focus:function(){win.enfocada=true;}};
  function Img(){var self=this;setTimeout(function(){self.onload&&self.onload();},0);}
  var ctx={document:doc,window:win,Notification:o.sinNoti?undefined:Noti,Image:Img,
    localStorage:o.sinStorage?{getItem:function(){throw new Error('x');},setItem:function(){throw new Error('x');}}:{getItem:function(k){return k in store?store[k]:null;},setItem:function(k,v){store[k]=String(v);}},
    $:function(id){return id==='avisoBtn'?btn:id==='avisoMsg'?msg:null;},setTimeout:setTimeout,Promise:Promise};
  ctx.drvCargar=o.drvCargar;ctx.DRV={};
  vm.createContext(ctx);vm.runInContext(bloque+'\n'+(o.drvCargar?wrapper:''),ctx);
  return {ctx:ctx,doc:doc,link:link,btn:btn,msg:msg,creadas:creadas,store:store,listeners:listeners,pedidos:function(){return pedidos;},Noti:Noti,win:win};
}
var tick=function(){return new Promise(function(r){setTimeout(r,5);});};

(async function(){
  // Página visible y con foco: no cambia nada.
  var e=entorno();e.ctx.avisarFin('ok','Carga completa');await tick();
  assert.strictEqual(e.doc.title,'Título original');assert.strictEqual(e.link.a.href,'ICONO_ORIGINAL');
  // No se pide permiso al cargar la página.
  assert.strictEqual(e.pedidos(),0);assert.strictEqual(e.btn.hidden,false);

  // Oculta: cambian ícono y título; al volver, exactamente como estaban.
  e=entorno({visible:false});e.ctx.avisarFin('ok','Carga completa');await tick();
  assert.strictEqual(e.doc.title,'✔ Cruce listo · Título original');assert.match(e.link.a.href,/^PUNTO:/);
  e.doc.visibilityState='visible';e.listeners.doc.visibilitychange();
  assert.strictEqual(e.doc.title,'Título original');assert.strictEqual(e.link.a.href,'ICONO_ORIGINAL');
  // Visible pero sin foco: cambia, y 'focus' restaura.
  e=entorno({foco:false});e.ctx.avisarFin('parcial','x');await tick();
  assert.strictEqual(e.doc.title,'⚠ Carga parcial · Título original');
  e.listeners.win.focus();assert.strictEqual(e.doc.title,'Título original');assert.strictEqual(e.link.a.href,'ICONO_ORIGINAL');
  // Prefijos
  e=entorno({visible:false});
  e.ctx.avisarFin('error','x');assert.strictEqual(e.doc.title,'✖ Falló · Título original');
  e.ctx.avisarFin('ok','Publicado: 2 polígonos');assert.strictEqual(e.doc.title,'✔ Publicado · Título original');
  // Dos avisos seguidos: queda el último y no se acumulan; la imagen vieja no pisa a la nueva.
  e.ctx.avisarFin('parcial','a');e.ctx.avisarFin('ok','b');assert.strictEqual(e.doc.title,'✔ Cruce listo · Título original');
  await tick();e.listeners.win.focus();await tick();
  assert.strictEqual(e.doc.title,'Título original');assert.strictEqual(e.link.a.href,'ICONO_ORIGINAL','una imagen tardía no debe repintar tras volver');
  // Tipo inválido: nada.
  e=entorno({visible:false});e.ctx.avisarFin('raro','x');assert.strictEqual(e.doc.title,'Título original');
  // Nunca lanza, aun con el DOM roto.
  e=entorno({visible:false});e.doc.querySelector=function(){throw new Error('boom');};e.ctx.avisarFin('error','x');

  // Notificación: sin permiso no hay aviso; el título y el punto sí funcionan.
  e=entorno({visible:false,permiso:'denied',store:{'vc-cmp-aviso':'1'}});e.ctx.avisarFin('ok','x');assert.strictEqual(e.creadas.length,0);assert.match(e.doc.title,/^✔/);
  // Navegador sin Notification: botón oculto, el aviso sigue.
  e=entorno({visible:false,sinNoti:true});assert.strictEqual(e.btn.hidden,true);e.ctx.avisarFin('ok','x');assert.match(e.doc.title,/^✔/);
  // Sin localStorage: no lanza.
  e=entorno({visible:false,sinStorage:true,permiso:'granted'});e.ctx.avisarFin('ok','x');
  // Permiso concedido y activado: una notificación con tag fijo, icono, y se reemplaza la anterior.
  e=entorno({visible:false,permiso:'granted',store:{'vc-cmp-aviso':'1'}});
  e.ctx.avisarFin('ok','Carga completa · polígono 260210019');e.ctx.avisarFin('parcial','Lote terminado: 3 polígonos');
  assert.strictEqual(e.creadas.length,2);assert.strictEqual(e.creadas[0].cerrada,true);
  assert.strictEqual(e.creadas[1].opt.tag,'vc-cmp-fin');assert.strictEqual(e.creadas[1].opt.icon,'./icon-192.png');
  e.creadas[1].onclick();assert.strictEqual(e.win.enfocada,true);assert.strictEqual(e.creadas[1].cerrada,true);
  // Con permiso pero desactivado en el botón: no avisa.
  e=entorno({visible:false,permiso:'granted'});e.ctx.avisarFin('ok','x');assert.strictEqual(e.creadas.length,0);
  // Al volver se cierra el aviso de Windows.
  e=entorno({visible:false,permiso:'granted',store:{'vc-cmp-aviso':'1'}});e.ctx.avisarFin('ok','x');e.listeners.win.focus();assert.strictEqual(e.creadas[0].cerrada,true);

  // Botón: el permiso se pide solo al pulsar; concedido activa y guarda; otro clic desactiva.
  e=entorno({respuesta:'granted'});assert.strictEqual(e.pedidos(),0);
  await e.btn._h.click();assert.strictEqual(e.pedidos(),1);assert.strictEqual(e.store['vc-cmp-aviso'],'1');assert.strictEqual(e.btn.attrs['aria-pressed'],'true');
  await e.btn._h.click();assert.strictEqual(e.store['vc-cmp-aviso'],'0');assert.strictEqual(e.btn.attrs['aria-pressed'],'false');
  // Denegado al pedirlo: mensaje de bloqueo. Ya bloqueado: mensaje sin volver a pedir.
  e=entorno({respuesta:'denied'});await e.btn._h.click();assert.match(e.msg.textContent,/^Chrome tiene bloqueados los avisos de esta página\. Actívalos en el candado junto a la dirección\.$/);assert.strictEqual(e.btn.attrs['aria-pressed'],'false');
  e=entorno({permiso:'denied'});await e.btn._h.click();assert.strictEqual(e.pedidos(),0);assert.match(e.msg.textContent,/bloqueados/);

  // drvCargarAviso: ok / parcial / error; el error se vuelve a lanzar tal cual.
  async function corre(core){var e=entorno({visible:false,drvCargar:core});var err=null;try{await e.ctx.drvCargarAviso(false);}catch(x){err=x;}return {e:e,err:err};}
  var r=await corre(async function(){return {faltantes:0,poligono:'260210019'};});assert.strictEqual(r.err,null);assert.strictEqual(r.e.doc.title,'✔ Cruce listo · Título original');
  r=await corre(async function(){return {faltantes:2,poligono:'Juan Pérez'};});assert.strictEqual(r.e.doc.title,'⚠ Carga parcial · Título original');
  var orig=new Error('Los sectores cambiaron. Vuelve a buscar fechas.');
  r=await corre(async function(){throw orig;});assert.strictEqual(r.err,orig);assert.strictEqual(r.e.doc.title,'✖ Falló · Título original');
  // El texto del aviso no lleva nombres, CRC, claves ni el mensaje técnico.
  var e2=entorno({visible:false,permiso:'granted',store:{'vc-cmp-aviso':'1'},drvCargar:async function(){throw new Error('CRC 15011219001001 clave=SECRETA Juan Pérez https://x/exec');}});
  try{await e2.ctx.drvCargarAviso(true);}catch(x){}
  var t=e2.creadas[0].opt.body;assert(!/CRC|SECRETA|Juan|https|\d{14}/.test(t),t);
  e2=entorno({visible:false,permiso:'granted',store:{'vc-cmp-aviso':'1'},drvCargar:async function(){return {faltantes:1,poligono:'Juan Pérez'};}});
  await e2.ctx.drvCargarAviso(false);assert(!/Juan/.test(e2.creadas[0].opt.body),e2.creadas[0].opt.body);

  // Cableado en los tres procesos (un solo aviso por proceso, sin tocar accion/drvAction).
  assert.strictEqual((html.match(/drvAction\(function\(\)\{return drvCargarAviso\(/g)||[]).length,2,'drvLoad y drvRetry');
  assert(/await drvCargarAviso\(false\);\n  \}\);/.test(html),'drvRepeat');
  assert.strictEqual((html.match(/avisarFin\(/g)||[]).length,html.match(/avisarFin\(/g).length);
  var lote=cut("$('loteRun').addEventListener('click'","(function(){\n  try{$('drvRemember')");
  assert.strictEqual((lote.match(/avisarFin\(pa\|\|om/g)||[]).length,1,'lote: un solo aviso final');
  assert(/catch\(e\)\{avisarFin\('error','El lote falló'\);throw e;\}/.test(lote));
  var pub=cut("$('pubSend').addEventListener('click'","(function(){var a=renderBoard") ;
  assert(/publicados<tot\)avisarFin\('parcial'/.test(pub)&&/conAviso\)avisarFin\('parcial'/.test(pub)&&/!publicados\)avisarFin\('error'/.test(pub)&&/avisarFin\('ok','Publicado/.test(pub));
  console.log('Aviso de fin: título, ícono, notificación y cableado correctos.');
})().catch(function(e){console.error(e);process.exitCode=1;});
