/* B1 崑崙山麓 v70.17：修圖鑑圖示/斐揚南側入口/南側物件/雲霧羽化/隱形碰撞。15怪(Lv46-60,小王HPx2.2/ATKx1.15/EXPx3)+新地圖,入口斐揚。掉落稀有不變 */
(function(){'use strict';if(window.__B1LINE__)return;
var M={
kunlun_tanuki:{cn:'嵐麓狸',lv:46,hp:4415,atk:256,exp:282,spd:3.6,rng:1.7,aggro:8,size:2.8,rate:1.9,el:'wind',race:'animal'},
stream_crab:{cn:'山澗蟹',lv:47,hp:4512,atk:260,exp:292,spd:2.8,rng:1.8,aggro:8,size:2.9,rate:2.0,el:'water',race:'animal'},
azure_swordsman:{cn:'青嵐劍客',lv:48,hp:3459,atk:290,exp:257,spd:4.0,rng:1.8,aggro:9,size:3.0,rate:1.7,el:'wind',race:'human'},
moss_turtle:{cn:'苔石龜',lv:49,hp:5891,atk:214,exp:375,spd:2.0,rng:1.9,aggro:7,size:3.4,rate:2.4,el:'earth',race:'animal'},
pine_moth:{cn:'松螢蛾',lv:50,hp:3612,atk:299,exp:275,spd:3.8,rng:1.9,aggro:9,size:2.9,rate:1.8,fly:0.4,el:'fire',race:'insect'},
mist_jelly:{cn:'澗霧水母',lv:51,hp:4923,atk:276,exp:334,spd:2.6,rng:2.0,aggro:8,size:3.0,rate:2.0,fly:0.35,el:'water',race:'formless'},
pine_golem:{cn:'松木傀儡',lv:52,hp:6289,atk:224,exp:413,spd:2.2,rng:2.0,aggro:8,size:3.4,rate:2.3,el:'neutral',race:'formless'},
stream_guardian:{cn:'山澗守衛',lv:53,hp:11311,atk:326,exp:1065,spd:2.6,rng:2.2,aggro:10,size:4.2,rate:2.0,el:'water',race:'formless',mini:1},
windbell_miko:{cn:'風鈴巫女',lv:54,hp:3941,atk:317,exp:311,spd:3.4,rng:2.1,aggro:9,size:3.0,rate:1.8,el:'wind',race:'human'},
cloud_serpent:{cn:'雲霧巨蟒',lv:55,hp:5370,atk:292,exp:377,spd:3.4,rng:2.0,aggro:9,size:3.4,rate:1.9,fly:0.3,el:'water',race:'animal'},
pine_spirit:{cn:'雲海松靈',lv:56,hp:5488,atk:297,exp:388,spd:3.0,rng:2.0,aggro:9,size:3.2,rate:2.0,el:'wind',race:'plant'},
kunlun_hunter:{cn:'崑崙獵手',lv:57,hp:5609,atk:301,exp:399,spd:3.8,rng:2.4,aggro:10,size:3.1,rate:1.8,el:'neutral',race:'human'},
cliff_statue:{cn:'雲崖石像',lv:58,hp:7166,atk:245,exp:493,spd:2.0,rng:2.1,aggro:9,size:3.8,rate:2.4,el:'earth',race:'formless'},
kunlun_swordmaster:{cn:'崑崙劍聖',lv:59,hp:12889,atk:357,exp:1267,spd:3.8,rng:2.0,aggro:11,size:3.8,rate:1.7,el:'neutral',race:'human',mini:1},
storm_eagle:{cn:'嵐翼鷹',lv:60,hp:4491,atk:347,exp:369,spd:4.6,rng:1.9,aggro:10,size:3.2,rate:1.6,fly:0.5,el:'wind',race:'animal'}};
var SPAWNS=[];var pts=[[-16,14],[16,14],[-18,-8],[18,-8],[-8,20],[8,20],[-24,2],[24,2],[-12,-18],[12,-18],[0,-24],[-26,-20],[26,-20],[-26,20],[26,20]];
Object.keys(M).forEach(function(k,i){var n=M[k].mini?1:3;for(var j=0;j<n;j++){var p=pts[(i*2+j*5)%pts.length];SPAWNS.push([k,p[0]+((i+j)%3-1)*2,p[1]+((i*2+j)%3-1)*2]);}});
function inject(db){if(!db||!db.table)return;Object.keys(M).forEach(function(k){if(db.table[k])return;var d=Object.assign({},M[k]);d.id=k;d.def=0;d.fly=d.fly||0;d.onHit=false;d.jexp=20;d.rank=d.mini?'boss':'normal';d.maps=['kunlun_foothills'];d.drops={coin:d.mini?8:1,apple:0.3,card:0.0024};d.art={kind:'sheet',ref:k,desc:d.cn};db.table[k]=d;});
try{var ks=db.keys();Object.keys(M).forEach(function(k){if(ks.indexOf(k)<0)ks.push(k)});db.keys=function(){return ks.slice()};db.count=ks.length;db.all=function(){return ks.map(function(k){return db.table[k]})};}catch(e){}}
var cur=window.__MOBDB__||null;
try{Object.defineProperty(window,'__MOBDB__',{configurable:true,enumerable:true,get:function(){return cur},set:function(v){cur=v;inject(v)}});}catch(e){}
if(cur)inject(cur);
/* 地圖注入 */
var MAP={id:'kunlun_foothills',cn:'崑崙山麓',sub:'山麓松林・雲海石階',sky:0xcfe8f5,fog:[0xd8ecf2,0.007],ground:'kunlun',rep:70,terrain:{a1:1.6,k1:0.04,a2:0.7,k2:0.018,seed:11.7},props:'kunlun',bound:52,music:'forest',lv:[46,60],tier:2,spawnAt:[0,28],spawns:SPAWNS,portals:[{to:'pay_fild08',x:0,z:40,label:'斐揚樹林'}]};
function injectMap(){var R=window.__RO3__;if(!R||!R.WORLD_MAPS)return false;
 if(!R.WORLD_MAPS.kunlun_foothills)R.WORLD_MAPS.kunlun_foothills=MAP;
 var W2=window.__WORLD2__;if(W2&&W2.MAPS&&!W2.MAPS.kunlun_foothills)W2.MAPS.kunlun_foothills=MAP;
 var pay=R.WORLD_MAPS.pay_fild08;
 if(pay){pay.portals=pay.portals.filter(function(p){return p.to!=='kunlun_foothills'});
  pay.portals.push({to:'kunlun_foothills',x:-16,z:42,label:'崑崙山麓 Lv.46~60'});}
 /* 世界地圖節點 */
 var c=document.querySelector('#wmap .wm-canvas');
 if(c&&!c.querySelector('[data-map="kunlun_foothills"]')){var b=document.createElement('button');b.className='wm-node t2';b.dataset.map='kunlun_foothills';b.style.cssText='left:10%;top:82%';b.innerHTML='<b>崑崙山麓</b><em>Lv.46~60</em>';b.onclick=function(){R.warpTo('kunlun_foothills');document.getElementById('wmap').classList.remove('on')};c.appendChild(b);}
 return true;}
/* 物件佈置 v70.17：南側/中央補密(出生點z28往北可見)，中央通道|x|<4不放碰撞 */
var PROPS=[['pine-large',-20,10,8],['pine-large',22,6,8],['pine-small',-12,24,6],['pine-small',14,24,6],['cliff-pine',-30,-16,8],['cliff-pine',30,-20,8],['bamboo-cluster',-26,18,6],['bamboo-cluster',26,16,6],['bamboo-pavilion',-18,-26,7],['stone-pagoda',20,-28,8],['stone-lantern',-4,32,3.4],['stone-lantern',4,32,3.4],['stone-lantern',-6,-34,3.4],['stone-lantern',6,-34,3.4],['signpost',3,26,3],['moss-rock-large',-32,0,5],['moss-rock-small',32,-4,4],['bush-flowers',-14,6,3],['bush-flowers',15,-12,3],['waterfall-rock',-28,-30,7],['stream-rocks',24,26,4],['pond-edge-stone',-24,28,4],['stone-bridge',0,16,5],['stone-steps',0,-16,5],['sword-platform',0,-30,6],['teleport-circle',0,36,5],['cloud-mist',-18,34,4],['cloud-mist',20,34,4],['wooden-fence',-16,36,2.6],['bamboo-fence',16,36,2.6],
['pine-large',-10,18,8],['pine-large',11,20,8],['pine-small',-7,10,6],['pine-small',8,12,6],['bamboo-cluster',-15,22,6],['bamboo-cluster',16,10,6],['stone-lantern',-3.6,24,3.4],['stone-lantern',3.6,24,3.4],['stone-lantern',-3.6,8,3.4],['stone-lantern',3.6,8,3.4],['bush-flowers',-6,20,3],['bush-flowers',7,16,3],['bush-flowers',-12,12,3],['moss-rock-small',-9,26,4],['moss-rock-small',10,26,4],['stream-rocks',14,22,4],['pond-edge-stone',-14,15,4],['bamboo-pavilion',18,-14,7],['stone-pagoda',-20,-12,8],['waterfall-rock',26,-24,7],['cloud-mist',-16,4,4],['cloud-mist',17,2,4]];
var COLLIDE={'pine-large':1.3,'pine-small':1.0,'cliff-pine':1.3,'bamboo-cluster':1.1,'bamboo-pavilion':1.8,'stone-pagoda':1.4,'waterfall-rock':1.6,'moss-rock-large':1.4,'moss-rock-small':1.0,'sword-platform':1.6};
var texCache={};
function tex(name){if(texCache[name])return texCache[name];var img=new Image();var t=new THREE.Texture(img);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;img.onload=function(){t.needsUpdate=true};img.src='assets/prop/kunlun/'+name+'.webp?v=717';texCache[name]=t;return t;}
function hasKunlunProps(R){var found=false;R.ZONE.group.children.forEach(function(o){if(o.userData&&o.userData.kunlunProp)found=true;});return found;}
function decorate(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='kunlun_foothills'||!R.ZONE.group)return;
 /* v70.17修重進地圖物件消失:ZONE物件跨圖保留,舊__kunlun旗標不重置→改查場景實際子物件 */
 if(hasKunlunProps(R))return;
 /* 地面變化:松林/溪流貼片(分段貼合地形高,舊版平面被地形埋掉看不到) */
 [['kunlun_pine',-13,16,40],['kunlun_stream',15,14,40],['kunlun_pine',-16,-18,40]].forEach(function(g){var img=new Image();var t=new THREE.Texture(img);t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.repeat.set(1,1);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;img.onload=function(){t.needsUpdate=true};img.src='assets/map/'+g[0]+'.webp?v=717';
  var geo=new THREE.PlaneGeometry(g[3],g[3],24,24);geo.rotateX(-Math.PI/2);var pos=geo.attributes.position;
  for(var i=0;i<pos.count;i++){pos.setY(i,R.terrainY(g[1]+pos.getX(i),g[2]+pos.getZ(i))+0.06);}
  geo.computeVertexNormals();
  var m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:t,transparent:true,opacity:0.6,depthWrite:false}));
  m.position.set(g[1],0,g[2]);m.renderOrder=1;m.userData={kunlunProp:'groundpatch'};R.ZONE.group.add(m);});
 PROPS.forEach(function(p){var mat=new THREE.SpriteMaterial({map:tex(p[0]),transparent:true,depthWrite:false,opacity:p[0]==='cloud-mist'?0.55:1});
  var sp=new THREE.Sprite(mat);
  sp.center.set(0.5,0);sp.scale.set(p[3],p[3],1);sp.position.set(p[1],R.terrainY(p[1],p[2]),p[2]);sp.renderOrder=p[0]==='cloud-mist'?11:10;sp.userData={kunlunProp:p[0]};
  var img=sp.material.map.image;var fix=function(){if(img.naturalWidth)sp.scale.x=p[3]*img.naturalWidth/img.naturalHeight};if(img.complete&&img.naturalWidth)fix();else img.addEventListener('load',fix);
  R.ZONE.group.add(sp);
  var cr=COLLIDE[p[0]];
  if(cr&&Math.abs(p[1])>=4&&Math.hypot(p[1],p[2]-28)>7&&R.ZONE.colliders)R.ZONE.colliders.push({x:p[1],z:p[2],r:cr,kunlun:1});});
}
/* 隱形碰撞守衛:崑崙中央通道/出生點/傳送門周邊不留任何碰撞 */
function pruneColliders(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='kunlun_foothills'||!R.ZONE.colliders)return;
 R.ZONE.colliders=R.ZONE.colliders.filter(function(c){
  if(Math.abs(c.x)<3.2&&c.z>-38&&c.z<42)return false;
  if(Math.hypot(c.x,c.z-28)<6)return false;
  if(Math.hypot(c.x,c.z-40)<5)return false;
  return true;});}
