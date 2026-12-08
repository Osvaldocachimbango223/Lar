/* LAR TRACK (Rail Link) — som, vibração e notificações do navegador */
var AC=null,snd=false;
function unlock(askNotif){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();snd=true;$("snd").textContent="🔔 Som activo";$("snd").className="on";
  if(askNotif===true&&window.Notification&&Notification.permission=="default")Notification.requestPermission()}catch(e){}}
function tone(f,t,d){var o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.03)}
function vib(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function ring(){vib([300,120,300,120,300]);if(!snd)return;var t=AC.currentTime;for(var i=0;i<8;i++)tone(i%2?660:880,t+i*.17,.15)}
function beep(){vib([150]);if(!snd)return;var t=AC.currentTime;tone(1000,t,.12);tone(1320,t+.18,.16)}
function bnot(m){try{if(window.Notification&&Notification.permission=="granted")new Notification(APP,{body:m})}catch(e){}}
/* O primeiro toque na página só desbloqueia o áudio; o pedido de permissão de notificações
   só aparece quando a pessoa carrega em "Activar som". */
document.addEventListener("pointerdown",function(){if(!snd)unlock(false)},{once:true});
$("snd").onclick=function(){unlock(true)};
var ringT=null;
function updRing(){var p=pend().length;if(p&&!ringT){ring();ringT=setInterval(ring,4000)}else if(!p&&ringT){clearInterval(ringT);ringT=null}}
function pend(){return R==CCO?[]:vals("alerts").filter(function(a){return a.tipo=="avanco"&&a.para==R&&!a.ack&&a.req})}
function onAlert(a){if(!ME)return;if(R==CCO){beep();toast("🔔 "+a.msg);bnot(a.msg)}else if(a.para==R&&a.req){toast("📞 "+a.msg);bnot(a.msg);ring()}}
