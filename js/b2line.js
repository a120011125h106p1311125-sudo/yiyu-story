/* B2 朱諾浮空遺跡外環 v70.19：15怪(Lv61-75,小王HPx2.2/ATKx1.15/EXPx3)+新地圖,入口崑崙北側。圖鑑圖示/入口標示/物件密度/雲霧羽化/碰撞通道照v70.17經驗。掉落稀有不變 */
(function(){'use strict';if(window.__B2LINE__)return;
var M={
juno_float_sprite:{cn:'浮石精靈',lv:61,hp:4773,atk:345,exp:408,spd:3.4,rng:1.8,aggro:8,size:2.8,rate:1.9,fly:0.4,el:'wind',race:'formless'},
ruins_mech_beast:{cn:'遺跡機關獸',lv:62,hp:7817,atk:266,exp:592,spd:2.6,rng:2.0,aggro:8,size:3.6,rate:2.3,el:'neutral',race:'formless'},
sky_jelly:{cn:'雲海水母',lv:63,hp:6391,atk:329,exp:506,spd:2.6,rng:2.0,aggro:8,size:3.0,rate:2.0,fly:0.4,el:'wind',race:'formless'},
whitestone_priest:{cn:'白石祭司',lv:64,hp:5095,atk:361,exp:441,spd:3.2,rng:2.2,aggro:9,size:3.0,rate:1.8,el:'holy',race:'human'},
ruins_gatekeeper:{cn:'遺跡守門者',lv:65,hp:14687,atk:390,exp:1597,spd:2.4,rng:2.2,aggro:10,size:4.4,rate:2.0,el:'earth',race:'formless',mini:1},
rift_imp:{cn:'裂隙小鬼',lv:66,hp:5322,atk:372,exp:464,spd:4.2,rng:1.8,aggro:9,size:2.8,rate:1.6,fly:0.3,el:'dark',race:'demon'},
stardust_slime:{cn:'星塵史萊姆',lv:67,hp:6973,atk:350,exp:559,spd:2.8,rng:1.8,aggro:8,size:3.0,rate:2.0,el:'holy',race:'formless'},
windfeather_guard:{cn:'風羽守衛',lv:68,hp:7126,atk:355,exp:573,spd:3.6,rng:2.1,aggro:9,size:3.0,rate:1.8,fly:0.3,el:'wind',race:'human'},
ruins_starlamp:{cn:'遺跡星燈',lv:69,hp:5681,atk:389,exp:498,spd:2.4,rng:2.2,aggro:9,size:3.0,rate:1.9,fly:0.35,el:'holy',race:'formless'},
ancient_statue:{cn:'古代石像',lv:70,hp:9304,atk:300,exp:720,spd:2.0,rng:2.1,aggro:9,size:3.8,rate:2.4,el:'earth',race:'formless'},
sky_hunter:{cn:'雲端獵手',lv:71,hp:7607,atk:371,exp:614,spd:3.8,rng:2.4,aggro:10,size:3.1,rate:1.8,el:'wind',race:'human'},
riftwing_beast:{cn:'裂空翼獸',lv:72,hp:6064,atk:407,exp:534,spd:4.6,rng:1.9,aggro:10,size:3.2,rate:1.6,fly:0.5,el:'wind',race:'animal'},
ruins_colossus:{cn:'遺跡巨像',lv:73,hp:9932,atk:314,exp:771,spd:2.0,rng:2.2,aggro:9,size:4.0,rate:2.4,el:'earth',race:'formless'},
sky_knight_captain:{cn:'雲端騎士長',lv:74,hp:17864,atk:446,exp:1970,spd:3.6,rng:2.1,aggro:11,size:3.8,rate:1.7,fly:0.25,el:'wind',race:'human',mini:1},
starcore_guardian:{cn:'星核守衛',lv:75,hp:10373,atk:323,exp:805,spd:2.6,rng:2.1,aggro:10,size:3.6,rate:2.1,el:'holy',race:'formless'}};
var SPAWNS=[];var pts=[[-16,14],[16,14],[-18,-8],[18,-8],[-8,20],[8,20],[-24,2],[24,2],[-12,-18],[12,-18],[0,-24],[-26,-20],[26,-20],[-26,20],[26,20]];
Object.keys(M).forEach(function(k,i){var n=M[k].mini?1:3;for(var j=0;j<n;j++){var p=pts[(i*2+j*5)%pts.length];SPAWNS.push([k,p[0]+((i+j)%3-1)*2,p[1]+((i*2+j)%3-1)*2]);}});
function inject(db){if(!db||!db.table)return;Object.keys(M).forEach(function(k){if(db.table[k])return;var d=Object.assign({},M[k]);d.id=k;d.def=0;d.fly=d.fly||0;d.onHit=false;d.jexp=20;d.rank=d.mini?'boss':'normal';d.maps=['juno_sky_ruins'];d.drops={coin:d.mini?8:1,apple:0.3,card:0.0024};d.art={kind:'sheet',ref:k,desc:d.cn};db.table[k]=d;});
try{var ks=db.keys();Object.keys(M).forEach(function(k){if(ks.indexOf(k)<0)ks.push(k)});db.keys=function(){return ks.slice()};db.count=ks.length;db.all=function(){return ks.map(function(k){return db.table[k]})};}catch(e){}}
var cur=window.__MOBDB__||null;
try{var prevDesc=Object.getOwnPropertyDescriptor(window,'__MOBDB__');
 if(!prevDesc||prevDesc.configurable){Object.defineProperty(window,'__MOBDB__',{configurable:true,enumerable:true,get:function(){return cur},set:function(v){cur=v;if(prevDesc&&prevDesc.set)prevDesc.set.call(window,v);inject(v)}});}}catch(e){}
if(cur)inject(cur);
var MAP={id:'juno_sky_ruins',cn:'朱諾浮空遺跡外環',sub:'白石遺跡・浮島雲海',sky:0xbfe3f7,fog:[0xd6eef8,0.006],ground:'juno',rep:70,terrain:{a1:1.2,k1:0.035,a2:0.5,k2:0.016,seed:23.4},props:'juno',bound:52,music:'forest',lv:[61,75],tier:2,spawnAt:[0,28],spawns:SPAWNS,portals:[{to:'kunlun_foothills',x:0,z:40,label:'崑崙山麓'}]};
function injectMap(){var R=window.__RO3__;if(!R||!R.WORLD_MAPS)return false;
 if(!R.WORLD_MAPS.juno_sky_ruins)R.WORLD_MAPS.juno_sky_ruins=MAP;
 var W2=window.__WORLD2__;if(W2&&W2.MAPS&&!W2.MAPS.juno_sky_ruins)W2.MAPS.juno_sky_ruins=MAP;
 var kun=R.WORLD_MAPS.kunlun_foothills;
 if(kun&&kun.portals&&!kun.portals.some(function(p){return p.to==='juno_sky_ruins'}))
  kun.portals.push({to:'juno_sky_ruins',x:0,z:-40,label:'朱諾浮空遺跡外環 Lv.61~75'});
 var c=document.querySelector('#wmap .wm-canvas');
 if(c&&!c.querySelector('[data-map="juno_sky_ruins"]')){var b=document.createElement('button');b.className='wm-node t2';b.dataset.map='juno_sky_ruins';b.style.cssText='left:24%;top:82%';b.innerHTML='<b>朱諾浮空遺跡外環</b><em>Lv.61~75</em>';b.onclick=function(){R.warpTo('juno_sky_ruins');document.getElementById('wmap').classList.remove('on')};c.appendChild(b);}
 return true;}
var PROPS=[['white-arch',-18,22,7],['white-arch',18,22,7],['stone-pillar',-12,26,7],['stone-pillar',12,26,7],['broken-pillar',-22,10,6],['broken-pillar',22,8,6],['stone-lamp',-4,32,3.4],['stone-lamp',4,32,3.4],['stone-lamp',-3.6,24,3.4],['stone-lamp',3.6,24,3.4],['stone-lamp',-3.6,8,3.4],['stone-lamp',3.6,8,3.4],['signpost',3,26,3],['glowing-flowers',-8,20,3],['glowing-flowers',9,18,3],['glowing-flowers',-14,12,3],['glowing-flowers',15,-10,3],['cloud-tree',-16,16,7],['cloud-tree',17,14,7],['floating-rock-small',-26,24,5],['floating-rock-small',26,24,5],['floating-rock-large',-28,-2,6],['floating-rock-large',28,-4,6],['island-edge-rock',-30,18,6],['island-edge-rock',30,16,6],['white-fence',-14,34,2.6],['white-fence',14,34,2.6],['banner-flag',-7,30,5],['banner-flag',7,30,5],['decorative-statue',-20,-14,7],['decorative-statue',20,-16,7],['ruins-gate',0,-32,8],['mechanism-door',-18,-28,7],['gear-mechanism',18,-28,7],['altar',0,-20,6],['knight-platform',0,14,5],['stone-steps',0,-12,5],['teleport-circle',0,36,5],['rune-stone',-11,-22,5],['rune-stone',11,-22,5],['starcore-crystal',-24,-24,6],['starcore-crystal',24,-24,6],['cloud-waterfall',-28,-18,7],['cloud-waterfall',28,-20,7],['cloud-mist',-18,34,4],['cloud-mist',20,34,4],['cloud-mist',-16,2,4],['cloud-mist',17,0,4],['stone-pillar',-10,-6,7],['broken-pillar',11,-4,6],['white-arch',-14,-30,7],['white-arch',14,-30,7],['stone-lamp',-3.6,-16,3.4],['stone-lamp',3.6,-16,3.4],['stone-lamp',-3.6,-24,3.4],['stone-lamp',3.6,-24,3.4],['stone-lamp',-3.6,-32,3.4],['stone-lamp',3.6,-32,3.4],['cloud-tree',-24,-10,7],['cloud-tree',24,-12,7],['glowing-flowers',-20,-4,3],['glowing-flowers',21,-26,3],['glowing-flowers',-9,-34,3],['glowing-flowers',9,-34,3],['banner-flag',-7,-26,5],['banner-flag',7,-26,5],['white-fence',-16,-36,2.6],['white-fence',16,-36,2.6]];
var COLLIDE={'white-arch':1.4,'stone-pillar':1.0,'broken-pillar':1.0,'cloud-tree':1.2,'floating-rock-large':1.3,'island-edge-rock':1.4,'decorative-statue':1.1,'ruins-gate':1.8,'mechanism-door':1.4,'gear-mechanism':1.3,'altar':1.5,'rune-stone':1.0,'starcore-crystal':1.2,'cloud-waterfall':1.3};
var texCache={};
function tex(name){if(texCache[name])return texCache[name];var img=new Image();var t=new THREE.Texture(img);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;img.onload=function(){t.needsUpdate=true};img.src='assets/prop/juno/'+name+'.webp?v=719';texCache[name]=t;return t;}
function hasProps(R){var f=false;R.ZONE.group.children.forEach(function(o){if(o.userData&&o.userData.junoProp)f=true;});return f;}
function decorate(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='juno_sky_ruins'||!R.ZONE.group)return;
 if(hasProps(R))return;
 [['juno_grass',-13,16,40],['juno_mechanism',15,14,40],['juno_grass',-16,-18,40]].forEach(function(g){var img=new Image();var t=new THREE.Texture(img);t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.repeat.set(1,1);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;img.onload=function(){t.needsUpdate=true};img.src='assets/map/'+g[0]+'.webp?v=719';
  var geo=new THREE.PlaneGeometry(g[3],g[3],24,24);geo.rotateX(-Math.PI/2);var pos=geo.attributes.position;
  for(var i=0;i<pos.count;i++){pos.setY(i,R.terrainY(g[1]+pos.getX(i),g[2]+pos.getZ(i))+0.06);}
  geo.computeVertexNormals();
  var m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:t,transparent:true,opacity:0.6,depthWrite:false}));
  m.position.set(g[1],0,g[2]);m.renderOrder=1;m.userData={junoProp:'groundpatch'};R.ZONE.group.add(m);});
 PROPS.forEach(function(p){var mat=new THREE.SpriteMaterial({map:tex(p[0]),transparent:true,depthWrite:false,opacity:p[0]==='cloud-mist'?0.55:1});
  var sp=new THREE.Sprite(mat);sp.center.set(0.5,0);sp.scale.set(p[3],p[3],1);sp.position.set(p[1],R.terrainY(p[1],p[2]),p[2]);sp.renderOrder=p[0]==='cloud-mist'?11:10;sp.userData={junoProp:p[0]};
  var img=sp.material.map.image;var fix=function(){if(img.naturalWidth)sp.scale.x=p[3]*img.naturalWidth/img.naturalHeight};if(img.complete&&img.naturalWidth)fix();else img.addEventListener('load',fix);
  R.ZONE.group.add(sp);
  var cr=COLLIDE[p[0]];
  if(cr&&Math.abs(p[1])>=4&&Math.hypot(p[1],p[2]-28)>7&&R.ZONE.colliders)R.ZONE.colliders.push({x:p[1],z:p[2],r:cr,juno:1});});
}
function pruneColliders(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='juno_sky_ruins'||!R.ZONE.colliders)return;
 R.ZONE.colliders=R.ZONE.colliders.filter(function(c){
  if(Math.abs(c.x)<3.2&&c.z>-42&&c.z<42)return false;
  if(Math.hypot(c.x,c.z-28)<6)return false;
  if(Math.hypot(c.x,c.z-40)<5)return false;
  return true;});}
