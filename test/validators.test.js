const test=require('node:test'),assert=require('node:assert');
const {canClose,isInside}=require('../src/shared/validators');
test('protege procesos críticos',()=>{assert.equal(canClose('LSASS.exe'),false);assert.equal(canClose('chrome.exe'),true);});
test('no sale de la carpeta permitida',()=>{assert.equal(isInside('/a/Temp','/a/Temp/x'),true);assert.equal(isInside('/a/Temp','/a/Documents'),false);assert.equal(isInside('/a/Temp','/a/Temp'),false);});
