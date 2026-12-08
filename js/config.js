/* LAR TRACK (Rail Link) — configuração e estado global */
var APP="Rail Link";
var EST=["Lobito","Catumbela","Benguela","Cubal","Ganda","Caála","Huambo","Kuito","Munhango","Luena","Luau"],CCO="CCO";
var KEY="raillink_v2",CID=Math.random().toString(36).slice(2),START=Date.now(),DB=null,CHECKED=false,rd={};
var S={trains:{},requests:{},crossings:{},alerts:{}};
var MAX_ALERTS=200;
/* false = só localStorage (GitHub Pages, file://, servidor local). true = tenta a db partilhada do Claude (só existe em Artifact publicado). */
var USE_SHARED=false;
var R=CCO; /* posto actual: CCO ou nome da estação — definido pelo utilizador autenticado (ver gate() em authui.js) */