/* 入口標示:斐揚南側崑崙傳送門+崑崙回斐揚門上方文字牌 */
function labelSprite(text){var c=document.createElement('canvas');c.width=512;c.height=128;var g=c.getContext('2d');
 g.fillStyle='rgba(20,40,50,0.72)';var r=26;g.beginPath();g.roundRect(56,24,400,80,r);g.fill();
 g.strokeStyle='rgba(170,230,255,0.9)';g.lineWidth=4;g.stroke();
 g.fillStyle='#eaf7ff';g.font='bold 44px "Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.fillText(text,256,66);
 var t=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));
 sp.center.set(0.5,0);sp.scale.set(9,2.25,1);sp.renderOrder=17;return sp;}
function portalLabels(){var R=window.__RO3__;if(!R||!R.ZONE||!R.ZONE.group)return;
 var want=null;
 if(R.ZONE.id==='pay_fild08')want={x:-16,z:42,text:'崑崙山麓 Lv.46~60'};
 else if(R.ZONE.id==='kunlun_foothills')want={x:0,z:40,text:'斐揚樹林'};
 if(!want)return;
 var found=false;R.ZONE.group.children.forEach(function(o){if(o.userData&&o.userData.kunlunLabel===want.text)found=true;});
 if(found)return;
 var sp=labelSprite(want.text);sp.position.set(want.x,R.terrainY(want.x,want.z)+4.6,want.z);
 sp.userData={kunlunLabel:want.text};R.ZONE.group.add(sp);}
