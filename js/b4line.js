/* B4 世界樹根源 v70.22：10怪(Lv91-100,小王HPx2.2/ATKx1.15/EXPx3,MVP混沌裂隙之主Lv100)+新地圖,入口星墜北側。圖鑑/標示/密度/雲霧/碰撞照v70.17-21經驗。掉落稀有不變 */
(function(){'use strict';if(window.__B4LINE__)return;
var M={
root_sprite:{cn:'根源小精靈',lv:91,hp:9169,atk:515,exp:922,spd:4.0,rng:1.9,aggro:9,size:2.9,rate:1.6,fly:0.35,el:'holy',race:'formless'},
root_beetle:{cn:'樹根甲蟲',lv:92,hp:15017,atk:396,exp:1325,spd:2.6,rng:1.9,aggro:9,size:3.4,rate:2.2,el:'earth',race:'insect'},
emerald_tree_spirit:{cn:'翡翠樹靈',lv:93,hp:12278,atk:515,exp:1124,spd:2.8,rng:2.0,aggro:9,size:3.6,rate:2.0,el:'earth',race:'plant'},
abyss_vine:{cn:'深淵藤妖',lv:94,hp:9788,atk:538,exp:972,spd:3.4,rng:2.2,aggro:10,size:3.2,rate:1.7,el:'dark',race:'plant'},
worldtree_guardian:{cn:'世界樹守衛',lv:95,hp:28213,atk:610,exp:3489,spd:2.4,rng:2.3,aggro:11,size:4.8,rate:2.0,el:'earth',race:'plant',mini:1},
chaos_slime:{cn:'混沌史萊姆',lv:96,hp:16383,atk:420,exp:1420,spd:2.4,rng:1.9,aggro:9,size:3.6,rate:2.3,el:'dark',race:'formless'},
root_knight:{cn:'根源騎士',lv:97,hp:13395,atk:547,exp:1203,spd:3.4,rng:2.1,aggro:10,size:3.3,rate:1.8,el:'holy',race:'human'},
emerald_colossus:{cn:'翡翠巨像',lv:98,hp:17112,atk:433,exp:1468,spd:2.0,rng:2.2,aggro:10,size:4.6,rate:2.4,el:'earth',race:'formless'},
chaos_dragon_rider:{cn:'混沌龍騎',lv:99,hp:30779,atk:648,exp:3730,spd:3.6,rng:2.3,aggro:11,size:4.4,rate:1.7,fly:0.25,el:'dark',race:'dragon',mini:1},
mvp_chaos_rift_lord:{cn:'混沌裂隙之主',lv:100,hp:50044,atk:714,exp:6500,spd:2.8,rng:3.6,aggro:12,size:6.2,rate:2.0,fly:0.3,el:'dark',race:'demon',mvp:1}};
var SPAWNS=[];var pts=[[-16,14],[16,14],[-18,-8],[18,-8],[-8,20],[8,20],[-24,2],[24,2],[-12,-18],[12,-18],[0,-24],[-26,-20],[26,-20],[-26,20],[26,20]];
Object.keys(M).forEach(function(k,i){var n=(M[k].mini||M[k].mvp)?1:5;for(var j=0;j<n;j++){var p=pts[(i*2+j*5)%pts.length];SPAWNS.push([k,p[0]+((i+j)%3-1)*2,p[1]+((i*2+j)%3-1)*2]);}});
function rankOf(d){return d.mvp?'mvp':(d.mini?'boss':'normal');}
function inject(db){if(!db||!db.table)return;Object.keys(M).forEach(function(k){if(db.table[k])return;var d=Object.assign({},M[k]);d.id=k;d.def=0;d.fly=d.fly||0;d.onHit=false;d.jexp=d.mvp?60:20;d.rank=rankOf(d);if(d.mvp)d.full='[MVP] '+d.cn;d.maps=['worldroot'];d.map='worldroot';d.drops={coin:d.mvp?50:(d.mini?8:1),apple:0.3,card:d.mvp?0.02:0.0024};d.art={kind:'sheet',ref:k,desc:d.cn};db.table[k]=d;});
try{var ks=db.keys();Object.keys(M).forEach(function(k){if(ks.indexOf(k)<0)ks.push(k)});db.keys=function(){return ks.slice()};db.count=ks.length;db.all=function(){return ks.map(function(k){return db.table[k]})};}catch(e){}}
var cur=window.__MOBDB__||null;
try{var prevDesc=Object.getOwnPropertyDescriptor(window,'__MOBDB__');
 if(!prevDesc||prevDesc.configurable){Object.defineProperty(window,'__MOBDB__',{configurable:true,enumerable:true,get:function(){return cur},set:function(v){cur=v;if(prevDesc&&prevDesc.set)prevDesc.set.call(window,v);inject(v)}});}}catch(e){}
if(cur)inject(cur);
var MAP={id:'worldroot',cn:'世界樹根源',sub:'翡翠根源・混沌裂隙',sky:0x14281e,fog:[0x2a4a38,0.005],ground:'worldroot',rep:95,terrain:{a1:1.0,k1:0.03,a2:0.45,k2:0.014,seed:53.1},props:'worldroot',bound:52,music:'forest',lv:[91,100],tier:3,spawnAt:[0,28],spawns:SPAWNS,portals:[{to:'starfall_plateau',x:0,z:40,label:'星墜高原 Lv.76~90'}]};
function injectMap(){var R=window.__RO3__;if(!R||!R.WORLD_MAPS)return false;
 if(!R.WORLD_MAPS.worldroot)R.WORLD_MAPS.worldroot=MAP;
 var W2=window.__WORLD2__;if(W2&&W2.MAPS&&!W2.MAPS.worldroot)W2.MAPS.worldroot=MAP;
 var juno=R.WORLD_MAPS.starfall_plateau;
 if(juno&&juno.portals&&!juno.portals.some(function(p){return p.to==='worldroot'}))
  juno.portals.push({to:'worldroot',x:0,z:-40,label:'世界樹根源 Lv.91~100'});
 var c=document.querySelector('#wmap .wm-canvas');
 if(c&&!c.querySelector('[data-map="worldroot"]')){var b=document.createElement('button');b.className='wm-node t3';b.dataset.map='worldroot';b.style.cssText='left:57%;top:87%';b.innerHTML='<b>世界樹根源</b><em>Lv.91~100</em>';b.onclick=function(){R.warpTo('worldroot');document.getElementById('wmap').classList.remove('on')};c.appendChild(b);}else{var ex=c.querySelector('[data-map="worldroot"]');if(ex){ex.style.left='57%';ex.style.top='87%';var em=ex.querySelector('em');if(em)em.textContent='Lv.91~100';}}
 return true;}
var PROPS=[['root-lamp-post',-5,32,4.5],['root-lamp-post',5,32,4.5],['stone-lamp',-3.6,24,3.4],['stone-lamp',3.6,24,3.4],['stone-lamp',-3.6,8,3.4],['stone-lamp',3.6,8,3.4],['stone-lamp',-3.6,-8,3.4],['stone-lamp',3.6,-8,3.4],['stone-lamp',-3.6,-24,3.4],['stone-lamp',3.6,-24,3.4],['signpost',3,26,3.4],['banner-flag',-7,30,5],['banner-flag',7,30,5],['banner-flag',-7,-26,5],['banner-flag',7,-26,5],['fence-segment',-14,34,2.6],['fence-segment',14,34,2.6],['fence-segment',-16,-36,2.6],['fence-segment',16,-36,2.6],['emerald-grass',-10,20,3.4],['emerald-grass',11,18,3.4],['emerald-grass',-18,4,3.4],['emerald-grass',19,-14,3.4],['emerald-grass',-12,-30,3.4],['glowing-spore-flowers',-8,14,3.4],['glowing-spore-flowers',9,12,3.4],['glowing-spore-flowers',-20,-6,3.4],['glowing-spore-flowers',21,-28,3.4],['glowing-spore-flowers',-9,-34,3.4],['glowing-spore-flowers',10,-34,3.4],['emerald-crystal-cluster',-16,22,5],['emerald-crystal-cluster',17,20,5],['emerald-crystal-cluster',-24,-18,6],['emerald-crystal-cluster',24,-20,6],['mossy-rock',-13,8,4.5],['mossy-rock',14,6,4.5],['mossy-rock',-11,-16,4.5],['mossy-rock',13,-18,4.5],['dead-root',-22,12,6],['dead-root',22,10,6],['dead-root',-26,-26,6],['rift-stone',-19,26,5],['rift-stone',20,26,5],['rift-stone',25,18,5.5],['chaos-rift-decor',-27,0,5.5],['chaos-rift-decor',27,-2,5.5],['chaos-rift-decor',-25,-8,5.5],['giant-root-segment',-15,-12,5],['giant-root-segment',16,-10,5],['giant-root-segment',-21,18,6],['vine-arch',22,-16,6.5],['vine-arch',-28,-30,6.5],['world-tree-sapling',18,28,6],['world-tree-sapling',-19,-24,6],['root-spring',-14,30,5],['root-spring',15,-30,5],['giant-root-gate',0,-36,7],['altar',0,-20,6],['guardian-platform',0,14,5.5],['stone-steps',0,-12,5],['teleport-circle',0,40,5]];
var COLLIDE={'emerald-crystal-cluster':1.2,'dead-root':1.3,'rift-stone':1.2,'chaos-rift-decor':1.1,'giant-root-segment':1.3,'vine-arch':1.2,'world-tree-sapling':1.1,'root-spring':1.3,'altar':1.5,'mossy-rock':1.2};
var texCache={};
function tex(name){if(texCache[name])return texCache[name];var img=new Image();var t=new THREE.Texture(img);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;img.onload=function(){t.needsUpdate=true};img.src='assets/prop/worldroot/'+name+'.webp?v=724';texCache[name]=t;return t;}
function hasProps(R){var f=false;R.ZONE.group.children.forEach(function(o){if(o.userData&&o.userData.worldrootProp)f=true;});return f;}
var _alphaTex=null;function radialAlpha(){if(_alphaTex)return _alphaTex;var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d');var gr=g.createRadialGradient(128,128,20,128,128,128);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.55,'rgba(255,255,255,0.75)');gr.addColorStop(0.82,'rgba(255,255,255,0.28)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,256,256);_alphaTex=new THREE.CanvasTexture(c);return _alphaTex;}
function hidePortalRing(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='worldroot'||!R.ZONE.portals)return;
 // v70.35 南傳送門矩形光斑：app 傳送門地面是 5.4x5.4 方形 PlaneGeometry
 // 疊加魔法陣貼圖，邊角在深色地面上呈矩形光斑；世界樹已有生圖傳送陣，
 // 隱藏方形光圈，只留傳送門本體 sprite。
 R.ZONE.portals.forEach(function(pt){if(pt.ring)pt.ring.visible=false;});}
