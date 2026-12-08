/* LAR TRACK (Rail Link) — camada de dados: db partilhada (runtime Claude) ou localStorage */
function put(c,o){S[c][o.id]=o;lsSave();
  if(DB)DB.collection(c).doc(o.id).set(o).catch(function(){warn("Erro ao gravar")});
  render()}
function del(c,id){delete S[c][id];lsSave();
  if(DB)DB.collection(c).doc(id).delete().catch(function(){});
  render()}
/* Cria um alerta. Em modo local não há outros aparelhos, por isso o aviso toca aqui (útil para testar);
   em modo partilhado os outros aparelhos recebem-no por onSnapshot. */
function alerta(tipo,msg,para,ref,req){
  var o={id:uid("al"),tipo:tipo,msg:msg,para:para||"",ref:ref||"",req:!!req,ts:Date.now(),by:CID,u:ME?ME.nome:"",ack:false};
  put("alerts",o);if(!DB)onAlert(o);prune()}
/* Mantém só os MAX_ALERTS alertas mais recentes (antes a colecção crescia sem limite). */
function prune(){var L=vals("alerts");if(L.length<=MAX_ALERTS)return;
  L.sort(function(a,b){return a.ts-b.ts}).slice(0,L.length-MAX_ALERTS).forEach(function(a){del("alerts",a.id)})}
function sub(c){DB.collection(c).onSnapshot(function(s){var m={};
  s.docs.forEach(function(d){var x=d.data();if(x&&x.id)m[x.id]=x});S[c]=m;
  /* só avisa por alertas novos de outros aparelhos e recentes (evita repetir histórico ao reabrir) */
  if(c=="alerts"&&rd[c])s.docChanges().forEach(function(ch){if(ch.type=="added"){var a=ch.doc.data();if(a&&a.by!==CID&&a.ts>START-30000)onAlert(a)}});
  rd[c]=true;setStatus();render()},function(){warn("Ligação partilhada interrompida")})}
try{var s0=localStorage.getItem(KEY);if(s0)S=JSON.parse(s0);["trains","requests","crossings","alerts"].forEach(function(k){if(!S[k]||typeof S[k]!="object")S[k]={}})}catch(e){}
