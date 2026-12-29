// Pestaña Rentas: lo marcado en el Excel de revisión contra cómo quedó en SICUN. Datos inventados.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function cut(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,'no se halló: '+a);return html.slice(i,j);}
const T=vm.runInNewContext('var opts={normalize:true,tolerance:true};'+cut('function stripAccents','\n')+cut('function txt(v){','function normKey')+'\n'+cut('function c2norm','\n')+'\n'+cut('function c2campo','\n')+'\n'+cut('function c2up','\n')+'\n'+cut('function c2titularReglas','\n}\n')+'\n}\n'+cut('/* ===== RENTAS (inicio)','/* ===== RENTAS (fin')+
 '({rnCod,rnLista,rnCorrecto,rnUnidades,rnUnidadesApi,rnMovio,rnRepartir,rnFechas,rnPlan,rnNombre,rnMapa,rnCruzar,rnJuzgaTitular,rnSoloTecnico,rnParaNombres,rnParaPredios,rnParaCampo})');
const j=x=>JSON.parse(JSON.stringify(x));
assert.equal(T.rnCod('0000000000000000000040134'),'40134');assert.equal(T.rnCod('SM0000417945'),'SM417945');
assert.deepEqual(j(T.rnLista(', 000000211743, 000000000099')),['211743','99']);
const AC='ACTUALIZAR CODIGO',CO='CORREGIR CODIGO';
assert.deepEqual(j(T.rnCorrecto('P: 0000054645· C: 0000057629.',AC,AC)),{predio:'54645',contribs:['57629']});
assert.deepEqual(j(T.rnCorrecto('CP - 0000040055\nCC - 0000044164',AC,AC)),{predio:'40055',contribs:['44164']});
assert.deepEqual(j(T.rnCorrecto('CP: 10. CC: 20. CC: 30',AC,AC)),{predio:'10',contribs:['20','30']});
assert.deepEqual(j(T.rnCorrecto('0000308488',AC,AC)),{predio:'308488',contribs:[]});
assert.deepEqual(j(T.rnCorrecto('0000024010',AC,'SIN CODIGO')),{predio:'24010',contribs:[]});
assert.deepEqual(j(T.rnCorrecto('CC - 0000044164','CONFORME',AC)),{predio:'',contribs:['44164']});
// Observación: solo cuenta lo que dice que movió
assert.deepEqual(j(T.rnMovio('CP CORRECTO. SE CORRIGE TIPO DE DOCUMENTO')),['documento']);
assert.deepEqual(j(T.rnMovio('CP Y CC SE CORRIGE. ADEMAS SE CORRIGE, CONDICION DEL TITULAR, TIPO DE DOCUMENTO')),['condicion','documento']);
assert.deepEqual(j(T.rnMovio('NO PRESENTA CC, NUEVOS COTITULARES EN PARTIDA 43000748')),[]);
assert.deepEqual(j(T.rnMovio('SIN CODIGO PORQUE SON NUEVOS PROPIETARIOS SEGUN PARTIDA')),[]);
assert.deepEqual(j(T.rnMovio('SE CORRIGE EL TITULAR EN BASE A SUNARP. SE AGREGA TIPO DE DOCUMENTO, TIPO DE PARTIDA REGISTRAL Y NUMERO DE PARTIDA.')),['titular','documento','partida']);
assert.deepEqual(j(T.rnMovio('EL CODIGO ES CORRECTO. SE DEBE MODIFICAR TITULAR, CODIGO DE LA UNIDAD 46-052-005. SEGUN RENTAS','46-030-022')),[]);
assert.deepEqual(j(T.rnMovio('SE DEBE MODIFICAR TITULAR, CODIGO DE LA UNIDAD 46-052-005.','46-052-005')),['titular']);
assert.deepEqual(j(T.rnMovio('CP CORRECTO. CC INCOMPLETO, SOLO EXISTE UN TITULAR CON CC.')),[]);
// Cruce
const crc=n=>'15011004001'+String(n).padStart(3,'0')+'010101001'+'0';
const K='Código de Referencia Catastral',fila=(n,p,c,o)=>Object.assign({[K]:crc(n),'Código Predial de Rentas':p,'Código Contribuyente de Rentas':c,'Condición del Titular':'PROPIETARIO ÚNICO','Forma de Adquisición':'COMPRA VENTA','Tipo de Documento':'ESCRITURA PÚBLICA','Tipo de Partida Registral':'PARTIDA ELECTRÓNICA','Número de Partida Registral':'12345678'},o);
const sin={'Tipo de Partida Registral':'','Número de Partida Registral':''};
const casos=[ // [n, marca predio, marca contrib, correcto, obs, base, nuevo, esperado]
 [1,'CORREGIR CÓDIGO','CONFORME','P: 200','',['0100',', 5'],['0200','5'],'pasado'],
 [2,'CORREGIR CÓDIGO','CONFORME','P: 200','',['0100','5'],['0100','5'],'falta'],
 [3,'CORREGIR CÓDIGO','CONFORME','P: 200','',['0100','5'],['0020','5'],'distinto'],
 [4,'CONFORME','CONFORME','','',['0100','5'],['0100','5'],'igual'],
 [5,'CONFORME','CONFORME','','',['0100','5'],['0101','5'],'sinmarca'],
 [6,'SIN CÓDIGO','SIN CÓDIGO','','',['0100','5'],['',''],'pasado'],
 [7,'SIN CÓDIGO','CONFORME','','',['0100','5'],['0100','5'],'falta'],
 [8,'CONFORME','ACTUALIZAR CÓDIGO','C: 7, 6','',['0100','5'],['0100','000006, 000007'],'pasado'],
 [9,'ACTUALIZAR CÓDIGO','ACTUALIZAR CÓDIGO','300','',['0100','5'],['0300','5'],'codigo'],
 [10,'','','','',['0100','5'],['0100','5'],'nomarcado'],
 [11,'CONFORME','CONFORME','','SE AGREGA NUMERO DE PARTIDA',['0100','5',sin],['0100','5',{'Número de Partida Registral':''}],'partida'],
 [12,'CONFORME','CONFORME','','SE CORRIGE TIPO DE DOCUMENTO',['0100','5'],['0100','5'],'igual'],   // quedó completo
 [17,'CONFORME','CONFORME','','SE CORRIGE CONDICION DEL TITULAR',['0100','5'],['0100','5'],'revisar'],
 [13,'CONFORME','CONFORME','','',['0100','5',sin],['0100','5',sin],'igual'],   // partida incompleta, pero nadie la observó
 [14,'CONFORME','DISTINTO TITULAR','','',['0100','5'],['0100','5'],'igual'],
 [15,'CONFORME','INCOMPLETO','','',['0100','5'],['0100','5'],'igual'],
 [16,'CONFORME','CONFORME','','',['0100','5'],null,'noesta']];