function decorate(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='worldroot'||!R.ZONE.group)return;
 hidePortalRing();
 if(hasProps(R))return;
 PROPS.forEach(function(p){
  if(p[0]==='teleport-circle'){
   // v70.35 傳送陣改平貼地面（原 billboard sprite 直立呈發光矩形板），
   // 圓形 alphaMap 羽化邊緣，不再有直邊光斑。
   var gm=new THREE.Mesh(new THREE.PlaneGeometry(p[3]*1.4,p[3]),
    new THREE.MeshBasicMaterial({map:tex(p[0]),alphaMap:radialAlpha(),transparent:true,depthWrite:false}));
   gm.rotation.x=-Math.PI/2;
   gm.position.set(p[1],R.terrainY(p[1],p[2])+0.06,p[2]);
   gm.renderOrder=4;gm.userData={worldrootProp:p[0]};
   R.ZONE.group.add(gm);return;
  }
  var mat=new THREE.SpriteMaterial({map:tex(p[0]),transparent:true,depthWrite:false,opacity:p[0]==='light-mist'?0.3:1});
  var sp=new THREE.Sprite(mat);sp.center.set(0.5,0);var mist=p[0]==='light-mist';sp.scale.set(mist?p[3]*1.7:p[3],mist?p[3]*0.36:p[3],1);sp.position.set(p[1],R.terrainY(p[1],p[2])+(mist?0.9:0),p[2]);sp.renderOrder=p[0]==='light-mist'?11:10;sp.userData={worldrootProp:p[0]};
  var img=sp.material.map.image;var fix=function(){if(img.naturalWidth&&!mist)sp.scale.x=p[3]*img.naturalWidth/img.naturalHeight};if(img.complete&&img.naturalWidth)fix();else img.addEventListener('load',fix);
  R.ZONE.group.add(sp);
  var cr=COLLIDE[p[0]];
  if(cr&&Math.abs(p[1])>=4&&Math.hypot(p[1],p[2]-28)>7&&R.ZONE.colliders)R.ZONE.colliders.push({x:p[1],z:p[2],r:cr,worldroot:1});});
}
function pruneColliders(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='worldroot'||!R.ZONE.colliders)return;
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
 if(R.ZONE.id==='starfall_plateau')want={x:0,z:-40,text:'世界樹根源 Lv.91~100'};
 else if(R.ZONE.id==='worldroot')want={x:0,z:40,text:'星墜高原 Lv.76~90'};
 if(!want)return;
 var found=false;R.ZONE.group.children.forEach(function(o){if(o.userData&&o.userData.worldrootLabel===want.text)found=true;});
 if(found)return;
 var sp=labelSprite(want.text);sp.position.set(want.x,R.terrainY(want.x,want.z)+4.6,want.z);
 sp.userData={worldrootLabel:want.text};R.ZONE.group.add(sp);}
