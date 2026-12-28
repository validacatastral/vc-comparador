// Manzanas de un polígono no aprobado: no entran a los conteos ni a los validadores.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),cut=(a,b)=>{const i=h.indexOf(a);assert(i>=0,a);return h.slice(i,h.indexOf(b,i));};
const T=vm.runInNewContext('var POLY_ACTIVE=null;function txt(v){return v==null?"":String(v);}function detectPreset(){return {key:"CRC"};}'+cut('var FUERA_REVISION=','function c2rows')+cut('function mzKeyOf','\n')+'\n'+cut('function mergeFiles','function slotFilled')+'({fueraDeRevision,mergeFiles})');
const c=(s,m)=>'150112'+s+m+'0010101010010'.slice(0,13);
assert.equal(c('49','012').length,24);
['012','030','057'].forEach(m=>assert(T.fueraDeRevision(c('49',m)),m));
['001','011','058'].forEach(m=>assert(!T.fueraDeRevision(c('49',m)),m));
assert(!T.fueraDeRevision(c('48','012')));assert(!T.fueraDeRevision('150110490120010101010010'));   // otro sector, otro distrito
assert(T.fueraDeRevision('15011249012001'));assert(!T.fueraDeRevision(''));assert(!T.fueraDeRevision('12'));
const f={name:'x',headers:['CRC'],lastMod:0,rows:[{CRC:c('49','011')},{CRC:c('49','012')},{CRC:c('49','057')},{CRC:c('18','012')}]},m=T.mergeFiles([f]);
assert.equal(m.rows.length,2);assert.equal(m.allRows.length,2);assert.equal(f.rows.length,4);
console.log('ok fuera-de-revision');