/* 圖鑑圖示修復:portrait抓未載入貼圖得透明dataURL(空白卻缺圖0)→B1直接用idle0幀 */
function fixPortrait(){var C=window.__CODEX__;if(!C||!C.portrait||C.__b1portrait)return;
 var orig=C.portrait;
 C.portrait=function(k){if(M[k])return 'assets/mob/'+k+'/idle0.webp?v=717';return orig(k);};
 C.__b1portrait=true;}
/* buildZone前先注入地圖/入口,確保斐揚建圖時傳送門sprite+觸發都在 */
function wrapBuild(){var R=window.__RO3__;if(!R||typeof R.buildZone!=='function'||R.__b1build)return;
 var orig=R.buildZone;
 R.buildZone=function(id,opts){injectMap();var r=orig.call(this,id,opts);try{decorate();portalLabels();pruneColliders();}catch(e){}return r;};
 R.__b1build=true;}
setInterval(function(){inject(window.__MOBDB__);injectMap();wrapBuild();decorate();portalLabels();pruneColliders();fixPortrait();
 /* 實體數值守候(防預設波利值) */
 try{var R=window.__RO3__;if(R&&R.G&&R.G.monsters)R.G.monsters.forEach(function(m){var d=M[m.type];if(!d||(m.def&&m.def.cn===d.cn&&m.maxHp>=d.hp))return;var ratio=m.maxHp?m.hp/m.maxHp:1;var elite=m.def&&m.def.elite;m.def=Object.assign({},m.def,{id:m.type,cn:d.cn,lv:d.lv,hp:d.hp,atk:d.atk,speed:d.spd,range:d.rng,aggro:d.aggro,size:d.size,exp:d.exp,el:d.el,race:d.race,rank:d.mini?'boss':'normal'});m.maxHp=elite?Math.round(d.hp*2.4):d.hp;m.hp=Math.max(1,Math.round(m.maxHp*ratio));m.atk=elite?Math.round(d.atk*1.2):d.atk;m.speed=d.spd;m.range=d.rng;m.aggroR=d.aggro;m.size=elite?d.size*1.22:d.size;if(m.sprite)m.sprite.scale.set(m.size,m.size,1);});}catch(e){}
},500);
window.__B1LINE__={mobs:M,map:MAP,props:PROPS,version:'70.17'};
})();
