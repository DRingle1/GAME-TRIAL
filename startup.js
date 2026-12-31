// Global interaction target shim: prevents ReferenceError before the 3D scene is ready.
var findTarget = function(){ return (typeof window.__petWorldFindTargetImpl === 'function') ? window.__petWorldFindTargetImpl() : null; };
window.findTarget = findTarget;


window.addEventListener('error',function(e){
  console.error('Pet World 3D runtime error:',e.error||e.message);
  let box=document.getElementById('startupError');
  if(!box){box=document.createElement('div');box.id='startupError';box.style.cssText='position:fixed;z-index:99999;inset:0;background:#14251e;color:white;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;font:16px Arial;';document.body.appendChild(box)}
  box.textContent='Ошибка запуска: '+(e.message||'ошибка графики')+(e.filename?' · '+e.filename.split('/').pop():'')+(e.lineno?' · строка '+e.lineno:'')+'. Проверь загрузку 3D-библиотеки и WebGL.';
});
window.addEventListener('unhandledrejection',function(e){
  console.error('Pet World 3D promise error:',e.reason);
});


(function(){
 try{
  const c=document.createElement('canvas');
  const gl=c.getContext('webgl2')||c.getContext('webgl')||c.getContext('experimental-webgl');
  if(!gl){const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:100000;background:#14251e;color:white;display:grid;place-items:center;padding:24px;text-align:center;font:16px Arial';d.textContent='Chrome не предоставляет WebGL. Обнови Chrome и включи аппаратное ускорение в настройках браузера, затем перезапусти его.';document.body.appendChild(d);window.__PETWORLD_NO_WEBGL__=true;}
 }catch(e){window.__PETWORLD_NO_WEBGL__=true;console.error('WebGL check failed',e)}
})();