function labelSprite(text){var c=document.createElement('canvas');c.width=640;c.height=128;var g=c.getContext('2d');
 g.fillStyle='rgba(20,40,60,0.72)';g.beginPath();g.roundRect(40,24,560,80,26);g.fill();
 g.strokeStyle='rgba(170,230,255,0.9)';g.lineWidth=4;g.stroke();
 g.fillStyle='#eaf7ff';g.font='bold 40px "Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.fillText(text,320,66);
 var t=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));
 sp.center.set(0.5,0);sp.scale.set(10,2,1);sp.renderOrder=17;return sp;}
function portalLabels(){var R=window.__RO3__;if(!R||!R.ZONE||!R.ZONE.group)return;
 var want=null;
 if(R.ZONE.id==='kunlun_foothills')want={x:0,z:-40,text:'朱諾浮空遺跡外環 Lv.61~75'};
 else if(R.ZONE.id==='juno_sky_ruins')want={x:0,z:40,text:'崑崙山麓'};
 if(!want)return;
 var found=false;R.ZONE.group.children.forEach(function(o){if(o.userData&&o.userData.junoLabel===want.text)found=true;});
 if(found)return;
 var sp=labelSprite(want.text);sp.position.set(want.x,R.terrainY(want.x,want.z)+4.6,want.z);
 sp.userData={junoLabel:want.text};R.ZONE.group.add(sp);}
