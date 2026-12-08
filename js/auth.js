/* LAR TRACK (Rail Link) — autenticação: adaptador local (Auth) + permissões (PERMS).
   AVISO: hoje tudo vive no localStorage do navegador. Isto separa utilizadores e impede erros
   de operação, mas NÃO é segurança real (quem abrir as ferramentas de programador contorna-o).
   Para segurança a sério, troque o adaptador por uma API com MySQL e repita as permissões no
   servidor (ver docs/AUTH.md). Todos os métodos de Auth devolvem Promise, como a futura API. */
var AUTH_USERS="raillink_users_v1",AUTH_SESSION="raillink_session_v1",AUTH_FAILS="raillink_fails_v1";
var SESSION_MS=8*3600*1000,PBKDF2_ITER=150000,MAX_FAILS=5,LOCK_MS=60000,PW_MIN=8;
var PERFIS={admin:"Administrador",cco:"CCO",estacao:"Estação"};
var ME=null,NOPERM="Sem permissão para esta acção.";

/* Quem pode fazer o quê. Valores por defeito sugeridos — ajuste aqui (e depois no servidor). */
var PERMS={
  users:function(u){return u.perfil=="admin"},
  addTrain:function(u){return u.perfil!="estacao"},
  delTrain:function(u){return u.perfil!="estacao"},
  /* partida regista-se na estação de origem, chegada na de destino; CCO e admin em qualquer uma */
  reg:function(u,t,k){return u.perfil!="estacao"||(!!t&&u.posto==(k=="pr"?t.o:t.d))},
  addAvanco:function(u){return true},
  /* só a estação a quem se pede decide (o admin pode substituí-la); o CCO acompanha mas não decide */
  decide:function(u,r){return u.perfil=="admin"||(u.perfil=="estacao"&&!!r&&u.posto==r.r)},
  ack:function(u,a){return u.perfil=="estacao"&&!!a&&u.posto==a.para},
  addCruz:function(u){return u.perfil!="estacao"},
  cruz:function(u){return u.perfil!="estacao"},
  delCruz:function(u){return u.perfil!="estacao"}
};
function can(p,a,b){return !!ME&&!!PERMS[p]&&PERMS[p](ME,a,b)}
function need(p){if(!can(p))throw new Error(NOPERM)}

/* --- armazenamento e criptografia --- */
function jget(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
function b64(buf){var a=new Uint8Array(buf),s="";for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s)}
function unb64(s){var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
function rnd(n){var a=new Uint8Array(n);crypto.getRandomValues(a);return a}
async function pbkdf2(pw,salt,iter){
  if(!window.crypto||!crypto.subtle)throw new Error("Este navegador/ligação não suporta criptografia segura (use HTTPS ou localhost).");
  var k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:salt,iterations:iter},k,256))}
