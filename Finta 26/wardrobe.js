// Vertical slice behind ?fatia=1. Without the parameter every value below is the published game.
const SLICE=typeof location!=='undefined'&&new URLSearchParams(location.search).get('fatia')==='1';
// One body shared by physics, rival and drawing. Match pixels, measured from the top of the box.
const BODY=(()=>{
    const build=(height,rest)=>{const scale=.397*height/85;return {height,scale,k:scale/.397,...rest(scale/.397)}};
    return SLICE
      ? build(92,()=>({headY:10.12,headR:11.04,torsoHalf:10.12,torsoTop:22.08,side:20,jump:6.43,ball:13,tag:36,shadow:.34}))
      : build(80,k=>({headY:19*k,headR:20*k,torsoHalf:16*k,torsoTop:36*k,side:8,jump:6.8,ball:16,tag:29,shadow:.5}));
})();
// IDs are stable across saved profiles. Rarity never enters the simulation.
const grades=['Comum','Incomum','Rara','Épica','Lendária','Mítica','Imortal','DEUS'];
const gems=['#c4d1dc','#76e5aa','#66bbff','#c09aff','#ffcb51','#ff7898','#68fff6','#ffe9a3'];
// DEUS · Eclipse: one piece per category below. Visual only, like every grade.
const DEUS={gaze:13,hat:13,clothes:14,shorts:13,shoes:15,hair:19};
function deusPieces(s){return s?Object.keys(DEUS).filter(id=>s[id]===DEUS[id]).length:0}
const tones=['#f6ad72','#ffdabf','#e9af87','#c88155','#a15f3f','#77442f','#502f27','#34222a','#9baac3','#91dabc','#b2a4f6','#51789b','#31324c'];
const CATEGORIES=[
 ['body','Pinturas','Aurora|Platina|Capital|Atlas|Albion|Sol|Celeste|Xadrez|Órbita|Sierra|Cometa|Circuito|Eclipse'],
 ['skin','Pele','Porcelana|Areia|Mel|Canela|Cobre|Cacau|Ébano|Titânio|Jade|Lilás|Oceano|Obsidiana'],
 ['hair','Cabelos','Raio|Franja|Quiff|Navalha|Samurai|Pompadour|Tranças|Black power|Cachos|Moicano|Box braids|Coque alto|Mullet|Flat top|Dreads|Cristal|Chama|Aurora|Plasma solar'],
 ['gaze','Olhos','Foco|Sereno|Cicatriz|Esmeralda|Âmbar|Bicolor|Gelo|Falcão|Solar|Pulso|Eclipse|Galáxia|Íris de eclipse'],
 ['eyes','Óculos','Solar|Carbono|Pop|Ácido|Oceano|Fogo|Gelo|Violeta|Polar|Rubi|Prisma|Órbita'],
 ['mouth','Bocas','Sorriso|Confiante|Surpresa|Foco|Garra|Calma|Festa|Desafio|Onda|Grito|Canino|Dourado'],
 ['hat','Chapéus','Faixa|Boné|Gorro|Viseira|Boina|Pescador|Fones|Diadema|Coroa|Órbita|Chifres|Halo astral|Coroa do eclipse'],
 ['clothes','Camisas','Aurora|Platina|Capital|Atlas|Albion|Sol|Celeste|Xadrez|Órbita|Sierra|Vulcão|Nebulosa|Abismo|Obsidiana divina'],
 ['shorts','Shorts','Marinho|Neve|Lateral|Dupla|Xadrez|Pista|Noite|Tigre|Ouro|Magma|Íon|Cosmos|Fenda solar'],
 ['shoes','Chuteiras','Ouro|Couro|Rosa|Limão|Elétrica|Fagulha|Prata|Violeta|Neve|Veloz|Brasa|Relâmpago|Supernova|Fenda|Ouro do eclipse']
].map(([id,label,list])=>{const names=list.split('|');return {id,label,names,count:names.length}});
function grade(id,n){
    if(!n)return 0;
    if(DEUS[id]===n)return 7;
    if(id==='skin')return n<=7?0:[1,2,3,4,6][n-8];
    if(id==='shoes')return [0,2,0,1,1,2,2,1,3,0,3,4,4,5,6][n];
    if(id==='hair')return [0,1,0,0,0,2,1,2,2,1,3,3,2,2,1,3,4,5,6][n];
    return [0,0,0,1,1,1,2,2,3,4,4,5,6,6][n];
}
function fitLook(s){
    for(const {id,count} of CATEGORIES)s[id]=Math.min(count,Math.max(0,parseInt(s[id])||0));
    return s;
}
