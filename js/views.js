/* LAR TRACK (Rail Link) — apresentação / renderização.
   Tudo o que vem dos dados passa por esc(); os botões usam data-a / data-id (ver main.js). */
var CLS={Autorizado:"g",Recusado:"r",Pendente:"y",Previsto:"y",Realizado:"g"};
function btn(cls,act,id,label,extra){return '<button class="btn sm '+cls+'" data-a="'+act+'" data-id="'+esc(id)+'"'+(extra||"")+'>'+label+'</button>'}
function btnDel(act,id){var on=armed(act+":"+id);return btn(on?"no":"s",act,id,on?"Confirmar remoção?":"Remover")}
function est(t){return t.cr?["Chegou","g"]:t.pr?["Em marcha","b"]:["Programado","y"]}
function atraso(p,r){if(!p||!r)return "";var m=Math.round((new Date(r)-new Date(p))/6e4);if(isNaN(m))return "";return m>0?'<span class="r"> · atraso '+m+' min</span>':m<0?'<span class="g"> · adiantado '+(-m)+' min</span>':'<span class="g"> · pontual</span>'}
function trem(t,x){var e=est(t);return '<div class="it"><div class="h"><div><span class="route">'+esc(t.id)+' · '+esc(t.o)+' → '+esc(t.d)+'</span><small>'+esc(t.t)+'</small></div><span class="tag '+e[1]+'">'+e[0]+'</span></div><small>Partida: prev. '+fmt(t.pp)+' · real '+fmt(t.pr)+atraso(t.pp,t.pr)+'</small><small>Chegada: prev. '+fmt(t.cp)+' · real '+fmt(t.cr)+atraso(t.cp,t.cr)+'</small>'+(x||"")+'</div>'}
function av(a){var b="";
  if(a.e=="Pendente"&&can("decide",a))b='<div class="acts">'+btn("ok","decide",a.id,"Autorizar",' data-v="Autorizado"')+btn("no","decide",a.id,"Recusar",' data-v="Recusado"')+'</div>';
  return '<div class="it"><div class="h"><div><span class="route">'+esc(a.n)+' · '+esc(a.tr)+'</span><small>'+esc(a.f)+' → '+esc(a.p)+' · '+fmt(a.h)+'</small><small>Pedido a: Estação de '+esc(a.r)+(a.u?' · feito por '+esc(a.u):'')+'</small>'+(a.dec?'<small>Decidido por '+esc(a.dec)+'</small>':'')+(a.o?'<small>Obs.: '+esc(a.o)+'</small>':"")+'</div><span class="tag '+(CLS[a.e]||"y")+'">'+esc(a.e)+'</span></div>'+b+'</div>'}
function cz(c){var pa=c.pr=="A"?c.a:c.b,es=c.pr=="A"?c.b:c.a;
  return '<div class="it"><div class="h"><div><span class="route">'+esc(c.a)+' ✕ '+esc(c.b)+'</span><small>'+esc(c.e)+' · '+fmt(c.h)+'</small><small>'+esc(pa)+' passa · '+esc(es)+' aguarda no desvio</small></div><span class="tag '+(CLS[c.s]||"y")+'">'+esc(c.s)+'</span></div>'+(c.s=="Previsto"&&(can("cruz")||can("delCruz"))?'<div class="acts">'+(can("cruz")?btn("ok","cruz",c.id,"Marcar realizado"):"")+(can("delCruz")?btnDel("delC",c.id):"")+'</div>':'')+'</div>'}
