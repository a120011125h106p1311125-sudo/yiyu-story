/* B3 星墜高原 v70.21：15怪(Lv76-90,小王HPx2.2/ATKx1.15/EXPx3,MVP星墜巨龍Lv90)+新地圖,入口朱諾北側。圖鑑/標示/密度/雲霧/碰撞照v70.17-19經驗。掉落稀有不變 */
(function(){'use strict';if(window.__B3LINE__)return;
var M={
starcrystal_beetle:{cn:'星晶甲蟲',lv:76,hp:10602,atk:312,exp:891,spd:2.6,rng:1.8,aggro:8,size:3.2,rate:2.2,el:'earth',race:'insect'},
plateau_wind_eagle:{cn:'高原風鷹',lv:77,hp:6761,atk:418,exp:645,spd:4.6,rng:1.9,aggro:10,size:3.2,rate:1.6,fly:0.5,el:'wind',race:'animal'},
meteor_slime:{cn:'隕石史萊姆',lv:78,hp:11073,atk:321,exp:930,spd:2.4,rng:1.8,aggro:8,size:3.4,rate:2.3,el:'fire',race:'formless'},
starsand_fox:{cn:'星砂狐',lv:79,hp:7062,atk:431,exp:672,spd:4.2,rng:1.8,aggro:9,size:3.0,rate:1.6,el:'holy',race:'animal'},
stargazer_soul:{cn:'觀星者魂',lv:80,hp:7217,atk:437,exp:686,spd:3.0,rng:2.2,aggro:9,size:3.0,rate:1.9,fly:0.35,el:'holy',race:'undead'},
rift_lizard:{cn:'裂地巨蜥',lv:81,hp:11820,atk:336,exp:988,spd:2.6,rng:2.0,aggro:9,size:3.8,rate:2.3,el:'earth',race:'animal'},
stardust_knight:{cn:'星塵騎士',lv:82,hp:9664,atk:437,exp:840,spd:3.4,rng:2.1,aggro:10,size:3.2,rate:1.8,el:'holy',race:'human'},
starfall_guardian:{cn:'星墜守衛',lv:83,hp:21729,atk:510,exp:2570,spd:2.4,rng:2.2,aggro:11,size:4.6,rate:2.0,el:'earth',race:'formless',mini:1},
plateau_giant_goat:{cn:'高原巨羊',lv:84,hp:12618,atk:351,exp:1048,spd:3.0,rng:2.0,aggro:9,size:4.0,rate:2.2,el:'neutral',race:'animal'},
comet_imp:{cn:'彗星小鬼',lv:85,hp:8047,atk:471,exp:757,spd:4.2,rng:1.8,aggro:9,size:2.9,rate:1.6,fly:0.3,el:'fire',race:'demon'},
starcore_golem:{cn:'星核傀儡',lv:86,hp:13179,atk:362,exp:1089,spd:2.2,rng:2.1,aggro:9,size:4.0,rate:2.4,el:'earth',race:'formless'},
stardust_colossus:{cn:'星塵巨像',lv:87,hp:13469,atk:367,exp:1109,spd:2.0,rng:2.2,aggro:10,size:4.4,rate:2.4,el:'earth',race:'formless'},
meteor_hunter:{cn:'隕星獵手',lv:88,hp:11012,atk:478,exp:942,spd:3.8,rng:2.5,aggro:11,size:3.1,rate:1.8,el:'fire',race:'human'},
plateau_dragon_rider:{cn:'高原龍騎',lv:89,hp:24760,atk:558,exp:2878,spd:3.6,rng:2.2,aggro:11,size:4.2,rate:1.7,fly:0.25,el:'fire',race:'dragon',mini:1},
mvp_starfall_dragon:{cn:'星墜巨龍',lv:90,hp:40257,atk:616,exp:4200,spd:2.8,rng:3.4,aggro:12,size:6.0,rate:2.0,fly:0.3,el:'fire',race:'dragon',mvp:1}};
var SPAWNS=[];var pts=[[-16,14],[16,14],[-18,-8],[18,-8],[-8,20],[8,20],[-24,2],[24,2],[-12,-18],[12,-18],[0,-24],[-26,-20],[26,-20],[-26,20],[26,20]];
Object.keys(M).forEach(function(k,i){var n=(M[k].mini||M[k].mvp)?1:3;for(var j=0;j<n;j++){var p=pts[(i*2+j*5)%pts.length];SPAWNS.push([k,p[0]+((i+j)%3-1)*2,p[1]+((i*2+j)%3-1)*2]);}});
function rankOf(d){return d.mvp?'mvp':(d.mini?'boss':'normal');}
function inject(db){if(!db||!db.table)return;Object.keys(M).forEach(function(k){if(db.table[k])return;var d=Object.assign({},M[k]);d.id=k;d.def=0;d.fly=d.fly||0;d.onHit=false;d.jexp=d.mvp?60:20;d.rank=rankOf(d);if(d.mvp)d.full='[MVP] '+d.cn;d.maps=['starfall_plateau'];d.map='starfall_plateau';d.drops={coin:d.mvp?50:(d.mini?8:1),apple:0.3,card:d.mvp?0.02:0.0024};d.art={kind:'sheet',ref:k,desc:d.cn};db.table[k]=d;});
try{var ks=db.keys();Object.keys(M).forEach(function(k){if(ks.indexOf(k)<0)ks.push(k)});db.keys=function(){return ks.slice()};db.count=ks.length;db.all=function(){return ks.map(function(k){return db.table[k]})};}catch(e){}}
var cur=window.__MOBDB__||null;
try{var prevDesc=Object.getOwnPropertyDescriptor(window,'__MOBDB__');
 if(!prevDesc||prevDesc.configurable){Object.defineProperty(window,'__MOBDB__',{configurable:true,enumerable:true,get:function(){return cur},set:function(v){cur=v;if(prevDesc&&prevDesc.set)prevDesc.set.call(window,v);inject(v)}});}}catch(e){}
if(cur)inject(cur);
var MAP={id:'starfall_plateau',cn:'星墜高原',sub:'隕星草原・星晶裂谷',sky:0x2c3a6e,fog:[0x46589a,0.005],ground:'starfall',rep:85,terrain:{a1:1.1,k1:0.033,a2:0.5,k2:0.015,seed:37.7},props:'starfall',bound:52,music:'forest',lv:[76,90],tier:3,spawnAt:[0,28],spawns:SPAWNS,portals:[{to:'juno_sky_ruins',x:0,z:40,label:'朱諾浮空遺跡外環'}]};
function injectMap(){var R=window.__RO3__;if(!R||!R.WORLD_MAPS)return false;
 if(!R.WORLD_MAPS.starfall_plateau)R.WORLD_MAPS.starfall_plateau=MAP;
 var W2=window.__WORLD2__;if(W2&&W2.MAPS&&!W2.MAPS.starfall_plateau)W2.MAPS.starfall_plateau=MAP;
 var juno=R.WORLD_MAPS.juno_sky_ruins;
 if(juno&&juno.portals&&!juno.portals.some(function(p){return p.to==='starfall_plateau'}))
  juno.portals.push({to:'starfall_plateau',x:0,z:-40,label:'星墜高原 Lv.76~90'});
 var c=document.querySelector('#wmap .wm-canvas');
 if(c&&!c.querySelector('[data-map="starfall_plateau"]')){var b=document.createElement('button');b.className='wm-node t3';b.dataset.map='starfall_plateau';b.style.cssText='left:86%;top:84%';b.innerHTML='<b>星墜高原</b><em>Lv.76~90</em>';b.onclick=function(){R.warpTo('starfall_plateau');document.getElementById('wmap').classList.remove('on')};c.appendChild(b);}else{var ex=c.querySelector('[data-map="starfall_plateau"]');if(ex){ex.style.left='86%';ex.style.top='84%';var em=ex.querySelector('em');if(em)em.textContent='Lv.76~90';}}
 return true;}
var PROPS=[['star-crystal-lamp-post',-5,32,4.5],['star-crystal-lamp-post',5,32,4.5],['stone-lamp',-3.6,24,3.4],['stone-lamp',3.6,24,3.4],['stone-lamp',-3.6,8,3.4],['stone-lamp',3.6,8,3.4],['stone-lamp',-3.6,-8,3.4],['stone-lamp',3.6,-8,3.4],['stone-lamp',-3.6,-24,3.4],['stone-lamp',3.6,-24,3.4],['signpost',3,26,3.4],['banner-flag',-7,30,5],['banner-flag',7,30,5],['banner-flag',-7,-26,5],['banner-flag',7,-26,5],['fence-segment',-14,34,2.6],['fence-segment',14,34,2.6],['fence-segment',-16,-36,2.6],['fence-segment',16,-36,2.6],['windswept-grass',-10,20,3.4],['windswept-grass',11,18,3.4],['windswept-grass',-18,4,3.4],['windswept-grass',19,-14,3.4],['windswept-grass',-12,-30,3.4],['glowing-star-flowers',-8,14,3.2],['glowing-star-flowers',9,12,3.2],['glowing-star-flowers',-20,-6,3.2],['glowing-star-flowers',21,-28,3.2],['glowing-star-flowers',-9,-34,3.2],['glowing-star-flowers',10,-34,3.2],['star-crystal-cluster',-16,22,5],['star-crystal-cluster',17,20,5],['star-crystal-cluster',-24,-18,6],['star-crystal-cluster',24,-20,6],['meteorite-small',-13,8,4],['meteorite-small',14,6,4],['meteorite-small',-11,-16,4],['meteorite-large',-22,12,6],['meteorite-large',22,10,6],['meteorite-large',-26,-26,6],['grassland-rock-pile',-19,26,4.5],['grassland-rock-pile',20,26,4.5],['grassland-rock-pile',13,-18,4.5],['wind-eroded-rock',-27,0,5.5],['wind-eroded-rock',27,-2,5.5],['cracked-earth-rock',-15,-12,5],['cracked-earth-rock',16,-10,5],['comet-scar-stone',-25,-8,5.5],['crater-edge-rock',25,18,5.5],['dead-tree',-21,18,6.5],['dead-tree',22,-16,6.5],['dead-tree',-28,-30,6.5],['giant-goat-skeleton',18,28,5],['giant-goat-skeleton',-19,-24,5],['hunter-tent',-14,30,5],['observatory-platform',0,-20,6.5],['dragon-knight-platform',0,14,5.5],['stone-steps',0,-12,5],['teleport-circle',0,40,5]];
var COLLIDE={'star-crystal-cluster':1.2,'meteorite-large':1.4,'wind-eroded-rock':1.3,'cracked-earth-rock':1.2,'comet-scar-stone':1.3,'crater-edge-rock':1.3,'dead-tree':1.1,'giant-goat-skeleton':1.3,'hunter-tent':1.4,'observatory-platform':1.6,'grassland-rock-pile':1.1};
var texCache={};
function tex(name){if(texCache[name])return texCache[name];var img=new Image();var t=new THREE.Texture(img);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;img.onload=function(){t.needsUpdate=true};img.src='assets/prop/starfall/'+name+'.webp?v=724';texCache[name]=t;return t;}
function hasProps(R){var f=false;R.ZONE.group.children.forEach(function(o){if(o.userData&&o.userData.starfallProp)f=true;});return f;}
var _alphaTex=null;function radialAlpha(){if(_alphaTex)return _alphaTex;var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d');var gr=g.createRadialGradient(128,128,20,128,128,128);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.55,'rgba(255,255,255,0.75)');gr.addColorStop(0.82,'rgba(255,255,255,0.28)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,256,256);_alphaTex=new THREE.CanvasTexture(c);return _alphaTex;}
function hidePortalRing(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='starfall_plateau'||!R.ZONE.portals)return;
 // v70.36 B3光斑照v70.35 B4修法：app傳送門地面5.4x5.4方形Plane疊魔法陣，
 // 南(朱諾)/北(世界樹)兩門邊角呈矩形光斑；隱藏方形光圈，只留門本體+生圖傳送陣。
 R.ZONE.portals.forEach(function(pt){if(pt.ring)pt.ring.visible=false;});}