function fixPortrait(){var C=window.__CODEX__;if(!C||!C.portrait||C.__b4portrait)return;
 var orig=C.portrait;
 C.portrait=function(k){if(M[k])return 'assets/mob/'+k+'/idle0.webp?v=724';return orig(k);};
 C.__b4portrait=true;}
function wrapBuild(){var R=window.__RO3__;if(!R||typeof R.buildZone!=='function'||R.__b4build)return;
 var orig=R.buildZone;
 R.buildZone=function(id,opts){injectMap();var r=orig.call(this,id,opts);try{decorate();portalLabels();pruneColliders();}catch(e){}return r;};
 R.__b4build=true;}

function radar(){var body=document.querySelector('#mvpRadar .mr-body');if(!body)return;
 var row=body.querySelector('.mr-row[data-id="mvp_chaos_rift_lord"]');
 if(!row){row=document.createElement('div');row.className='mr-row';row.dataset.id='mvp_chaos_rift_lord';
  row.innerHTML='<img class="mr-av mr-sp" src="assets/mob/mvp_chaos_rift_lord/idle0.webp?v=724" style="background:linear-gradient(180deg,#5a2a8a,#14082a)" alt="">'
   +'<div class="mr-mid"><b>混沌裂隙之主</b><i>Lv.100</i></div><span class="mr-st alive"><em></em>存活中</span>';
  row.addEventListener('click',function(){var R=window.__RO3__;var wm=document.getElementById('wmap');
   if(wm){wm.classList.add('on');wm.querySelectorAll('.wm-node').forEach(function(n){n.classList.toggle('hunt',n.dataset.map==='worldroot')});}
   else if(R&&R.warpTo)R.warpTo('worldroot');});
  body.appendChild(row);}
 var R=window.__RO3__;var dead=false;
 try{if(R&&R.ZONE&&R.ZONE.id==='worldroot'&&R.G&&R.G.monsters)
  dead=R.G.monsters.some(function(m){return m.type==='mvp_chaos_rift_lord'&&m.dead});}catch(e){}
 var box=row.querySelector('.mr-st');
 if(box){box.className='mr-st '+(dead?'dead':'alive');box.innerHTML=dead?'⏳ 重生中':'<em></em>存活中';}
 row.classList.toggle('is-dead',dead);}