function fixPortrait(){var C=window.__CODEX__;if(!C||!C.portrait||C.__b2portrait)return;
 var orig=C.portrait;
 C.portrait=function(k){if(M[k])return 'assets/mob/'+k+'/idle0.webp?v=719';return orig(k);};
 C.__b2portrait=true;}
function wrapBuild(){var R=window.__RO3__;if(!R||typeof R.buildZone!=='function'||R.__b2build)return;
 var orig=R.buildZone;
 R.buildZone=function(id,opts){injectMap();var r=orig.call(this,id,opts);try{decorate();portalLabels();pruneColliders();}catch(e){}return r;};
 R.__b2build=true;}
setInterval(function(){inject(window.__MOBDB__);injectMap();wrapBuild();decorate();portalLabels();pruneColliders();fixPortrait();
 try{var R=window.__RO3__;if(R&&R.G&&R.G.monsters)R.G.monsters.forEach(function(m){var d=M[m.type];if(!d||(m.def&&m.def.cn===d.cn&&m.maxHp>=d.hp))return;var ratio=m.maxHp?m.hp/m.maxHp:1;var elite=m.def&&m.def.elite;m.def=Object.assign({},m.def,{id:m.type,cn:d.cn,lv:d.lv,hp:d.hp,atk:d.atk,speed:d.spd,range:d.rng,aggro:d.aggro,size:d.size,exp:d.exp,el:d.el,race:d.race,rank:d.mini?'boss':'normal'});m.maxHp=elite?Math.round(d.hp*2.4):d.hp;m.hp=Math.max(1,Math.round(m.maxHp*ratio));m.atk=elite?Math.round(d.atk*1.2):d.atk;m.speed=d.spd;m.range=d.rng;m.aggroR=d.aggro;m.size=elite?d.size*1.22:d.size;if(m.sprite)m.sprite.scale.set(m.size,m.size,1);});}catch(e){}
},500);
window.__B2LINE__={mobs:M,map:MAP,props:PROPS,version:'70.19'};
})();