function decorate(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='starfall_plateau'||!R.ZONE.group)return;
 hidePortalRing();
 if(hasProps(R))return;
 PROPS.forEach(function(p){
  if(p[0]==='teleport-circle'){
   // v70.36 傳送陣平貼地面+圓形alpha羽化（原billboard直立發光板），對齊南門觸發z=40。
   var gm=new THREE.Mesh(new THREE.PlaneGeometry(p[3]*1.4,p[3]),
    new THREE.MeshBasicMaterial({map:tex(p[0]),alphaMap:radialAlpha(),transparent:true,depthWrite:false}));
   gm.rotation.x=-Math.PI/2;
   gm.position.set(p[1],R.terrainY(p[1],p[2])+0.06,p[2]);
   gm.renderOrder=4;gm.userData={starfallProp:p[0]};
   R.ZONE.group.add(gm);return;
  }
  var mat=new THREE.SpriteMaterial({map:tex(p[0]),transparent:true,depthWrite:false,opacity:p[0]==='cloud-mist'?0.35:1});
  var sp=new THREE.Sprite(mat);sp.center.set(0.5,0);var mist=p[0]==='cloud-mist';sp.scale.set(mist?p[3]*1.7:p[3],mist?p[3]*0.36:p[3],1);sp.position.set(p[1],R.terrainY(p[1],p[2])+(mist?0.9:0),p[2]);sp.renderOrder=p[0]==='cloud-mist'?11:10;sp.userData={starfallProp:p[0]};
  var img=sp.material.map.image;var fix=function(){if(img.naturalWidth&&!mist)sp.scale.x=p[3]*img.naturalWidth/img.naturalHeight};if(img.complete&&img.naturalWidth)fix();else img.addEventListener('load',fix);
  R.ZONE.group.add(sp);
  var cr=COLLIDE[p[0]];
  if(cr&&Math.abs(p[1])>=4&&Math.hypot(p[1],p[2]-28)>7&&R.ZONE.colliders)R.ZONE.colliders.push({x:p[1],z:p[2],r:cr,starfall:1});});
}
function pruneColliders(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='starfall_plateau'||!R.ZONE.colliders)return;
 R.ZONE.colliders=R.ZONE.colliders.filter(function(c){
  if(Math.abs(c.x)<3.2&&c.z>-42&&c.z<42)return false;
  if(Math.hypot(c.x,c.z-28)<6)return false;
  if(Math.hypot(c.x,c.z-40)<5)return false;
  return true;});}
