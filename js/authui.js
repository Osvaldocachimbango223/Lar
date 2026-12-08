/* LAR TRACK (Rail Link) — ecrãs de autenticação e gestão de utilizadores */
var TEMP=null,BUSY=false;
function authBox(h){$("authbox").innerHTML=h;$("auth").style.display="flex";document.body.classList.add("locked")}
function authHide(){$("auth").style.display="none";document.body.classList.remove("locked")}
function aerr(m){var e=$("aerr");if(e)e.textContent=m||""}
function onEnter(ids,fn){ids.forEach(function(i){$(i).onkeydown=function(e){if(e.key=="Enter"){e.preventDefault();fn()}}})}
function run(btnId,fn){if(BUSY)return;BUSY=true;var b=$(btnId);if(b)b.disabled=true;aerr("");
  Promise.resolve().then(fn).catch(function(e){aerr(e&&e.message||"Erro inesperado.")}).then(function(){BUSY=false;if(b)b.disabled=false})}
function field(id,label,type,ac){return '<label for="'+id+'">'+label+'</label><input id="'+id+'" type="'+(type||"text")+'" autocomplete="'+(ac||"off")+'" autocapitalize="none" spellcheck="false">'}

function showSetup(){
  authBox('<h2>Criar administrador</h2><p class="empty">Primeira utilização: crie a conta de administrador. Depois poderá criar as contas do CCO e das estações.</p>'+
    field("su","Utilizador","text","username")+field("sn","Nome completo","text","name")+field("sp","Senha (mínimo "+PW_MIN+" caracteres)","password","new-password")+field("sp2","Repetir senha","password","new-password")+
    '<p id="aerr" class="r" role="alert"></p><p><button class="btn" id="sgo">Criar e entrar</button></p>');
  var go=function(){run("sgo",async function(){
    if($("sp").value!==$("sp2").value)throw new Error("As senhas não coincidem.");
    await Auth.setup({username:$("su").value,nome:$("sn").value,senha:$("sp").value});gate()})};
  $("sgo").onclick=go;onEnter(["su","sn","sp","sp2"],go);$("su").focus()}

function showLogin(msg){
  authBox('<h2>Entrar</h2>'+field("lu","Utilizador","text","username")+field("lp","Senha","password","current-password")+
    '<p id="aerr" class="r" role="alert">'+esc(msg||"")+'</p><p><button class="btn" id="lgo">Entrar</button></p>');
  var go=function(){run("lgo",async function(){await Auth.login($("lu").value,$("lp").value);gate()})};
  $("lgo").onclick=go;onEnter(["lu","lp"],go);$("lu").focus()}

function showChange(forced){
  authBox('<h2>'+(forced?"Defina uma nova senha":"Alterar senha")+'</h2>'+(forced?'<p class="empty">A sua senha é temporária. Escolha uma senha pessoal para continuar.</p>':'')+
    field("cp0","Senha actual","password","current-password")+field("cp1","Nova senha (mínimo "+PW_MIN+" caracteres)","password","new-password")+field("cp2","Repetir nova senha","password","new-password")+
    '<p id="aerr" class="r" role="alert"></p><div class="acts"><button class="btn" id="cgo">Guardar</button>'+(forced?'':'<button class="btn s" id="cno">Cancelar</button>')+'</div>');
  var go=function(){run("cgo",async function(){
    if($("cp1").value!==$("cp2").value)throw new Error("As senhas novas não coincidem.");
    await Auth.changePassword($("cp0").value,$("cp1").value);gate();toast("Senha alterada.")})};
  $("cgo").onclick=go;onEnter(["cp0","cp1","cp2"],go);if(!forced)$("cno").onclick=authHide;$("cp0").focus()}

/* Decide o que mostrar: configuração inicial, entrada, troca obrigatória de senha ou a aplicação. */
async function gate(msg){
  if(!ME){R=CCO;updRing();return (await Auth.needsSetup())?showSetup():showLogin(msg)}
  R=ME.perfil=="estacao"?ME.posto:CCO;
  $("who").textContent=ME.nome+" · "+(ME.perfil=="estacao"?"Estação de "+ME.posto:PERFIS[ME.perfil]);
  $("navus").hidden=!can("users");
  if(ME.must_change)return showChange(true);
  authHide();TEMP=null;
  var first=document.querySelector("nav button");if(first)first.click();
  render()}

/* --- gestão de utilizadores (só admin) --- */
async function refreshUsers(){
  if(!can("users"))return;
  var L;try{L=await Auth.list()}catch(e){return}
  $("lu_list").innerHTML=L.length?L.map(function(u){
    var t=TEMP&&TEMP.id==u.id?'<small>Senha temporária (mostrada só agora): <b>'+esc(TEMP.pw)+'</b></small>':"";
    return '<div class="it"><div class="h"><div><span class="route">'+esc(u.nome)+'</span><small>@'+esc(u.username)+' · '+esc(PERFIS[u.perfil]||u.perfil)+(u.posto?' de '+esc(u.posto):'')+'</small>'+(u.must_change?'<small>Tem de alterar a senha no próximo acesso</small>':'')+t+'</div><span class="tag '+(u.ativo?"g":"r")+'">'+(u.ativo?"Activo":"Inactivo")+'</span></div><div class="acts">'+
      btn("s","uReset",u.id,"Repor senha")+(u.id==ME.id?"":btn(u.ativo?"no":"ok","uToggle",u.id,u.ativo?"Desactivar":"Activar",' data-v="'+(u.ativo?0:1)+'"'))+'</div></div>'}).join(""):'<p class="empty">Sem utilizadores.</p>'}
async function addUser(){
  try{
    var r=await Auth.create({username:$("uu").value,nome:$("un").value,perfil:$("up").value,posto:$("ue").value,senha:$("uw").value});
    TEMP={id:r.user.id,pw:r.senha};setTimeout(function(){TEMP=null;refreshUsers()},120000);
    ["uu","un","uw"].forEach(function(i){$(i).value=""});toast("Utilizador criado. Copie a senha temporária da lista.");refreshUsers()
  }catch(e){warn(e.message)}}
async function resetPw(id){try{TEMP={id:id,pw:await Auth.resetPassword(id)};setTimeout(function(){TEMP=null;refreshUsers()},120000);refreshUsers()}catch(e){warn(e.message)}}
async function toggleUser(id,on){try{await Auth.setActive(id,on);refreshUsers()}catch(e){warn(e.message)}}

/* Sessão expirada ou alterada noutro separador */
setInterval(function(){if(ME&&Auth.expired()){ME=null;gate("Sessão expirada. Entre de novo.")}},30000);
window.addEventListener("storage",function(e){if(e.key==AUTH_SESSION||e.key==AUTH_USERS)Auth.init().then(function(){gate()})});