const units=T.rnUnidades([[K,'REVISADO POR','PREDIO','CONTRIBUYENTE','CÓDIGO CORRECTO\n(P: predio · C: contrib.)','OBSERVACIONES']].concat(casos.map(c=>[crc(c[0]),'ANA',c[1],c[2],c[3],c[4]])));
assert.equal(units.length,casos.length);
const lado=i=>T.rnMapa(casos.filter(c=>c[i]).map(c=>fila(c[0],...c[i])));
assert.deepEqual(j(T.rnNombre('rep_UA_15011004_261201 (1).xlsx')),{tipo:'UA',sector:'15011004',dia:'261201'});
const rep=T.rnRepartir([{tipo:'UA',sector:'15011004',dia:'261223',mapa:lado(6)},{tipo:'UA',sector:'15011004',dia:'261201',mapa:lado(5)}]);
assert.equal(rep['15011004'].diaBase,'261201');assert.equal(rep['15011004'].diaNuevo,'261223');
const r=T.rnCruzar(units,rep);casos.forEach((c,i)=>assert.equal(r[i].estado,c[7],'caso '+c[0]+': '+JSON.stringify(r[i])));
// Directriz de contribuyentes
const J=(m,b,n,t,c)=>T.rnJuzgaTitular(m,b,n,t,c).e,D='DISTINTO TITULAR',I='INCOMPLETO';
assert.equal(J(D,['5'],['7'],['7'],true),'pasado');assert.equal(J(D,['5'],['8'],['7'],true),'pasado');assert.equal(J(D,['5'],['8'],['7'],false),'revisar');   // el predio en Rentas puede seguir a nombre del dueño anterior
assert.equal(J(D,['5'],['5'],['7'],false),'igual');assert.equal(J(D,['5'],['5'],['7'],true),'revisar');
assert.equal(J(D,['5'],[],[],true),'pasado');assert.equal(J(D,['5'],[],[],false),'revisar');
assert.equal(J(D,['5'],['7'],[],true),'pasado');assert.equal(J(D,['5'],['7'],null,true),'pasado');assert.equal(J(D,['5'],['7'],null,null),'revisar');   // sin reporte de Titulares no se da por bueno
assert.equal(J(I,['5'],['5'],['5'],false),'igual');assert.equal(J(I,['5'],['5'],['5','6'],false),'igual');assert.equal(J(I,['5'],['5'],['9'],false),'igual');assert.equal(J(I,['5','6'],['6'],['5'],false),'revisar');assert.equal(J(I,['5','6'],['6'],['5'],true),'marca');assert.equal(J(I,[],[],['5'],false),'marca');assert.equal(J(D,['5'],['5'],['5'],true),'igual');assert.equal(J(I,['5'],['5','6'],['5'],false),'marca');assert.equal(J(I,['5'],[],[],true),'marca');
// Escribió solo el que agregó: vale si el que queda es titular en Rentas; si no, quedó distinto
const agrega=t=>T.rnCruzar(T.rnUnidadesApi([[crc(1),'ANA','CONFORME','CORREGIR CÓDIGO','',['9'],[],t]]),T.rnRepartir([{tipo:'UA',sector:'15011004',dia:'261201',mapa:T.rnMapa([fila(1,'0100','5')])},{tipo:'UA',sector:'15011004',dia:'261223',mapa:T.rnMapa([fila(1,'0100','5, 9')])}]))[0].estado;
assert.equal(agrega(['5']),'marca');assert.equal(agrega(['9']),'revisar');
// REVISADO SICUN: quita un aviso, nunca un código sin pasar, y vence si SICUN cambia después
const vis=(v,mC,tit,cods)=>T.rnCruzar(T.rnUnidadesApi([[crc(1),'ANA','CONFORME',mC,'',mC==='CORREGIR CÓDIGO'?['9']:[],[],tit,v]]),T.rnRepartir(Object.keys(cods).map(d=>({tipo:'UA',sector:'15011004',dia:d,mapa:T.rnMapa([fila(1,'0100',cods[d])])}))))[0].estado;
const v23=['261223','h'],I2=['7'],DT='DISTINTO TITULAR';
assert.equal(vis(0,DT,I2,{261201:'5',261223:'6'}),'revisar');assert.equal(vis(1,DT,I2,{261201:'5',261223:'6'}),'revisar');
assert.equal(vis(v23,DT,I2,{261201:'5',261223:'6'}),'visto');assert.equal(vis(v23,DT,I2,{261201:'5',261223:'6',261226:'6'}),'visto');
assert.equal(vis(v23,DT,I2,{261201:'5',261223:'6',261226:'8'}),'revisar');assert.equal(vis(v23,DT,I2,{261201:'5',261226:'6'}),'revisar');
assert.equal(vis(v23,'CORREGIR CÓDIGO',['9'],{261201:'5',261223:'5'}),'falta');assert.equal(vis(v23,'CORREGIR CÓDIGO',['9'],{261201:'5',261223:'8'}),'distinto');
// El contribuyente va con la persona: con el reporte de Titulares
{const per=(id,c)=>Object.assign({[K]:crc(1),'Nro. Documento Identidad':id},{'Código Contribuyente de Rentas':c}),cx=(mP,mC,cc,antes,ahora,ta,tn,nP)=>T.rnCruzar(T.rnUnidadesApi([[crc(1),'ANA',mP,mC,'',cc,[],['7']]]),T.rnRepartir([['261201','0100',antes,ta],['261223',nP===undefined?'0100':nP,ahora,tn]].flatMap(x=>[{tipo:'UA',sector:'15011004',dia:x[0],mapa:T.rnMapa([fila(1,x[1],x[2])])},{tipo:'TIT',sector:'15011004',dia:x[0],mapa:T.rnMapa(x[3].map(p=>per(...p)))}])))[0];
let x=cx('SIN CÓDIGO','SIN CÓDIGO',[],'5','5',[['1','5']],[['1','5']]);assert.equal(x.estado,'falta');assert.equal(x.contrib.e,'revisar');assert.match(x.extra.join(' '),/en SICUN borra 100\..*déjalo en SICUN y corrige tu Excel/);
x=cx('SIN CÓDIGO','SIN CÓDIGO',[],'5','5',[['1','5']],[['2','5']],'');assert.equal(x.estado,'falta');                              // cambió la persona: el código sí sobra
x=cx('CONFORME','SIN CÓDIGO',[],'5','8',[['1','5']],[['2','8']]);assert.equal(x.estado,'revisar');assert.match(x.extra[0],/titular nuevo/);
x=cx('CONFORME','ACTUALIZAR CÓDIGO',['6'],'5','5, 6',[['1','5']],[['1','5'],['2','6']]);assert.equal(x.estado,'marca');assert.match(x.extra[0],/falta la lista completa/);assert.deepEqual(j(x.excel),['CONFORME','ACTUALIZAR CÓDIGO','C: 5, 6','ya']);
x=cx('CONFORME','DISTINTO TITULAR',[],'5','5',[['1','5'],['2','']],[['1','5'],['3','']]);assert.equal(x.estado,'igual');           // cambió otro cotitular, no el del código
x=cx('CONFORME','CONFORME',[],'5','5',[['1','5']],[['1','5']],'0200');assert.equal(x.estado,'sinmarca');assert.match(x.extra[0],/cambió de 100 a 200/);assert.deepEqual(j(x.excel),['ACTUALIZAR CÓDIGO','CONFORME','P: 200','si']);}
{const n=d=>['UA','TIT'].map(t=>({name:'rep_'+t+'_15011004_'+d+'.xlsx'})),fs2=['261201','261223','261226'].flatMap(n),u=T.rnUnidadesApi([[crc(1),'ANA','','','',[],[],[],v23]]);
assert.equal(T.rnPlan(fs2)[0].files.length,4);assert.deepEqual(j(T.rnPlan(fs2,u)[0].files.map(f=>f.name)).filter(f=>/261223/.test(f)),['rep_UA_15011004_261223.xlsx']);}
// Mismo reporte bajado dos veces el mismo día: el más reciente, venga en el orden que venga
{const a={name:'rep_UA_15011004_261223.xlsx',modificado:'2026-12-23T21:00:00Z',id:'a'},b={name:a.name,modificado:'2026-12-23T23:00:00Z',id:'b'},o={name:'rep_UA_15011004_261201.xlsx',id:'o'};
[[a,b,o],[b,a,o]].forEach(l=>{const p=T.rnPlan(l)[0];assert.deepEqual(j(p.files.map(f=>f.id)).sort(),['b','o']);assert.equal(p.hora,b.modificado);});}
// Publicar un solo técnico conserva a los demás del sector
{const q=n=>({crc:crc(n),estado:'falta',predio:['','',''],contrib:['','',''],detalle:''}),de=c=>({[crc(1)]:'ANA',[crc(2)]:'LUIS',[crc(3)]:'LUIS'})[c]||'',S=['15011004'],ids=l=>j(l.map(f=>f.crc));
assert.deepEqual(ids(T.rnSoloTecnico([q(1),q(2)],[q(3),q(1),q(9)],'ANA',de,S)),[crc(1),crc(3)]);assert.deepEqual(ids(T.rnSoloTecnico([q(1),q(2)],[],'ANA',de,S)),[crc(1)]);assert.deepEqual(ids(T.rnSoloTecnico([],[q(1),q(3)],'ANA',de,S)),[crc(3)]);assert.deepEqual(ids(T.rnSoloTecnico([],[q(3)],'ANA',de,['15011005'])),[]);}
// NO REVISIÓN en el Excel subido a mano: no se cruza
{const cab=['Código de Referencia Catastral','REVISADO POR','PREDIO','CONTRIBUYENTE','CÓDIGO CORRECTO','OBSERVACIONES','ENTRA A REVISIÓN'],f=(n,e)=>[crc(n),'ANA','CONFORME','CONFORME','','',e];
assert.equal(T.rnUnidades([cab,f(1,'NO REVISIÓN'),f(2,'SÍ'),f(3,'')]).length,2);assert.equal(T.rnUnidades([cab.slice(0,6),f(1,'').slice(0,6)]).length,1);}
// Nombres: qué se pregunta y qué pasa con la respuesta (CONFORME sin cambios también sale)
{const pr=(id,c,n)=>({[K]:crc(1),'Nro. Documento Identidad':id,'Código Contribuyente de Rentas':c,'Apellido Paterno':n,'Apellido Materno':'','Nombres':'ANA','Razón Social':''}),us=(mC,cc)=>T.rnUnidadesApi([[crc(1),'ANA','CONFORME',mC,'',cc||[],[],['5']]]),
R=T.rnRepartir(['261201','261223'].flatMap(d=>[{tipo:'UA',sector:'15011004',dia:d,mapa:T.rnMapa([fila(1,'0100','5, 6')])},{tipo:'TIT',sector:'15011004',dia:d,mapa:T.rnMapa([pr('12345678','0005','PEREZ'),pr('87654321','6','RUIZ')])}]));
const q=j(T.rnParaNombres(us('CONFORME'),R));assert.deepEqual(q,{filas:[[crc(1),'5',[['PEREZ','','ANA','']],[['RUIZ','','ANA','']]],[crc(1),'6',[['RUIZ','','ANA','']],[['PEREZ','','ANA','']]]],sin:0,duenos:[]});assert(!JSON.stringify(q).includes('12345678'),'sin documentos');
const con=(mC,aj,cc)=>{const u=us(mC,cc);u[0].ajenos=aj;return T.rnCruzar(u,R)[0];};
assert.equal(con('CONFORME',[]).estado,'igual');let x=con('CONFORME',['6']);assert.equal(x.estado,'otro');assert.match(x.extra[0],/contribuyente 6 figura con otro nombre, y no encontré/);assert.deepEqual(j(x.excel),['CONFORME','ACTUALIZAR CÓDIGO','C: 5','luego']);
assert.equal(con('CONFORME',['99']).estado,'igual');                                       // ese código ya no está en SICUN
x=con('CORREGIR CÓDIGO',['6'],['7']);assert.equal(x.estado,'falta');assert.equal(x.extra.length,2);}   // no tapa lo que falta pasar
// Desplegables exactos según lo que responde Rentas
{const per=(id,c)=>({[K]:crc(1),'Nro. Documento Identidad':id,'Código Contribuyente de Rentas':c}),cx=(mP,mC,cod,uno,dos,rentas,aj,tit)=>{const u=T.rnUnidadesApi([[crc(1),'ANA',mP,mC,cod[0],cod[1],[],tit||['7']]]);u[0].ajenos=aj||[];u[0].rentas=Object.assign({hecho:true,sug:{},inv:{},no:[]},rentas);
 return T.rnCruzar(u,T.rnRepartir([['261201',uno],['261223',dos]].flatMap(([d,x])=>[{tipo:'UA',sector:'15011004',dia:d,mapa:T.rnMapa([fila(1,x[0],x[1])])},{tipo:'TIT',sector:'15011004',dia:d,mapa:T.rnMapa(x[2].map(p=>per(...p)))}])))[0];},A=['100','5',[['1','5']]];
let x=cx('CONFORME','CONFORME',['',[]],A,A,{sug:{5:['8']}},['5']);assert.equal(x.estado,'otro');assert.match(x.extra[0],/el 8 con el de tu titular\. Verifica.*cambia 5 por 8/);assert.deepEqual(j(x.excel),['CONFORME','ACTUALIZAR CÓDIGO','C: 8','luego']);
x=cx('SIN CÓDIGO','CONFORME',['',[]],['8','5',[['1','5']]],['','5',[['1','5']]],{sug:{5:['8']},inv:{5:['5','8']}},['5']);assert.match(x.extra[0],/al revés: en Rentas 5 es un predio y 8/);assert.deepEqual(j(x.excel),['CORREGIR CÓDIGO','ACTUALIZAR CÓDIGO','P: 5 C: 8','luego']);
x=cx('CORREGIR CÓDIGO','ACTUALIZAR CÓDIGO',['200',['9']],A,A,{pista:['sicun','']});assert.equal(x.estado,'codigo');assert.deepEqual(j(x.excel),['CONFORME','CONFORME','','si']);
x=cx('CORREGIR CÓDIGO','CONFORME',['200',[]],A,A,{pista:['ambos','']});assert.equal(x.estado,'revisar');assert.equal(x.excel[3],'si');
x=cx('SIN CÓDIGO','CONFORME',['',[]],['1000','5',[['1','5']]],['1000','5',[['1','5']]],{pista:['errata','100']});assert.equal(x.estado,'falta');assert.deepEqual(j(x.excel),['CORREGIR CÓDIGO','CONFORME','P: 100','luego']);
x=cx('SIN CÓDIGO','SIN CÓDIGO',['',[]],A,A,{});assert.equal(x.estado,'falta');assert.match(x.extra.join(' '),/en SICUN borra 100.*en Rentas 5 figura con el nombre de tu titular/);assert.deepEqual(j(x.excel),['SIN CÓDIGO','CONFORME','','si']);
x=cx('CONFORME','SIN CÓDIGO',['',[]],['100','5',[['1','5'],['2','']]],['100','',[['1',''],['2','']]],{});assert.equal(x.estado,'otro');assert.match(x.extra[0],/se borró el contribuyente 5/);
x=cx('CONFORME','SIN CÓDIGO',['',[]],['100','5',[['1','5']]],['100','',[['2','']]],{});assert.equal(x.estado,'pasado');assert.equal(x.excel,null);   // cambió el titular: borrarlo estaba bien
assert.deepEqual(j(x.titular),['cambio','5']);                                              // titular nuevo sin código: el cruce con Rentas no debe pedir nada
{const cot=(mC,uno,dos,r,aj)=>{const u=T.rnUnidadesApi([[crc(1),'ANA','CONFORME',mC,'',[],[],['7']]]);u[0].ajenos=aj||[];u[0].rentas=Object.assign({hecho:true,sug:{},inv:{},no:[]},r);const ua=c=>Object.assign(fila(1,'100',c),{'Condición del Titular':'COTITULARIDAD'});
 return T.rnCruzar(u,T.rnRepartir([['261201',uno],['261223',dos]].flatMap(([d,l])=>[{tipo:'UA',sector:'15011004',dia:d,mapa:T.rnMapa([ua(l.map(p=>p[1]).filter(Boolean).join(','))])},{tipo:'TIT',sector:'15011004',dia:d,mapa:T.rnMapa(l.map(p=>per(...p)))}])))[0];};
let y=cot('SIN CÓDIGO',[['1','5'],['2',''],['3','']],[['1',''],['2',''],['3','']]);assert.equal(y.estado,'otro');assert.deepEqual(j(y.titular),['sigue','5']);assert.deepEqual(j(y.excel),['CONFORME','INCOMPLETO','','luego']);assert.match(y.extra[0],/Si lo es: vuelve a poner 5.*Si no lo es/);
y=cot('INCOMPLETO',[['1','5'],['2','']],[['1','5'],['2','']]);assert.equal(y.estado,'igual');  // corregido: ya no avisa
y=cot('SIN CÓDIGO',[['1','5'],['2','']],[['1',''],['2','']],{},['5']);assert.deepEqual(j(y.titular),['ajeno','5']);}
// Lo que depende del titular se responde con el reporte (los dueños de Rentas son ['7'])
{const c0=(mC,cods,duenos,tit,sust)=>{const p=cods.map((c,i)=>per(String(i+1),c)),u=T.rnUnidadesApi([[crc(1),'ANA','CONFORME',mC,'',[],[],tit||['7']]]);u[0].ajenos=[];u[0].sust=!!sust;u[0].rentas={hecho:cods.some(Boolean),sug:{},inv:{},no:[],duenos};
 return T.rnCruzar(u,T.rnRepartir(['261201','261223'].flatMap(d=>[{tipo:'UA',sector:'15011004',dia:d,mapa:T.rnMapa([fila(1,'100',cods.filter(Boolean).join(','))])},{tipo:'TIT',sector:'15011004',dia:d,mapa:T.rnMapa(p)}])))[0];};
let z=c0('CONFORME',['',''],{7:0});assert.equal(z.firma,JSON.stringify(['CONFORME','CONFORME','',[]]));  // viaja con «resp»: sin ella el script no quita el aviso de Rentas
assert.equal(z.estado,'codigo');assert.deepEqual(j(z.excel),['CONFORME','DISTINTO TITULAR','','si']);assert.equal(z.resp,true);
z=c0('CONFORME',['',''],{7:1});assert.equal(z.estado,'otro');assert.deepEqual(j(z.excel),['CONFORME','ACTUALIZAR CÓDIGO','C: 7','luego']);
z=c0('CONFORME',['',''],{7:2});assert.equal(z.estado,'igual');assert.equal(z.resp,false);                  // parecido: no se afirma nada y Rentas conserva su aviso
z=c0('CONFORME',['',''],undefined);assert.equal(z.resp,false);                                             // script anterior
z=c0('CONFORME',['','']  ,{},[]);assert.deepEqual(j(z.excel),['CONFORME','SIN CÓDIGO','','si']);
z=c0('CONFORME',['5'],{},['7']);assert.equal(z.estado,'codigo');assert.equal(z.excel[1],'DISTINTO TITULAR');
z=c0('CONFORME',['5'],{},['5','7']);assert.equal(z.estado,'igual');assert.equal(z.resp,true);              // el otro dueño de Rentas no es titular en SICUN
z=c0('CONFORME',['5',''],{7:1},['5','7']);assert.equal(z.estado,'otro');assert.equal(z.excel[2],'C: 5, 7');
z=c0('DISTINTO TITULAR',['5'],{},['5']);assert.equal(z.excel[1],'CONFORME');
z=c0('CONFORME',['5'],{},['7'],true);assert.equal(z.estado,'igual');}                                      // ya sustentado: no se vuelve a pedir
x=cx('CORREGIR CÓDIGO','CONFORME',['200',[]],['8','',[['1','']]],['200','',[['1','']]],{campo:['8',1,['200']]});assert.equal(x.estado,'otro');assert.match(x.extra[0],/campo de predio.*8 figura.*su predio es 200/);assert.deepEqual(j(x.excel),['CORREGIR CÓDIGO','ACTUALIZAR CÓDIGO','P: 200 C: 8','luego']);
x=cx('SIN CÓDIGO','SIN CÓDIGO',['',[]],['8','',[['1','']]],['','',[['1','']]],{campo:['8',0,['200']]});assert.equal(x.estado,'revisar');assert.match(x.extra[0],/mismos apellidos/);assert.deepEqual(j(x.excel),['CORREGIR CÓDIGO','SIN CÓDIGO','P: 200','luego']);
x=cx('CORREGIR CÓDIGO','CONFORME',['200',[]],A,A,{});assert.equal(x.estado,'falta');assert.equal(x.excel,null);assert.deepEqual(j(T.rnParaPredios([x])),[[crc(1),'100','200',['5']]]);}
// El número es el mismo, pero estaba escrito con comillas: CORREGIR está bien; solo avisa si en SICUN sigue así
{const C='000000000000"0000000200 "',ver=(b,n,mC)=>T.rnCruzar(T.rnUnidades([[K,'REVISADO POR','PREDIO','CONTRIBUYENTE','CÓDIGO CORRECTO','OBSERVACIONES'],[crc(1),'ANA','CORREGIR CÓDIGO',mC||'CONFORME','P: 0000000200','']]),T.rnRepartir([{tipo:'UA',sector:'15011004',dia:'261201',mapa:T.rnMapa([fila(1,b,'5')])},{tipo:'UA',sector:'15011004',dia:'261223',mapa:T.rnMapa([fila(1,n,'5')])}]))[0];
let x=ver(C,'0000000200');assert.equal(x.estado,'pasado');assert.equal(x.excel,null);
x=ver(C,C);assert.equal(x.estado,'revisar');assert.match(x.extra.join(),/sigue escrito con comillas/);assert.equal(x.excel,null);
x=ver('100','0000000200');assert.equal(x.estado,'pasado');}
// Sin reporte nuevo no se acusa nada
assert.equal(T.rnCruzar(units,T.rnRepartir([{tipo:'UA',sector:'15011004',dia:'261201',mapa:lado(5)}]))[1].estado,'sinreporte');
// Lo que publica el script de Rentas da el mismo resultado que el Excel
const api=T.rnUnidadesApi(units.map(u=>{const k=T.rnCorrecto(u.corr,u.mP,u.mC);return [u.crc,u.tec,u.mP,u.mC,k.predio,k.contribs,T.rnMovio(u.obs)];}));
assert.deepEqual(j(T.rnCruzar(api,rep)).map(x=>[x.crc,x.estado,x.pend]),j(r).map(x=>[x.crc,x.estado,x.pend]));
assert.deepEqual(j(T.rnUnidadesApi(undefined)),[]);
// Fechas: en Drive cada sector tiene muchas descargas. Base = 01/12; nuevo = la última desde el 18/12 (una del 04/12 no vale como nueva)
assert.deepEqual(j(T.rnFechas(['261120','261201','261204','261223','261224'])),{base:'261201',nuevo:'261224'});
assert.deepEqual(j(T.rnFechas(['261120','261201','261204'])),{base:'261201',nuevo:''});
assert.deepEqual(j(T.rnFechas(['261110','261120','261223'])),{base:'261120',nuevo:'261223'});
const plan=j(T.rnPlan(['rep_UA_15011004_261120','rep_UA_15011004_261201','rep_TIT_15011004_261201','rep_CONS_15011004_261201','rep_UA_15011004_261223','rep_UA_15011005_261201'].map(n=>({name:n+'.xlsx'}))));
assert.deepEqual(plan.map(p=>[p.sector,p.base,p.nuevo,p.files.map(f=>f.name),p.falta]),[['15011004','261201','261223',['rep_UA_15011004_261201.xlsx','rep_TIT_15011004_261201.xlsx','rep_UA_15011004_261223.xlsx'],['TIT 261223']],['15011005','261201','',['rep_UA_15011005_261201.xlsx'],['TIT 261201']]]);
console.log('ok rentas-pasado-a-sicun');