function labelSprite(text){var c=document.createElement('canvas');c.width=640;c.height=128;var g=c.getContext('2d');
 g.fillStyle='rgba(24,28,64,0.74)';g.beginPath();g.roundRect(40,24,560,80,26);g.fill();
 g.strokeStyle='rgba(180,200,255,0.9)';g.lineWidth=4;g.stroke();
 g.fillStyle='#eef2ff';g.font='bold 40px "Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.fillText(text,320,66);
 var t=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));
 sp.center.set(0.5,0);sp.scale.set(10,2,1);sp.renderOrder=17;return sp;}
function portalLabels(){var R=window.__RO3__;if(!R||!R.ZONE||!R.ZONE.group)return;
 var want=null;
 if(R.ZONE.id==='juno_sky_ruins')want={x:0,z:-40,text:'星墜高原 Lv.76~90'};
 else if(R.ZONE.id==='starfall_plateau')want={x:0,z:40,text:'朱諾浮空遺跡外環'};
 if(!want)return;
 var found=false;R.ZONE.group.children.forEach(function(o){if(o.userData&&o.userData.starfallLabel===want.text)found=true;});
 if(found)return;
 var sp=labelSprite(want.text);sp.position.set(want.x,R.terrainY(want.x,want.z)+4.6,want.z);
 sp.userData={starfallLabel:want.text};R.ZONE.group.add(sp);}
