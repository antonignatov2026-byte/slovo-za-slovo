(function(root){
 'use strict';
 const normalize=value=>String(value).trim().toLocaleLowerCase('ru-RU').replace(/ё/g,'е');
 function counts(word){const map={};for(const c of normalize(word))map[c]=(map[c]||0)+1;return map;}
 function missing(base,word){const available=counts(base),used=counts(word);return Object.keys(used).filter(c=>used[c]>(available[c]||0));}
 function checkWord(base,raw,accepted,dictionary){
  const word=normalize(raw),letters=normalize(base);
  if(!/^[а-я]{2,24}$/.test(word))return {ok:false,code:'format',message:'Нужно одно русское слово — минимум 2 буквы.'};
  if(word===letters)return {ok:false,code:'base',message:'Исходное длинное слово не засчитывается.'};
  const absent=missing(letters,word);
  if(absent.length)return {ok:false,code:'letters',message:'Не хватает букв: '+absent.map(c=>'«'+c+'»').join(', ')+'. Каждую можно взять только столько раз, сколько она есть в исходном слове.'};
  if(accepted.includes(word))return {ok:false,code:'duplicate',message:'Это слово у тебя уже есть. Найди другое!'};
  if(!dictionary.has(word))return {ok:false,code:'dictionary',message:'Нет в игровом словаре. Принимаем существительные в начальной форме, без имён и названий.'};
  return {ok:true,word};
 }
 function solutions(base,dictionary){
  const normalized=normalize(base),available=counts(base),result=[];
  for(const word of dictionary){
   if(word===normalized||word.length<2||word.length>normalized.length)continue;
   const used={};let fits=true;
   for(const c of word){used[c]=(used[c]||0)+1;if(used[c]>(available[c]||0)){fits=false;break;}}
   if(fits)result.push(word);
  }
  return result.sort((a,b)=>a.length-b.length||a.localeCompare(b,'ru'));
 }
 function validate(state,dictionary,bases){
  if(!state||state.version!==1||!bases.includes(state.base)||![60,120,180,300].includes(state.seconds)||!['ready','play','results'].includes(state.stage)||!Array.isArray(state.players)||![2,3].includes(state.players.length)||!Number.isInteger(state.turn)||state.turn<0||state.turn>=state.players.length)return false;
  if(state.stage==='play'?(!Number.isFinite(state.deadline)||state.deadline<=0):state.deadline!==null)return false;
  for(let i=0;i<state.players.length;i++){
   const p=state.players[i];
   if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>24||!Array.isArray(p.words)||p.words.length>5000||new Set(p.words).size!==p.words.length||typeof p.done!=='boolean')return false;
   if(p.words.some(w=>typeof w!=='string'||normalize(w)!==w||!checkWord(state.base,w,[],dictionary).ok))return false;
   if(state.stage==='results'?!p.done:p.done!==(i<state.turn))return false;
   if(i>state.turn&&p.words.length)return false;
  }
  if(state.stage==='results'&&state.turn!==state.players.length-1)return false;
  if(new Set(state.players.map(p=>p.name.toLocaleLowerCase('ru-RU'))).size!==state.players.length)return false;
  return true;
 }
 const api={normalize,counts,missing,checkWord,solutions,validate};
 root.WordGame=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