var _warpCd=0;
function portalWalkIn(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='worldroot'||!R.player||!R.player.pos)return;
 // v70.36 南傳送門走入：傳送陣視覺原在 z=36、觸發點 z=40 半徑2，站陣心不傳。
 // 視覺已對齊 z=40，另加走入守衛半徑2.8（出生 z=28 不誤觸，冷卻防連跳）。
 if(Date.now()<_warpCd)return;
 if(Math.hypot(R.player.pos.x-0,R.player.pos.z-40)<2.8){_warpCd=Date.now()+3000;try{R.warpTo('starfall_plateau');}catch(e){}}}
setInterval(function(){inject(window.__MOBDB__);injectMap();wrapBuild();hidePortalRing();decorate();portalLabels();pruneColliders();fixPortrait();radar();portalWalkIn();
 try{var R=window.__RO3__;if(R&&R.G&&R.G.monsters)R.G.monsters.forEach(function(m){var d=M[m.type];if(!d||(m.def&&m.def.cn===d.cn&&m.maxHp>=d.hp))return;var ratio=m.maxHp?m.hp/m.maxHp:1;var elite=m.def&&m.def.elite;m.def=Object.assign({},m.def,{id:m.type,cn:d.cn,lv:d.lv,hp:d.hp,atk:d.atk,speed:d.spd,range:d.rng,aggro:d.aggro,size:d.size,exp:d.exp,el:d.el,race:d.race,rank:rankOf(d)});m.maxHp=elite?Math.round(d.hp*2.4):d.hp;m.hp=Math.max(1,Math.round(m.maxHp*ratio));m.atk=elite?Math.round(d.atk*1.2):d.atk;m.speed=d.spd;m.range=d.rng;m.aggroR=d.aggro;m.size=elite?d.size*1.22:d.size;if(m.sprite)m.sprite.scale.set(m.size,m.size,1);});}catch(e){}
},500);
window.__B4LINE__={mobs:M,map:MAP,props:PROPS,version:'70.36'};
})();