function fixPortrait(){var C=window.__CODEX__;if(!C||!C.portrait||C.__b3portrait)return;
 var orig=C.portrait;
 C.portrait=function(k){if(M[k])return 'assets/mob/'+k+'/idle0.webp?v=724';return orig(k);};
 C.__b3portrait=true;}
function wrapBuild(){var R=window.__RO3__;if(!R||typeof R.buildZone!=='function'||R.__b3build)return;
 var orig=R.buildZone;
 R.buildZone=function(id,opts){injectMap();var r=orig.call(this,id,opts);try{decorate();portalLabels();pruneColliders();}catch(e){}return r;};
 R.__b3build=true;}

function radar(){var body=document.querySelector('#mvpRadar .mr-body');if(!body)return;
 var row=body.querySelector('.mr-row[data-id="mvp_starfall_dragon"]');
 if(!row){row=document.createElement('div');row.className='mr-row';row.dataset.id='mvp_starfall_dragon';
  row.innerHTML='<img class="mr-av mr-sp" src="assets/mob/mvp_starfall_dragon/idle0.webp?v=724" style="background:linear-gradient(180deg,#7a5fd0,#241a4a)" alt="">'
   +'<div class="mr-mid"><b>星墜巨龍</b><i>Lv.90</i></div><span class="mr-st alive"><em></em>存活中</span>';
  row.addEventListener('click',function(){var R=window.__RO3__;var wm=document.getElementById('wmap');
   if(wm){wm.classList.add('on');wm.querySelectorAll('.wm-node').forEach(function(n){n.classList.toggle('hunt',n.dataset.map==='starfall_plateau')});}
   else if(R&&R.warpTo)R.warpTo('starfall_plateau');});
  body.appendChild(row);}
 var R=window.__RO3__;var dead=false;
 try{if(R&&R.ZONE&&R.ZONE.id==='starfall_plateau'&&R.G&&R.G.monsters)
  dead=R.G.monsters.some(function(m){return m.type==='mvp_starfall_dragon'&&m.dead});}catch(e){}
 var box=row.querySelector('.mr-st');
 if(box){box.className='mr-st '+(dead?'dead':'alive');box.innerHTML=dead?'⏳ 重生中':'<em></em>存活中';}
 row.classList.toggle('is-dead',dead);}

