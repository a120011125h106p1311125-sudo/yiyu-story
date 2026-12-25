/* TOWNREBUILD v70.63 南門／中央整區刪除重做（毛毛接手）
   舊區不再生成（源頭刪除，非隱藏疊圖）：
   - app.js buildGround/buildProps/buildParticles 對 prontera/prt_fild08
     直接 return：舊 420 地面、MEADOW 地面/拼貼、土路、樹、柵欄、
     路牌、遠景、粒子永不建立；WORLD2 DECOR town、town3D 舊噴泉停建。
   - worldplus townart.build / atmos.buildWorld / wildart 南門停建：
     舊地磚、彩旗、街景、燈籠、街燈、野外拼貼永不建立。
   - mapart town/grass 舊地面圖引用刪除，圖檔刪除（見交包清單）。
   新區只有：一張 150 寬平坦整圖平面（中央 60 寬精緻 RO 整圖＋
   邊緣同色延伸，無 underlay、無第二平面、無接縫）、出生/傳送
   功能、中央功能 NPC/攤位/居民、南門守衛與出口標示。
   本檔只建新區與守功能，不再每幀掃刪舊拼貼；legacyPurge 僅清
   本檔載入前 app 初始 buildZone 已生成的舊物件一次。 */
(function(){
'use strict'; if(window.__TOWNREBUILD__)return;
var V='?v=791';
var FULL={prontera:'assets/map/prontera_center_full.webp',prt_fild08:'assets/map/south_full.webp'};
var GEO={prontera:[0,1.2,64],prt_fild08:[0,-8.8,60]}; // 整圖中心x,z,邊長；v70.85 中央放大64寬置(0,1.2)覆蓋南拱門通道，無邊緣拉伸條
var FALLBACK={prontera:0x9a958a,prt_fild08:0x9a8a6a};
var PLANE_W=150;
var imgCache={}, planeTexCache={};

function loadImg(file){
 if(imgCache[file])return imgCache[file];
 var img=new Image(); img.decoding='async'; img.__tries=0;
 img.onerror=function(){ if(++img.__tries<12)setTimeout(function(){img.src=file+V+'&rt='+img.__tries;},800*img.__tries); };
 img.onload=function(){ var R=window.__RO3__; if(R&&R.ZONE&&FULL[R.ZONE.id]===file)try{guardBodies(R);}catch(e){} };
 img.src=file+V; imgCache[file]=img; return img;
}
function planeTex(zone,file,w){
 if(planeTexCache[file])return planeTexCache[file];
 var img=loadImg(file);
 if(!img.complete||!(img.naturalWidth>1))return null;
 try{
  var S=2048,c=document.createElement('canvas');c.width=S;c.height=S;
  var g=c.getContext('2d');
  g.fillStyle=zone==='prontera'?'#9a958a':'#9a8a6a';g.fillRect(0,0,S,S);
  var iw=S*w/PLANE_W,ix=(S-iw)/2,iw0=img.naturalWidth,ih0=img.naturalHeight;
  var fadeCol=zone==='prontera'?'154,149,138':'154,138,106';
  /* v70.84 移除鏡像延伸（萬花筒拼貼退回）：相機全夾制後視野不越
     整圖，整圖外僅拱門南條/震動/過渡幀可能瞥見。以整圖邊緣像素
     向外延伸（clamp-to-edge，無對稱倒影、無建築重複）填滿平面，
     遠處漸淡到同色；母檔不重壓、無第二平面 */
  var ex=ix+iw;
  g.drawImage(img,0,0,1,ih0,0,ix,ix,iw);            /* 左緣延伸 */
  g.drawImage(img,iw0-1,0,1,ih0,ex,ix,S-ex,iw);     /* 右緣延伸 */
  g.drawImage(img,0,0,iw0,1,ix,0,iw,ix);            /* 上緣延伸 */
  g.drawImage(img,0,ih0-1,iw0,1,ix,ex,iw,S-ex);     /* 下緣延伸 */
  g.drawImage(img,0,0,1,1,0,0,ix,ix);
  g.drawImage(img,iw0-1,0,1,1,ex,0,S-ex,ix);
  g.drawImage(img,0,ih0-1,1,1,0,ex,ix,S-ex);
  g.drawImage(img,iw0-1,ih0-1,1,1,ex,ex,S-ex,S-ex);
  g.drawImage(img,ix,ix,iw,iw);
  [[ix+iw,0,S,0],[ix,0,0,0],[0,ix+iw,0,S],[0,ix,0,0]].forEach(function(f){
   var gr=g.createLinearGradient(f[0],f[1],f[2],f[3]);
   gr.addColorStop(0,'rgba('+fadeCol+',0)');
   gr.addColorStop(1,'rgba('+fadeCol+',0.55)');
   g.fillStyle=gr;g.fillRect(0,0,S,S);});
  var t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=8;t.generateMipmaps=false;
  t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;
  if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
  planeTexCache[file]=t;return t;
 }catch(e){return null;}
}
function disposeObj(o){
 try{if(o.parent)o.parent.remove(o);}catch(e){}
 try{if(o.geometry)o.geometry.dispose();}catch(e){}
 try{(Array.isArray(o.material)?o.material:(o.material?[o.material]:[])).forEach(function(m){if(m&&m.dispose)m.dispose();});}catch(e){}
}
function ensurePlane(R){
 var file=FULL[R.ZONE.id];if(!file)return;
 var geo=GEO[R.ZONE.id],plane=null;
 R.ZONE.group.traverse(function(o){if(o.userData&&o.userData.__newZone761===file)plane=o;});
 if(!plane){
  plane=new THREE.Mesh(new THREE.PlaneGeometry(PLANE_W,PLANE_W),
   new THREE.MeshBasicMaterial({color:FALLBACK[R.ZONE.id],side:THREE.DoubleSide}));
  plane.rotation.x=-Math.PI/2;
  plane.position.set(geo[0],0,geo[1]);
  plane.renderOrder=3;plane.frustumCulled=false;
  plane.userData.__newZone761=file;
  R.ZONE.group.add(plane);
 }
 var pt=planeTex(R.ZONE.id,file,geo[2]);
 if(pt&&plane.material.map!==pt){plane.material.map=pt;plane.material.color.setHex(0xffffff);plane.material.needsUpdate=true;}
 plane.visible=true;
}
function planeReady(R){
 if(!R||!R.ZONE||!R.ZONE.group)return false;
 var file=FULL[R.ZONE.id];if(!file)return true;
 var img=loadImg(file);
 if(!img.complete||!(img.naturalWidth>1))return false;
 var pt=planeTexCache[file];if(!pt)return false;
 var ok=false;
 R.ZONE.group.traverse(function(o){
  if(o.userData&&o.userData.__newZone761===file&&o.material&&o.material.map===pt)ok=true;});
 return ok;
}
/* 本檔載入前初始 buildZone 的舊物件一次性清除；之後源頭不再生成。
   保留：本體（身分）、中央功能 NPC/居民/攤位（renderOrder 白名單）、
   傳送功能物件、新平面、守衛、出口標示。 */
var NPC_KEEP={19:1,21:1,36:1,38:1,39:1};
var STALL_KEEP=[[-5.4,12],[5.4,12],[-7.6,-2.2],[7.6,-2.2],[0,16.5],[-8.8,9.2]];
function protectedSet(R){
 var prot=new Set();
 try{
  (R.G&&R.G.monsters||[]).forEach(function(m){[m.sprite,m.flash,m.shadow].forEach(function(o){if(o)prot.add(o);});});
  if(R.player){[R.player.sprite,R.player.shadow].forEach(function(o){if(o)prot.add(o);});}
  var pet=window.__PET__&&window.__PET__.sprite&&window.__PET__.sprite();
  if(pet)prot.add(pet);
  ((R.G&&(R.G.loot||R.G.loots))||[]).forEach(function(l){[l.sprite,l.shadow].forEach(function(o){if(o)prot.add(o);});});
  (R.ZONE.portals||[]).forEach(function(pt){[pt.sprite,pt.ring,pt.__artSprite,pt.__r4circle].forEach(function(o){if(o)prot.add(o);});});/* v70.88 R4 地面傳送圈保護 */
 }catch(e){}
 return prot;
}
function legacyPurge(R){
 var prot=protectedSet(R),kill=[],zone=R.ZONE.id;
 function walk(children){
  for(var i=0;i<children.length;i++){
   var o=children[i];
   if(prot.has(o))continue;
   if(o.userData&&(o.userData.__newZone761||o.userData.__gateGuard||o.userData.__exitSign761||o.userData.__exitRing761||o.userData.__stallShadow85))continue;
   var dead=false;
   if(o.isSprite){
    if(zone==='prontera'&&(NPC_KEEP[o.renderOrder]||o.userData.__z85))dead=false; // v70.85 z排序後renderOrder=100+z，靠標籤保留
    else if(zone==='prontera'&&(o.renderOrder===40||o.userData.__z85==='stall')&&STALL_KEEP.some(function(c){
      return Math.abs(o.position.x-c[0])<0.6&&Math.abs(o.position.z-c[1])<0.6;}))dead=false;
    else dead=true;
   }else if(o.isMesh||o.isInstancedMesh||o.isPoints||o.isLine)dead=true;
   if(dead)kill.push(o);
   else if(o.children&&o.children.length)walk(o.children);
  }
 }
 walk(R.ZONE.group.children);
 kill.forEach(disposeObj);
 return kill.length;
}
/* 守衛：預載真圖＋canvas 保底本體，冷載入也有本體 */
var guardImg=null,guardTex=null,guardFallback=null,shadowTex=null;
function guardFallbackTex(){
 if(guardFallback)return guardFallback;
 var c=document.createElement('canvas');c.width=256;c.height=368;var g=c.getContext('2d');
 g.fillStyle='#7a4a2b';g.fillRect(88,238,28,104);g.fillRect(140,238,28,104);
 g.fillStyle='#3d5a8a';g.fillRect(72,128,112,122);
 g.fillStyle='#c8d4e4';g.fillRect(72,128,112,26);g.fillRect(118,128,20,122);
 g.fillStyle='#f2c9a0';g.beginPath();g.arc(128,92,40,0,6.29);g.fill();
 g.fillStyle='#8a97a8';g.beginPath();g.arc(128,78,46,3.14,6.29);g.fill();g.fillRect(82,72,92,16);
 g.fillStyle='#c33';g.fillRect(120,18,16,34);
 g.fillStyle='#5a6b7d';g.fillRect(178,120,14,190);
 g.fillStyle='#a83232';g.fillRect(38,150,44,110);
 guardFallback=new THREE.CanvasTexture(c);
 guardFallback.minFilter=THREE.LinearFilter;guardFallback.magFilter=THREE.LinearFilter;guardFallback.generateMipmaps=false;
 if(THREE.SRGBColorSpace)guardFallback.colorSpace=THREE.SRGBColorSpace;
 return guardFallback;
}
function guardTexture(){
 if(guardTex)return guardTex;
 guardImg=new Image();guardImg.decoding='async';
 var t=new THREE.Texture(guardImg);
 t.anisotropy=4;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;
 if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 guardImg.onload=function(){if(guardImg.naturalWidth>1){t.needsUpdate=true;
  var R=window.__RO3__;if(R&&R.ZONE&&R.ZONE.id==='prt_fild08')try{guardBodies(R);}catch(e){}}};
 guardImg.onerror=function(){setTimeout(function(){guardImg.src='assets/char/npc/guard2.webp'+V+'&rt='+(Date.now()%100000);},3000);};
 guardTex=t;guardImg.src='assets/char/npc/guard2.webp'+V;
 return t;
}
function guardReady(){return !!(guardImg&&guardImg.complete&&guardImg.naturalWidth>1);}
var signCache={};
function signTex(text,sub){
 if(signCache[text])return signCache[text];
 var c=document.createElement('canvas');c.width=512;c.height=128;var g=c.getContext('2d');
 g.setTransform(1,0,0,1,0,0); // v70.65 canvas 恆正向繪字，不鏡像
 g.fillStyle='rgba(10,22,40,0.88)';g.beginPath();g.roundRect(6,14,500,100,22);g.fill();
 g.strokeStyle='rgba(125,220,255,0.95)';g.lineWidth=5;g.stroke();
 g.fillStyle='#eaf7ff';g.textAlign='center';
 g.font='900 52px "Noto Sans TC","Microsoft JhengHei",sans-serif';
 g.fillText(text,256,sub?66:80);
 if(sub){g.fillStyle='#9fd8ff';g.font='700 30px "Noto Sans TC",sans-serif';g.fillText(sub,256,104);}
 var t=new THREE.CanvasTexture(c);
 t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;
 if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 signCache[text]=t;return t;
}
function ensureGuards(R){
 if(R.ZONE.id!=='prt_fild08')return;
 var guards=[];
 R.ZONE.group.traverse(function(o){if(o.userData&&o.userData.__gateGuard&&o.isSprite&&o.userData.__gateGuardSign===undefined)guards.push(o);});
 var gt=guardTexture(),want=guardReady()?gt:guardFallbackTex();
 [-4.2,4.2].forEach(function(gx,gi){
  var sp=guards[gi];
  if(!sp){
   sp=new THREE.Sprite(new THREE.SpriteMaterial({map:want,transparent:true,depthWrite:false,depthTest:false,opacity:1}));
   sp.userData.__gateGuard=1;sp.frustumCulled=false;R.ZONE.group.add(sp);
  }
  sp.center.set(0.5,0.02);sp.renderOrder=100-18.4;sp.visible=true;sp.frustumCulled=false; // v70.85 依腳底z排序
  var gh791=2.05/0.962;sp.scale.set(gh791*0.696,gh791,1);sp.position.set(gx,0,-18.4); // v70.91 守衛內容高=玩家2.05(guard2佔比0.962)
  if(sp.material.map!==want){sp.material.map=want;sp.material.needsUpdate=true;}
  sp.material.opacity=1;sp.material.depthTest=false;sp.material.depthWrite=false;
  var sh=null,sign=null;
  R.ZONE.group.traverse(function(o){
   if(o.userData&&o.userData.__gateGuardShadow===gi)sh=o;
   if(o.userData&&o.userData.__gateGuardSign===gi)sign=o;});
  if(!sh){
   if(!shadowTex){
    var sc=document.createElement('canvas');sc.width=sc.height=128;var sg=sc.getContext('2d');
    var grd=sg.createRadialGradient(64,64,4,64,64,62);
    grd.addColorStop(0,'rgba(10,18,8,0.62)');grd.addColorStop(0.6,'rgba(10,18,8,0.34)');grd.addColorStop(1,'rgba(10,18,8,0)');
    sg.fillStyle=grd;sg.fillRect(0,0,128,128);
    shadowTex=new THREE.CanvasTexture(sc);
    shadowTex.minFilter=THREE.LinearFilter;shadowTex.magFilter=THREE.LinearFilter;shadowTex.generateMipmaps=false;
   }
   sh=new THREE.Mesh(new THREE.PlaneGeometry(1.45,0.85),
    new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:0.85,depthWrite:false}));
   sh.rotation.x=-Math.PI/2;sh.renderOrder=4;
   sh.userData.__gateGuard=1;sh.userData.__gateGuardShadow=gi;R.ZONE.group.add(sh);
  }
  sh.visible=true;sh.position.set(gx,0.06,-18.4);
  if(!sign){
   sign=new THREE.Sprite(new THREE.SpriteMaterial({map:signTex('普隆德拉守衛'),
    transparent:true,depthWrite:false,depthTest:false,opacity:0.94}));
   sign.userData.__gateGuard=1;sign.userData.__gateGuardSign=gi;sign.frustumCulled=false;R.ZONE.group.add(sign);
  }
  /* v70.65 守衛名牌鏡像反字修復：名牌建立時 scale.x 為正、canvas
     無鏡像，但未鎖正值——朝向翻面類寫入一旦把 scale.x 寫成負值，
     文字即左右鏡像，ensureGuards 800ms 守正一次救不回期間畫面。
     比照 npcart lockPlate 鎖定名牌 scale.x 只接受正值（本體 sprite
     不鎖、朝向不變），貼圖 repeat/offset/rotation 一併守正。 */
  if(!sign.userData.__signTextLock){
   var signCur=Math.abs(sign.scale.x)||1.9;
   try{Object.defineProperty(sign.scale,'x',{configurable:true,enumerable:true,
    get:function(){return signCur;},
    set:function(v){signCur=Math.abs(v)||1.9;}});
    sign.userData.__signTextLock=1;}catch(e){}
  }
  sign.center.set(0.5,0);sign.renderOrder=300-18.4;sign.visible=window.__R4__?window.__R4__.plateVisible(gx,-18.4):true;/* v70.88 R4 名牌近距/懸停 */
  sign.scale.set(1.9,0.475,1);sign.position.set(gx,2.24,-18.4); // v70.91 名牌貼2.05頭頂
  if(sign.material){sign.material.rotation=0;
   var signMap=sign.material.map;
   if(signMap){signMap.repeat.set(1,1);signMap.offset.set(0,0);
    signMap.wrapS=signMap.wrapT=THREE.ClampToEdgeWrapping;}}
 });
 for(var i=2;i<guards.length;i++)disposeObj(guards[i]);
}
function guardState(R){
 var n=0,vis=0,texOk=0,realTex=0;
 if(R&&R.ZONE&&R.ZONE.group)R.ZONE.group.traverse(function(o){
  if(o.userData&&o.userData.__gateGuard&&o.isSprite&&o.userData.__gateGuardSign===undefined){n++;
   if(o.visible&&o.parent===R.ZONE.group)vis++;
   var im=o.material&&o.material.map&&o.material.map.image;
   if(im&&((im.naturalWidth>1)||(im.width>1&&!im.src)))texOk++;
   if(im&&im.src&&im.complete&&im.naturalWidth>1)realTex++;}});
 return {count:n,visible:vis,texOk:texOk,realTex:realTex};
}
function ensureExit(R){
 var def=R.ZONE.id==='prontera'?{x:0,z:28.8,text:'▼ 普隆德拉南門',sub:'往南走出城門'}
        :R.ZONE.id==='prt_fild08'?{x:0,z:-19.0,text:'▲ 普隆德拉中央',sub:'穿過城門進城'}:null;
 if(!def)return;
 var sign=null,ring=null;
 R.ZONE.group.traverse(function(o){
  if(o.userData&&o.userData.__exitSign761)sign=o;
  if(o.userData&&o.userData.__exitRing761)ring=o;});
 if(!sign){
  sign=new THREE.Sprite(new THREE.SpriteMaterial({map:signTex(def.text,def.sub),
   transparent:true,depthWrite:false,depthTest:false,opacity:0.96}));
  sign.userData.__exitSign761=1;sign.frustumCulled=false;R.ZONE.group.add(sign);
 }
 sign.center.set(0.5,0);sign.renderOrder=300+def.z;sign.visible=true;
 sign.scale.set(3.6,0.9,1);sign.position.set(def.x,2.55,def.z);
 if(!ring){
  ring=new THREE.Mesh(new THREE.RingGeometry(1.25,1.65,40),
   new THREE.MeshBasicMaterial({color:0x35d0ff,transparent:true,opacity:0.55,depthWrite:false,side:THREE.DoubleSide}));
  ring.userData.__exitRing761=1;ring.frustumCulled=false;R.ZONE.group.add(ring);
 }
 ring.rotation.x=-Math.PI/2;ring.renderOrder=5;ring.visible=true;
 ring.position.set(def.x,0.07,def.z);
}
function ensureNpcs(R){
 if(R.ZONE.id==='prontera'){
  R.ZONE.group.traverse(function(o){
   if(o.isSprite&&NPC_KEEP[o.renderOrder]){
    o.visible=true;
    if(o.material){o.material.depthTest=false;
     var im=o.material.map&&o.material.map.image;
     if(im&&((im.naturalWidth>1)||(im.width>1&&!im.src)))o.material.opacity=1;}
   }});
  try{
   var tp=window.__TOWNPLUS__,now=Date.now();
   if(tp&&tp.rebuild&&window.__QUEST__&&window.__SHOP__&&now-(ensureNpcs._t||0)>2000){
    var folk=tp.folkRaw?tp.folkRaw().length:0,npc=tp.npcsRaw?tp.npcsRaw().length:0;
    if(!folk||!npc){ensureNpcs._t=now;tp.rebuild();}
   }
  }catch(e){}
 }
 ensureGuards(R);
}
function guardPortals(R){
 var portals=R.ZONE.portals||[];
 portals.forEach(function(pt){
  [pt.sprite,pt.ring,pt.__artSprite].forEach(function(o){if(o)o.visible=false;});
 });
 var wide=R.ZONE.id==='prt_fild08'?{to:'prontera',x:0,z:-21}
        :R.ZONE.id==='prontera'?{to:'prt_fild08',x:0,z:32}:null;
 if(!wide)return;
 var base=null;
 portals.forEach(function(pt){if(pt.to===wide.to&&Math.abs(pt.x-wide.x)<0.1&&Math.abs(pt.z-wide.z)<0.1)base=pt;});
 if(!base)return;
 [-2.6,2.6].forEach(function(dx){
  if(!portals.some(function(pt){return pt.to===wide.to&&Math.abs(pt.x-dx)<0.1&&Math.abs(pt.z-wide.z)<0.1;}))
   portals.push({to:wide.to,label:base.label,x:dx,z:wide.z,sprite:base.sprite,ring:base.ring,__wide761:1});
 });
}
/* v70.85 攤位/功能NPC 腳下軟影：sprite 貼整圖不浮空（落地感） */
var stallShadowTex=null;
function ensureStallShadows(R){
 var g=R.ZONE.group;if(!g)return;
 var has=false;g.traverse(function(o){if(o.userData&&o.userData.__stallShadow85)has=true;});
 if(has)return; // group持久、children換圖清除，靠存在檢查重建
 if(!stallShadowTex){
  var c=document.createElement('canvas');c.width=128;c.height=64;var q=c.getContext('2d');
  var grd=q.createRadialGradient(64,32,2,64,32,62);
  grd.addColorStop(0,'rgba(40,32,20,0.42)');grd.addColorStop(0.6,'rgba(40,32,20,0.20)');grd.addColorStop(1,'rgba(40,32,20,0)');
  q.fillStyle=grd;q.beginPath();q.ellipse(64,32,62,30,0,0,6.29);q.fill();
  stallShadowTex=new THREE.CanvasTexture(c);
  stallShadowTex.minFilter=THREE.LinearFilter;stallShadowTex.magFilter=THREE.LinearFilter;stallShadowTex.generateMipmaps=false;
 }
 [[-5.4,12,2.2],[5.4,12,2.6],[-7.6,-2.2,2.6],[7.6,-2.2,2.6],[-8.8,9.2,2.6],[0,16.5,2.4],
  [7.4,4,1.5],[-7.4,4,1.5],[-6,-6,1.5]].forEach(function(k){
  var sh=new THREE.Mesh(new THREE.PlaneGeometry(k[2],k[2]*0.55),
   new THREE.MeshBasicMaterial({map:stallShadowTex,transparent:true,opacity:0.9,depthWrite:false}));
  sh.rotation.x=-Math.PI/2;sh.renderOrder=4;sh.position.set(k[0],0.05,k[1]);
  sh.userData.__stallShadow85=1;g.add(sh);});
}
function guardBodies(R){
 if(!R||!R.ZONE||!R.ZONE.group)return;
 if(R.ZONE.id!=='prontera'&&R.ZONE.id!=='prt_fild08')return;
 try{ensurePlane(R);}catch(e){}
 try{legacyPurge(R);}catch(e){}
 try{ensureNpcs(R);}catch(e){}
 try{ensureExit(R);}catch(e){}
 try{guardPortals(R);}catch(e){}
 try{
  /* v70.86 footprint 全面補齊。舊版只有攤位小圓＋噴泉圓：整圖
     畫的房屋/攤位/屋頂完全沒有碰撞（可走區 ±28.6 蓋住整張圖），
     玩家直接走上整圖屋頂；噴泉圓 r6.9+0.5=7.4 < 整圖池緣
     （水面半寬6.75+池緣，橢圓 rx7.6/rz5.6），可站進池緣。
     改：噴泉橢圓、攤位依視覺寬矩形、整圖建築帶矩形（留南北
     大道與東西傳送路）、整圖攤位/樹圓；南門城牆帶＋池塘矩形
     （留城門洞 |x|<4.6）。key 去重、舊 __z85c 與舊噴泉圓清除。 */
  var cs=R.ZONE.colliders||(R.ZONE.colliders=[]);
  for(var di=cs.length-1;di>=0;di--){
   var dc=cs[di];
   if(dc.__z85c||(dc.x===0&&dc.z===0&&dc.r===6.9))cs.splice(di,1);
  }
  function addC(f){if(!cs.some(function(x){return x.__z86c&&x.key===f.key;}))cs.push(f);}
  function rect(key,x0,x1,z0,z1){addC({rect:1,x0:x0,x1:x1,z0:z0,z1:z1,x:(x0+x1)/2,z:(z0+z1)/2,__z86c:1,key:key});}
  function circ(key,x,z,r){addC({x:x,z:z,r:r,__z86c:1,key:key});}
  if(R.ZONE.id==='prontera'){
   addC({ellipse:1,x:0.2,z:1.0,rx:7.6,rz:5.6,__z86c:1,key:'fountain'});
   // 功能攤位/建築 sprite 依視覺寬矩形（寬=高x寬高比，深度±0.75）
   [[-5.4,12,0.72],[5.4,12,0.95],[-7.6,-2.2,0.93],[7.6,-2.2,1.04],[-8.8,9.2,1.05],[0,16.5,0.88]]
    .forEach(function(k,i){rect('stall'+i,k[0]-k[2],k[0]+k[2],k[1]-0.75,k[1]+0.75);});
   [[7.4,4],[-7.4,4],[-6,-6]].forEach(function(k,i){circ('npc'+i,k[0],k[1],0.55);});
   // 整圖建築帶：北側房屋/城牆（留中央大道 |x|<3.6 通天津町傳送）
   rect('paint-nw',-28.6,-3.6,-28.6,-16.5);
   rect('paint-ne',3.6,28.6,-28.6,-16.5);
   // 東西側房屋（留東西路 z -3.6..3.6 通傳送點）
   rect('paint-w',-28.6,-19.5,-16.5,-3.6);
   rect('paint-e',19.5,28.6,-16.5,-3.6);
   rect('paint-sw-house',-28.6,-19.5,3.6,19.5);
   rect('paint-se-house',19.5,28.6,3.6,28.6);
   rect('paint-se2',16.5,28.6,19.5,31.4);
   // 整圖攤位與大樹（廣場四角畫的攤棚/樹冠幹）
   [[-12.4,-7.5],[10.8,-8.3],[-12.8,11.3],[12.6,11.7]].forEach(function(k,i){circ('paint-stall'+i,k[0],k[1],2.1);});
   [[-17.5,-9.5],[16.8,-10.5],[-17,17.5],[15.5,16.5]].forEach(function(k,i){circ('paint-tree'+i,k[0],k[1],1.7);});
   ensureStallShadows(R);
  } else if(R.ZONE.id==='prt_fild08'){
   // 舊樹/柵欄碰撞隨舊區刪除，只留本檔 footprint
   for(var ci=cs.length-1;ci>=0;ci--)if(!cs[ci].__z86c)cs.splice(ci,1);
   [-4.2,4.2].forEach(function(gx,i){circ('guard'+i,gx,-18.4,0.55);});
   // 整圖城牆/塔樓帶（留城門洞 |x|<4.6，傳送觸發 z<-19.8 不受影響）
   rect('wall-w',-28.6,-4.6,-37.4,-21.6);
   rect('wall-e',4.6,28.6,-37.4,-21.6);
   // 西南池塘水面
   rect('pond',-28.6,-16.2,0.5,19.8);
  }
  // 落點/存檔在 footprint 內時推出外緣（出生點皆在通道/廣場，不受影響）
  if(R.player&&R.resolveColliders&&R.pointBlocked&&
     R.pointBlocked(R.player.pos.x,R.player.pos.z,0.5))
   R.resolveColliders(R.player.pos,0.5,null,R.player.pos.x,R.player.pos.z+1);
 }catch(e){}
 try{
  if(R.scene&&R.player){
   if(R.player.sprite&&!R.player.sprite.parent)R.scene.add(R.player.sprite);
   if(R.player.shadow&&!R.player.shadow.parent)R.scene.add(R.player.shadow);
   if(R.player.sprite)R.player.sprite.visible=true;
  }
  (R.G&&R.G.monsters||[]).forEach(function(m){if(m.sprite&&!m.dead)m.sprite.visible=true;});
 }catch(e){}
 if(R.ZONE.id==='prontera'&&R.G&&R.G.monsters&&R.G.monsters.length){
  R.G.monsters.forEach(function(m){
   [m.sprite,m.flash,m.shadow].forEach(function(o){if(o)o.visible=false;});
   if(m.bar)m.bar.style.display='none';if(m.tag)m.tag.style.display='none';
   if(m.__nameTag)m.__nameTag.style.display='none';
   m.aggro=false;m.dead=true;});
  R.G.monsters.length=0;
  if(R.player&&R.player.target)R.player.target=null;
 }
}
function patch(){
 var R=window.__RO3__;
 if(!R||typeof R.buildZone!=='function'||R.__townrebuild761)return false;
 var orig=R.buildZone;
 R.buildZone=function(id,opts){
  var r,err=null;
  try{r=orig.call(this,id,opts);}catch(e){err=e;window.__BUILDZONE_ERR761__=String(e&&e.message||e);}
  try{if(R.camera){R.camera.zoom=1;R.camera.updateProjectionMatrix();}}catch(e){}
  try{guardBodies(R);}catch(e){}
  [60,300,1000].forEach(function(ms){setTimeout(function(){try{guardBodies(R);}catch(e){}},ms);});
  if(err)setTimeout(function(){
   if(R.ZONE&&R.ZONE.id!==id){try{orig.call(R,id,opts);}catch(e2){window.__BUILDZONE_ERR761__=String(e2&&e2.message||e2);}}
   try{guardBodies(R);}catch(e){}
  },900);
  return r;
 };
 R.__townrebuild761=true;
 try{guardBodies(R);}catch(e){}
 return true;
}
if(!patch()){var iv=setInterval(function(){if(patch())clearInterval(iv);},250);}
setInterval(function(){var R=window.__RO3__;
 if(R&&R.ZONE&&(R.ZONE.id==='prontera'||R.ZONE.id==='prt_fild08'))try{guardBodies(R);}catch(e){}},800);
Object.keys(FULL).forEach(function(k){loadImg(FULL[k]);});
guardTexture();
window.__TOWNREBUILD__={version:'70.61',guardBodies:guardBodies,planeReady:planeReady,
 guardState:guardState,ensureNpcs:ensureNpcs,guardPortals:guardPortals,
 removeScenery:legacyPurge,hideOld:legacyPurge,hideScenery:legacyPurge,
 ensureExitMarker:ensureExit,FULL_GEO:GEO};
})();