function eq(a,b){if(a.length!==b.length)return false;var d=0;for(var i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
function tempPw(){var al="abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789",b=rnd(10),s="";for(var i=0;i<10;i++)s+=al.charAt(b[i]%al.length);return s}

/* --- utilizadores --- */
function users(){return jget(AUTH_USERS,[])}
function saveUsers(L){if(!jset(AUTH_USERS,L))throw new Error("Não foi possível guardar (armazenamento bloqueado ou cheio).")}
function pub(u){return{id:u.id,username:u.username,nome:u.nome,perfil:u.perfil,posto:u.posto||"",ativo:u.ativo!==false,must_change:!!u.must_change}}
function find(L,id){return L.filter(function(u){return u.id==id})[0]}
function normUser(s){return String(s||"").trim().toLowerCase()}
function checkPw(p){if(!p||p.length<PW_MIN)throw new Error("A senha deve ter pelo menos "+PW_MIN+" caracteres.")}
function validar(o,L){
  if(!/^[a-z0-9._-]{3,30}$/.test(o.username))throw new Error("Utilizador: 3 a 30 caracteres (minúsculas, números, . _ -).");
  if(L.some(function(u){return u.username===o.username}))throw new Error("Esse nome de utilizador já existe.");
  if(!o.nome||o.nome.length>80)throw new Error("Indique o nome (até 80 caracteres).");
  if(!PERFIS[o.perfil])throw new Error("Perfil inválido.");
  if(o.perfil=="estacao"&&EST.indexOf(o.posto)<0)throw new Error("Escolha a estação.");
  checkPw(o.senha)}
async function mkUser(o,must){var salt=rnd(16);
  return{id:uid("u"),username:o.username,nome:o.nome,perfil:o.perfil,posto:o.perfil=="estacao"?o.posto:"",salt:b64(salt),iter:PBKDF2_ITER,hash:await pbkdf2(o.senha,salt,PBKDF2_ITER),ativo:true,must_change:!!must,criado:Date.now()}}

/* --- sessão e limite de tentativas --- */
function startSession(u){jset(AUTH_SESSION,{uid:u.id,exp:Date.now()+SESSION_MS,tok:b64(rnd(16))})}
function sessionUser(){var s=jget(AUTH_SESSION,null);if(!s||s.exp<Date.now())return null;var u=find(users(),s.uid);return u&&u.ativo!==false?u:null}
function lockLeft(n){var f=jget(AUTH_FAILS,{})[n];return f&&f.until>Date.now()?Math.ceil((f.until-Date.now())/1000):0}
function failed(n){var F=jget(AUTH_FAILS,{}),f=F[n]||{n:0,until:0};f.n++;if(f.n>=MAX_FAILS){f.until=Date.now()+LOCK_MS;f.n=0}F[n]=f;jset(AUTH_FAILS,F)}
function clearFails(n){var F=jget(AUTH_FAILS,{});delete F[n];jset(AUTH_FAILS,F)}

var Auth={
  async init(){var u=sessionUser();ME=u?pub(u):null;return ME},
  async needsSetup(){return users().length==0},
  async setup(o){
    if(users().length)throw new Error("A configuração inicial já foi feita.");
    o={username:normUser(o.username),nome:String(o.nome||"").trim(),perfil:"admin",posto:"",senha:o.senha};validar(o,[]);
    var u=await mkUser(o,false);saveUsers([u]);startSession(u);ME=pub(u);return ME},
  async login(name,senha){
    name=normUser(name);var w=lockLeft(name);
    if(w)throw new Error("Demasiadas tentativas. Tente novamente em "+w+" s.");
    var u=users().filter(function(x){return x.username==name})[0];
    /* faz sempre o mesmo trabalho, exista ou não o utilizador */
    var h=await pbkdf2(senha||"",u?unb64(u.salt):rnd(16),u?u.iter:PBKDF2_ITER);
    if(!u||u.ativo===false||!eq(h,u.hash)){failed(name);throw new Error("Utilizador ou senha incorrectos.")}
    clearFails(name);startSession(u);ME=pub(u);return ME},
  async logout(){try{localStorage.removeItem(AUTH_SESSION)}catch(e){}ME=null},
  expired:function(){return !!ME&&!sessionUser()},
  async list(){need("users");return users().map(pub)},
  async create(o){need("users");
    o={username:normUser(o.username),nome:String(o.nome||"").trim(),perfil:o.perfil,posto:o.posto,senha:o.senha||tempPw()};
    var L=users();validar(o,L);var u=await mkUser(o,true);L.push(u);saveUsers(L);return{user:pub(u),senha:o.senha}},
  async setActive(id,on){need("users");var L=users(),u=find(L,id);if(!u)throw new Error("Utilizador não encontrado.");
    if(!on){
      if(ME&&u.id==ME.id)throw new Error("Não pode desactivar a sua própria conta.");
      if(u.perfil=="admin"&&!L.some(function(x){return x.id!=id&&x.perfil=="admin"&&x.ativo!==false}))throw new Error("Tem de existir pelo menos um administrador activo.")}
    u.ativo=!!on;saveUsers(L)},
  async resetPassword(id){need("users");var L=users(),u=find(L,id);if(!u)throw new Error("Utilizador não encontrado.");
    var pw=tempPw(),salt=rnd(16);u.salt=b64(salt);u.iter=PBKDF2_ITER;u.hash=await pbkdf2(pw,salt,u.iter);u.must_change=true;saveUsers(L);return pw},
  async changePassword(atual,nova){
    if(!ME)throw new Error("Sem sessão.");var L=users(),u=find(L,ME.id);
    if(!eq(await pbkdf2(atual||"",unb64(u.salt),u.iter),u.hash))throw new Error("A senha actual está incorrecta.");
    checkPw(nova);if(nova===atual)throw new Error("A nova senha deve ser diferente da actual.");
    var salt=rnd(16);u.salt=b64(salt);u.iter=PBKDF2_ITER;u.hash=await pbkdf2(nova,salt,u.iter);u.must_change=false;saveUsers(L);ME=pub(u)}
};