var _warpCd=0;
function portalWalkIn(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='starfall_plateau'||!R.player||!R.player.pos||Date.now()<_warpCd)return;
 var to=null;
 if(Math.hypot(R.player.pos.x,R.player.pos.z-40)<2.8)to='juno_sky_ruins';
 else if(Math.hypot(R.player.pos.x,R.player.pos.z+40)<2.8)to='worldroot';
 if(to){_warpCd=Date.now()+3000;try{R.warpTo(to);}catch(e){}}}
setInterval(function(){inject(window.__MOBDB__);injectMap();wrapBuild();hidePortalRing();decorate();portalLabels();pruneColliders();fixPortrait();radar();portalWalkIn();
 try{var R=window.__RO3__;if(R&&R.G&&R.G.monsters)R.G.monsters.forEach(function(m){var d=M[m.type];if(!d||(m.def&&m.def.cn===d.cn&&m.maxHp>=d.hp))return;var ratio=m.maxHp?m.hp/m.maxHp:1;var elite=m.def&&m.def.elite;m.def=Object.assign({},m.def,{id:m.type,cn:d.cn,lv:d.lv,hp:d.hp,atk:d.atk,speed:d.spd,range:d.rng,aggro:d.aggro,size:d.size,exp:d.exp,el:d.el,race:d.race,rank:rankOf(d)});m.maxHp=elite?Math.round(d.hp*2.4):d.hp;m.hp=Math.max(1,Math.round(m.maxHp*ratio));m.atk=elite?Math.round(d.atk*1.2):d.atk;m.speed=d.spd;m.range=d.rng;m.aggroR=d.aggro;m.size=elite?d.size*1.22:d.size;if(m.sprite)m.sprite.scale.set(m.size,m.size,1);});}catch(e){}
},500);
window.__B3LINE__={mobs:M,map:MAP,props:PROPS,version:'70.36'};
})();