var ICO={avanco:"📨",cruzamento:"✕",partida:"🚆",chegada:"🏁"};
function lalert(){var L=vals("alerts").filter(function(a){return R==CCO||a.para==R}).sort(function(a,b){return b.ts-a.ts}).slice(0,60);
  $("alh").textContent=R==CCO?"Alertas do Centro de Controlo Operacional":"Alertas · Estação de "+R;
  $("lal").innerHTML=L.length?L.map(function(a){return '<div class="it"><div class="h"><div><span class="route">'+(ICO[a.tipo]||"•")+' '+esc(a.msg)+'</span><small>'+new Date(a.ts).toLocaleString("pt-PT")+(a.u?' · por '+esc(a.u):'')+'</small></div>'+(a.req&&!a.ack?'<span class="tag y">Por atender</span>':'')+'</div></div>'}).join(""):'<p class="empty">Sem alertas.</p>'}
function render(){
  if(!ME)return;
  $("ft").style.display=can("addTrain")?"":"none";$("fc").style.display=can("addCruz")?"":"none";refreshUsers();
  var T=vals("trains"),A=vals("requests").sort(function(a,b){return b.ts-a.ts}),C=vals("crossings"),run=T.filter(function(t){return t.pr&&!t.cr}),pen=A.filter(function(a){return a.e=="Pendente"}),pc=C.filter(function(c){return c.s=="Previsto"});
  $("kp").innerHTML=[["Comboios registados",T.length],["Em marcha",run.length],["Avanços pendentes",pen.length],["Cruzamentos previstos",pc.length]].map(function(k){return '<div class="kpi"><b>'+k[1]+'</b><span>'+k[0]+'</span></div>'}).join("");
  $("mar").innerHTML=run.length?run.map(function(t){return trem(t)}).join(""):'<p class="empty">Nenhum comboio em marcha.</p>';
  $("pen").innerHTML=pen.length?pen.map(av).join(""):'<p class="empty">Sem pedidos pendentes.</p>';
  $("prx").innerHTML=pc.length?pc.map(cz).join(""):'<p class="empty">Sem cruzamentos previstos.</p>';
  $("lt").innerHTML=T.length?T.map(function(t){var a="";
    if(!t.pr&&can("reg",t,"pr"))a=btn("ok","reg",t.id,"Registar partida",' data-k="pr"');
    else if(t.pr&&!t.cr&&can("reg",t,"cr"))a=btn("ok","reg",t.id,"Registar chegada",' data-k="cr"');
    a+=can("delTrain")?btnDel("delT",t.id):"";
    return trem(t,a?'<div class="acts">'+a+'</div>':"")}).join(""):'<p class="empty">Sem comboios registados.</p>';
  $("la").innerHTML=A.length?A.map(av).join(""):'<p class="empty">Sem pedidos.</p>';
  $("lc").innerHTML=C.length?C.map(cz).join(""):'<p class="empty">Sem cruzamentos.</p>';
  var P=pend();$("bn").innerHTML=P.map(function(a){var r=S.requests[a.ref];if(!r)return "";
    return '<div class="card"><b>📞 Pedido de avanço '+esc(r.n)+'</b><small style="display:block;color:var(--mut)">Comboio '+esc(r.tr)+' · '+esc(r.f)+' → '+esc(r.p)+' · '+fmt(r.h)+'</small><div class="acts">'+btn("ok","decide",r.id,"Autorizar",' data-v="Autorizado"')+btn("no","decide",r.id,"Recusar",' data-v="Recusado"')+btn("s","ack",a.id,"Atender")+'</div></div>'}).join("");
  var seen=+(lsGet("rl_seen")||0),un=R==CCO?vals("alerts").filter(function(a){return a.ts>seen}).length:0;
  $("bdg").innerHTML=un?'<span class="bd">'+un+'</span>':"";
  lalert();updRing();
  /* só refaz as listas de comboios se mudarem (senão fecha o menu que a pessoa tem aberto) */
  var opts=T.map(function(t){return "<option>"+esc(t.id)+"</option>"}).join("");
  document.querySelectorAll(".tl").forEach(function(s){if(s.dataset.o===opts)return;var v=s.value;s.innerHTML=opts;s.dataset.o=opts;if(v)s.value=v});
}
