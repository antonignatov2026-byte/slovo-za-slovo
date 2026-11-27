const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const E=require('../engine.js');
const context={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../dictionary.js'),'utf8'),context);
const data=context.window.NOUN_DATA,dict=new Set(data.words.split(' ')),bases=data.bases.map(b=>b.word);
test('dictionary covers common nouns and rejects inflections / names',()=>{
 assert(dict.size>50000);assert(bases.length>=50);
 for(const w of ['кот','ток','лес','стол','слово','станция','кит','рост','рак','река','мем'])assert(dict.has(w),w);
 for(const w of ['антон','москва','собаки'])assert(!dict.has(w),w);
 assert(data.bases.every(b=>dict.has(b.word)&&b.word.length>=10&&b.solutions>=30));
});
test('normalization handles Ё and uppercase without silently stripping other characters',()=>{
 assert.equal(E.normalize('  ЁЖ  '),'еж');assert(E.checkWord('мороженое','ЁЖ',[],dict).ok);
 assert(!E.checkWord('мороженое','е-ж',[],dict).ok);assert(!E.checkWord('электростанция','кот!',[],dict).ok);
 assert(!E.checkWord('электростанция','к от',[],dict).ok);assert(!E.checkWord('электростанция','kот',[],dict).ok);
});
test('multisets enforce letter quantities, original word and own duplicates',()=>{
 assert(E.checkWord('электростанция','кот',[],dict).ok);
 assert.equal(E.checkWord('электростанция','лотос',[],dict).code,'letters'); // only one о
 assert.equal(E.checkWord('электростанция','крот',['крот'],dict).code,'duplicate');
 assert.equal(E.checkWord('электростанция','электростанция',[],dict).code,'base');
 assert.equal(E.checkWord('электростанция','керт',[],dict).code,'dictionary');
 assert.equal(E.checkWord('электростанция','я',[],dict).code,'format');
 assert(E.checkWord('электростанция','кот',[],dict).ok); // fresh player can use same word
});
test('all suggested words satisfy identical acceptance rules',()=>{
 for(const base of bases.slice(0,5))for(const word of E.solutions(base,dict))assert(E.checkWord(base,word,[],dict).ok,base+' → '+word);
});
test('save validation checks stage, all players, words, duplicates and deadline',()=>{
 const valid={version:1,base:'электростанция',seconds:120,players:[{name:'A',words:['кот'],done:true},{name:'B',words:[],done:false}],turn:1,stage:'ready',deadline:null};
 assert(E.validate(valid,dict,bases));
 assert(!E.validate({...valid,deadline:Date.now()},dict,bases));
 assert(E.validate({...valid,stage:'play',deadline:Date.now()+1000},dict,bases));
 assert(!E.validate({...valid,stage:'play',deadline:null},dict,bases));
 const bad=structuredClone(valid);bad.players[0].words.push('кот');assert(!E.validate(bad,dict,bases));
 const future=structuredClone(valid);future.players[1].words=['собаки'];assert(!E.validate(future,dict,bases));
 const duo=structuredClone(valid);duo.players[1].done=true;duo.stage='results';assert(E.validate(duo,dict,bases));
 const trio=structuredClone(duo);trio.players.push({name:'C',words:[],done:true});trio.turn=2;assert(E.validate(trio,dict,bases));
 assert(!E.validate({...trio,turn:0},dict,bases));
 const duplicateNames=structuredClone(valid);duplicateNames.players[1].name='a';assert(!E.validate(duplicateNames,dict,bases));
});
