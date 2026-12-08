/* LAR TRACK (Rail Link) — arranque e ligação dos eventos */
function setStatus(){
  var t=(!USE_SHARED||CHECKED)&&!DB?"○ Modo local · dados guardados só neste aparelho (localStorage)":!CHECKED?"○ A verificar dados partilhados… (entretanto, modo local)":!DB?"○ Modo local · só neste aparelho":
    (rd.trains&&rd.requests&&rd.crossings&&rd.alerts)?"● Ligado · dados partilhados em tempo real":"● Ligado · a sincronizar…";
  $("stt").textContent=t}
document.querySelectorAll(".st").forEach(function(s){s.innerHTML=EST.map(function(e){return "<option>"+e+"</option>"}).join("")});
$("ap").value="Ganda";$("ar").value="Ganda";$("ap").onchange=function(){$("ar").value=this.value};
$("up").onchange=function(){$("uew").hidden=this.value!="estacao"};$("addU").onclick=addUser;
$("out").onclick=function(){Auth.logout().then(function(){gate()})};$("pw").onclick=function(){showChange(false)};
$("addT").onclick=addTrain;$("addA").onclick=addAvanco;$("addC").onclick=addCruz;
/* Um só ouvinte para todos os botões das listas (em vez de onclick="..." dentro de strings HTML) */
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-a]");if(!b)return;
  var a=b.dataset.a,id=b.dataset.id;
  if(a=="decide")decide(id,b.dataset.v);else if(a=="reg")reg(id,b.dataset.k);else if(a=="cruz")cruz(id);else if(a=="ack")ack(id);else if(a=="uReset")resetPw(id);else if(a=="uToggle")toggleUser(id,b.dataset.v=="1");
  else if(a=="delT"||a=="delC")confirmar(a+":"+id,function(){(a=="delT"?delT:delC)(id)})});
document.querySelectorAll("nav button").forEach(function(b){b.onclick=function(){document.querySelectorAll("nav button,.sec").forEach(function(x){x.classList.remove("on")});b.classList.add("on");$(b.dataset.t).classList.add("on");if(b.dataset.t=="al"){lsSet("rl_seen",Date.now());render()}if(b.dataset.t=="us")refreshUsers();}});

setStatus();
Auth.init().then(function(){gate()}).catch(function(){showLogin()});
/* claude.use("db") pode demorar ou devolver null: a página já funciona em modo local entretanto. */
(async function(){try{if(USE_SHARED&&typeof claude!="undefined"){var db=await claude.use("db");if(db){DB=db;S={trains:{},requests:{},crossings:{},alerts:{}};["trains","requests","crossings","alerts"].forEach(sub)}}}catch(e){}
CHECKED=true;setStatus();render()})();
