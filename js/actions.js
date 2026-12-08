/* LAR TRACK (Rail Link) — acções de negócio (comboios, avanços, cruzamentos, alertas) */
function ack(id){var a=S.alerts[id];if(a&&can("ack",a)){a.ack=true;put("alerts",a)}}
function reg(id,k){var t=S.trains[id];if(!t||t[k])return;if(!can("reg",t,k))return warn(NOPERM);t[k]=nowLocal();put("trains",t);
  var h=new Date().toLocaleTimeString("pt-PT",{hour:"2-digit",minute:"2-digit"});
  if(k=="pr")alerta("partida","Comboio "+id+" partiu de "+t.o+" às "+h,"",id);else alerta("chegada","Comboio "+id+" chegou a "+t.d+" às "+h,"",id)}
function delT(id){if(!can("delTrain"))return warn(NOPERM);del("trains",id)}
function delC(id){if(!can("delCruz"))return warn(NOPERM);del("crossings",id)}
function decide(id,e){var a=S.requests[id];if(!a)return;
  if(!can("decide",a))return warn(NOPERM);
  if(a.e!=="Pendente"){warn("Este pedido já foi "+a.e.toLowerCase()+".");return}
  a.e=e;a.dec=ME.nome;put("requests",a);
  vals("alerts").forEach(function(x){if(x.ref==id&&x.req&&!x.ack){x.ack=true;put("alerts",x)}});
  alerta("avanco","Avanço "+a.n+" ("+a.tr+") "+e.toLowerCase()+" pela Estação de "+a.r,"",id)}
function cruz(id){var c=S.crossings[id];if(!c)return;if(!can("cruz"))return warn(NOPERM);c.s="Realizado";put("crossings",c);alerta("cruzamento","Cruzamento "+c.a+" ✕ "+c.b+" realizado em "+c.e,"",id)}

/* --- formulários (com validação; as mensagens aparecem no aviso do fundo do ecrã) --- */
function addTrain(){
  if(!can("addTrain"))return warn(NOPERM);
  var id=$("tn").value.trim().replace(/[^A-Za-z0-9_.-]/g,"-"),pp=$("tp").value,cp=$("tc").value,o=$("to").value,d=$("td").value;
  if(!id||!pp||!cp)return warn("Preencha o n.º e os horários previstos.");
  if(S.trains[id])return warn("Já existe um comboio com o n.º "+id+".");
  if(o===d)return warn("Origem e destino devem ser diferentes.");
  if(cp<=pp)return warn("A chegada prevista deve ser posterior à partida.");
  put("trains",{id:id,t:$("tt").value,o:o,d:d,pp:pp,pr:"",cp:cp,cr:""});
  $("tn").value="";$("nt").open=false;toast("Comboio "+id+" registado.")}
function addAvanco(){
  if(!can("addAvanco"))return warn(NOPERM);
  if(!$("at").value)return warn("Registe primeiro um comboio.");
  if(!$("ah").value)return warn("Indique a hora pretendida.");
  if($("af").value==$("ap").value)return warn("As estações devem ser diferentes.");
  var id=uid("av"),n="AV-"+id.slice(-4).toUpperCase(),a={id:id,n:n,tr:$("at").value,f:$("af").value,p:$("ap").value,r:$("ar").value,h:$("ah").value,e:"Pendente",o:$("ao").value,u:ME.nome,ts:Date.now()};
  put("requests",a);$("ao").value="";
  alerta("avanco","Pedido de avanço "+n+": comboio "+a.tr+" de "+a.f+" para "+a.p+" — pedido à Estação de "+a.r,a.r,id,true)}
function addCruz(){
  if(!can("addCruz"))return warn(NOPERM);
  if(!$("ca").value||!$("cb").value)return warn("Registe primeiro dois comboios.");
  if($("ca").value==$("cb").value)return warn("Escolha dois comboios diferentes.");
  if(!$("ch").value)return warn("Indique a hora.");
  var c={id:uid("cz"),a:$("ca").value,b:$("cb").value,e:$("ce").value,h:$("ch").value,pr:$("cp").value,s:"Previsto"};
  put("crossings",c);alerta("cruzamento","Cruzamento previsto: "+c.a+" ✕ "+c.b+" em "+c.e+" às "+fmt(c.h),"",c.id)}
