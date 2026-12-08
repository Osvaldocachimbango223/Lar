/* LAR TRACK (Rail Link) — funções utilitárias */
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fmt(s){if(!s)return "—";var d=new Date(s);if(isNaN(d))return "—";return d.toLocaleDateString("pt-PT",{day:"2-digit",month:"2-digit"})+" "+d.toLocaleTimeString("pt-PT",{hour:"2-digit",minute:"2-digit"})}
function nowLocal(){var d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,16)}
function vals(c){return Object.keys(S[c]).map(function(k){return S[c][k]})}
function uid(p){return p+Date.now().toString(36).slice(-5)+Math.random().toString(36).slice(2,4)}
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function lsSave(){lsSet(KEY,JSON.stringify(S))}
function toast(m){var t=$("ts");t.textContent=m;t.style.display="block";clearTimeout(toast.h);toast.h=setTimeout(function(){t.style.display="none"},5000)}
function warn(m){toast("⚠ "+m)}
/* Confirmação dentro da página (alert/confirm não funcionam em Artifacts publicados):
   1.º toque arma o botão ("Confirmar?"), 2.º toque nos 4 s seguintes executa. */
var ARM=null;
function armed(key){return !!ARM&&ARM.key===key&&Date.now()<ARM.until}
function confirmar(key,fn){
  if(armed(key)){ARM=null;fn();return}
  ARM={key:key,until:Date.now()+4000};render();
  setTimeout(function(){if(ARM&&ARM.key===key&&Date.now()>=ARM.until){ARM=null;render()}},4100)}
