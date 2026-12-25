/* TOWNREBUILD v70.55 普隆德拉中央+南門「只留整圖」修復
   v70.54 退回根因（毛毛實看：南門木拱門+牌後世界消失變淡藍空白、
   怪/寵/玩家本體移動後消失只剩名牌血條、中央進不去驗證、波利無本體）：
   hideOld 把傳送門 pt.sprite/pt.ring 設為 null，app.js updateZone
   每幀在 renderer.render 之前讀 p.sprite.material.rotation 直接
   throw，tick 每幀死在渲染前：畫面停在舊南門（拱門/牌子）後變
   淡藍空白，DOM 名牌/血條（獨立 rAF）照跑，所以只剩名牌。
   v70.55 修法（保守精準）：
   1) 絕不 null/移除任何被其他模組持有引用的物件（傳送門 sprite/
      ring、粒子、齒輪、樹木 sway、NPC 攤位…）：原始拼貼一律
      visible=false 隱藏，引用保持有效，updateZone 不再 throw。
   2) 只隱藏可明確辨識的原始拼貼：sprite renderOrder<18
      （遠景/樹/建築/裝飾/傳送程序圖16/17）、中央雕像22、非功能
      攤位40；mesh renderOrder<24（舊地面/土路/木牌樓/路牌/柵欄/
      decal/傳送 ring）或 >=50（黃圈）；points/line（粒子）。
      本體（玩家/怪/寵/掉落，依物件身分）與 NPC/居民/攤位老闆/
      名牌/特效（renderOrder 18~39 功能帶）一律不碰 visible/opacity。
   3) 整圖平面下加同色系 underlay 大地面（南門草綠/中央石板灰，
      跟隨地形），整圖 texture 未載完/載入失敗也永不淡藍空白；
      整圖載入重試上限內自動重試，載好原地換上。
   4) 傳送觸發加寬：南門→中央 (0,-21) 與中央→南門 (0,32) 左右
      各加一個同目標觸發點（共用已隱藏的 sprite/ring 引用），
      走城門洞不需正中 x=0 也能進城；碰撞南門無、中央只噴泉圈。
   5) 中央野怪常駐清除、兩區同 zoom=1 與人物比例維持 v70.54。 */
(function(){
'use strict'; if(window.__TOWNREBUILD__)return;
var V='?v=755', fullCache={};
var FULL_FOR={prontera:'assets/map/prontera_center_full.webp',prt_fild08:'assets/map/south_full.webp'};
// 整圖幾何：cx,cz,邊長。南門圖城門在圖面上方約32%處：cz-0.32*96≈-21=門洞傳送點
var FULL_GEO={prontera:[0,0,76],prt_fild08:[0,9.7,96]};
// 整圖未載完/失敗時的同色系地面（永不淡藍空白）
var FALLBACK={prontera:0x9a958a,prt_fild08:0x5d9c46};
var UNDER={prontera:0x8a857a,prt_fild08:0x4e8a3e};
function fullFileFor(R){ return (R&&R.ZONE&&FULL_FOR[R.ZONE.id])||null; }
function fullTex(file){
 if(fullCache[file]){ var c=fullCache[file];
  if(!c.__ready&&c.image&&c.image.complete&&c.image.naturalWidth>1){c.__ready=true;c.__loading=false;c.needsUpdate=true;}
  if(!c.__ready&&c.image&&c.image.complete&&!(c.image.naturalWidth>1)&&!c.__loading&&(c.__tries||0)<12){
   c.__loading=true; c.__tries=(c.__tries||0)+1;
   c.image.src=file+V+'&rt='+c.__tries;
  }
  return c; }
 var img=new Image(); img.decoding='async';
 var t=new THREE.Texture(img);
 t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; t.anisotropy=4; t.generateMipmaps=false;
 t.minFilter=THREE.LinearFilter; t.magFilter=THREE.LinearFilter;
 if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 t.__ready=false; t.__loading=true; t.__tries=0;
 img.onload=function(){ t.__loading=false;
  if(img.naturalWidth>1){ t.__ready=true; t.needsUpdate=true;
   var R=window.__RO3__;
   if(R&&R.ZONE&&R.ZONE.group&&fullFileFor(R)===file)R.ZONE.group.traverse(function(o){
    if(o.userData&&o.userData.__fullFile===file&&o.material&&o.material.map!==t){
     o.material.map=t; o.material.color.setHex(0xffffff); o.material.needsUpdate=true; }});
  } };
 img.onerror=function(){ t.__loading=false;
  if(++t.__tries<12)setTimeout(function(){ t.__loading=true; img.src=file+V+'&rt='+t.__tries; },800*t.__tries); };
 fullCache[file]=t;
 img.src=file+V;
 if(img.complete&&img.naturalWidth>1){ t.__ready=true; t.__loading=false; }
 return t;
}
function planeMesh(R,cx,cz,w,yOff,mat,order){
 var seg=Math.max(1,Math.min(64,Math.round(w/4)));
 var geo=new THREE.PlaneGeometry(w,w,seg,seg);
 var pos=geo.attributes.position;
 for(var i=0;i<pos.count;i++){ var px=cx+pos.getX(i), pz=cz-pos.getY(i);
   pos.setZ(i,(R.terrainY?R.terrainY(px,pz):0)+yOff); }
 geo.computeVertexNormals();
 var m=new THREE.Mesh(geo,mat);
 m.rotation.x=-Math.PI/2; m.position.set(cx,0,cz); m.renderOrder=order;
 m.frustumCulled=false;
 return m;
}
function ensurePlanes(R){
 var file=fullFileFor(R); if(!file)return;
 var geoDef=FULL_GEO[R.ZONE.id]; if(!geoDef)return;
 var cx=geoDef[0],cz=geoDef[1],w=geoDef[2];
 var hasFull=false,hasUnder=false;
 R.ZONE.group.traverse(function(o){
  if(!o.userData)return;
  if(o.userData.__fullFile===file)hasFull=true;
  if(o.userData.__fullUnder===file)hasUnder=true;
 });
 try{
  if(!hasUnder){
   var under=planeMesh(R,0,0,420,-0.04,new THREE.MeshBasicMaterial({
    color:UNDER[R.ZONE.id],transparent:false,opacity:1,depthWrite:true,depthTest:true,
    side:THREE.DoubleSide}),1);
   under.userData.__fullUnder=file; under.userData.__fullZone=R.ZONE.id;
   R.ZONE.group.add(under);
  }
  if(!hasFull){
   var t=fullTex(file), ready=!!t.__ready;
   var m=planeMesh(R,cx,cz,w,0.02,new THREE.MeshBasicMaterial({
    map:ready?t:null,
    color:ready?0xffffff:FALLBACK[R.ZONE.id],
    transparent:false,opacity:1,depthWrite:true,depthTest:true,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),3);
   m.userData.__fullFile=file; m.userData.__fullZone=R.ZONE.id;
   R.ZONE.group.add(m);
  }
 }catch(e){}
 // 整圖貼圖狀態同步：載好換上、未載好維持同色系 fallback（不空白）
 R.ZONE.group.traverse(function(o){
  if(!o.userData)return;
  if(o.userData.__fullUnder){ o.visible=(o.userData.__fullUnder===file); return; }
  if(!o.userData.__fullFile)return;
  if(o.userData.__fullFile!==file){ o.visible=false; return; }
  o.visible=true;
  var ft=fullTex(file);
  if(o.material&&ft.__ready&&o.material.map!==ft){
   o.material.map=ft; o.material.color.setHex(0xffffff); o.material.needsUpdate=true; }
  else if(o.material&&!ft.__ready&&o.material.map&&o.material.map!==ft){
   o.material.map=null; o.material.color.setHex(FALLBACK[R.ZONE.id]); o.material.needsUpdate=true; }
 });
}
// 本體身分保護：這些物件守衛一律不碰（visible/opacity 由各自模組管）
function protectedSet(R){
 var prot=new Set();
 try{
  (R.G&&R.G.monsters||[]).forEach(function(m){[m.sprite,m.flash,m.shadow].forEach(function(o){if(o)prot.add(o);});});
  if(R.player){[R.player.sprite,R.player.shadow].forEach(function(o){if(o)prot.add(o);});}
  var petSp=window.__PET__&&window.__PET__.sprite&&window.__PET__.sprite();
  if(petSp)prot.add(petSp);
  ((R.G&&(R.G.loot||R.G.loots))||[]).forEach(function(l){[l.sprite,l.shadow].forEach(function(o){if(o)prot.add(o);});});
 }catch(e){}
 return prot;
}
// 中央功能互動物（委託板/雜貨攤/旅館/每日商人/副本入口/委託人櫃台）保留
var STALL_KEEP=[[-5.4,12],[5.4,12],[-7.6,-2.2],[7.6,-2.2],[0,16.5],[-8.8,9.2]];
function isStallKeep(o){
 return STALL_KEEP.some(function(c){
  return Math.abs(o.position.x-c[0])<0.6&&Math.abs(o.position.z-c[1])<0.6; });
}
// 只隱藏原始拼貼（不移除、不 null 引用）；回傳本次隱藏數
function hideScenery(R){
 var prot=protectedSet(R), hidden=0, zoneId=R.ZONE.id;
 function walk(children,ancestorKeep){
  for(var i=0;i<children.length;i++){
   var o=children[i];
   if(prot.has(o))continue;
   if(o.userData&&(o.userData.__fullFile||o.userData.__fullUnder))continue;
   var keep=ancestorKeep||(o.isGroup&&o.renderOrder>=18);
   if(!keep){
    if(o.isSprite){
     if(o.renderOrder<18||o.renderOrder>40||
        (o.renderOrder===22&&zoneId==='prontera')||
        (o.renderOrder===40&&!(zoneId==='prontera'&&isStallKeep(o)))){
      if(o.visible){o.visible=false;hidden++;}
     }
    }else if(o.isMesh){
     if(o.renderOrder<24||o.renderOrder>=50){
      if(o.visible){o.visible=false;hidden++;}
     }
    }else if(o.isPoints||o.isLine){
     if(o.visible){o.visible=false;hidden++;}
    }
   }
   if(o.children&&o.children.length)walk(o.children,keep);
  }
 }
 walk(R.ZONE.group.children,false);
 return hidden;
}
function guardPortals(R){
 var portals=R.ZONE.portals||[];
 // 傳送程序圖只隱藏、絕不 null/移除：app updateZone 每幀讀
 // pt.sprite.material/pt.ring.rotation，null 會 throw 殺掉渲染
 portals.forEach(function(pt){
  [pt.sprite,pt.ring,pt.__artSprite].forEach(function(o){ if(o)o.visible=false; });
 });
 if(R.ZONE.id==='prt_fild08'){
  portals.forEach(function(pt){
   if(pt.to==='prontera'&&pt.z<-30&&!pt.__wide755){ pt.z=-21; pt.x=0; }
  });
 }
 // 進城/出城觸發加寬（app 觸發半徑只有2.0，走門洞偏一點就漏）
 var wide=R.ZONE.id==='prt_fild08'?{to:'prontera',x:0,z:-21}
        :R.ZONE.id==='prontera'?{to:'prt_fild08',x:0,z:32}:null;
 if(!wide)return;
 var base=null;
 portals.forEach(function(pt){ if(pt.to===wide.to&&Math.abs(pt.x-wide.x)<0.1&&Math.abs(pt.z-wide.z)<0.1)base=pt; });
 if(!base)return;
 [-2.6,2.6].forEach(function(dx){
  var exists=portals.some(function(pt){
   return pt.to===wide.to&&Math.abs(pt.x-dx)<0.1&&Math.abs(pt.z-wide.z)<0.1; });
  if(!exists)portals.push({to:wide.to,label:base.label,x:dx,z:wide.z,
   sprite:base.sprite,ring:base.ring,__wide755:1});
 });
}
function guardBodies(R){
 if(!R.ZONE||!R.ZONE.group)return;
 if(R.ZONE.id!=='prontera'&&R.ZONE.id!=='prt_fild08')return;
 try{ensurePlanes(R);}catch(e){}
 try{hideScenery(R);}catch(e){}
 try{guardPortals(R);}catch(e){}
 try{
  if(R.ZONE.id==='prontera'){
   var c=R.ZONE.colliders||[];
   if(!(c.length===1&&c[0].x===0&&c[0].z===0&&c[0].r===6.4)) R.ZONE.colliders=[{x:0,z:0,r:6.4}];
  } else {
   if(R.ZONE.colliders&&R.ZONE.colliders.length) R.ZONE.colliders=[];
  }
 }catch(e){}
 // 玩家本體在 scene（不在 ZONE.group）：被清掉父節點時補回
 try{
  if(R.scene&&R.player){
   if(R.player.sprite&&!R.player.sprite.parent)R.scene.add(R.player.sprite);
   if(R.player.shadow&&!R.player.shadow.parent)R.scene.add(R.player.shadow);
  }
 }catch(e){}
 if(R.ZONE.id==='prontera'){
  if(R.G&&R.G.monsters&&R.G.monsters.length){
   R.G.monsters.forEach(function(m){ [m.sprite,m.flash,m.shadow].forEach(function(o){if(o)o.visible=false;});
    if(m.bar)m.bar.style.display='none'; if(m.tag)m.tag.style.display='none';
    if(m.__nameTag)m.__nameTag.style.display='none'; m.aggro=false; m.dead=true; });
   R.G.monsters.length=0;
   if(R.player&&R.player.target)R.player.target=null;
  }
  document.querySelectorAll('.ubar.mon').forEach(function(e){e.style.display='none';});
  var nowMs=Date.now();
  if(nowMs-(guardBodies._swapT||0)>2000){ guardBodies._swapT=nowMs;
   try{ if(window.__NPCART__&&window.__NPCART__.swapAll)window.__NPCART__.swapAll(); }catch(e){} }
 }
}
function patch(){
 var R=window.__RO3__;
 if(!R||typeof R.buildZone!=='function'||R.__townrebuild)return false;
 var orig=R.buildZone;
 R.buildZone=function(id,opts){ var r=orig.call(this,id,opts);
   try{ if(R.camera){ R.camera.zoom=1; R.camera.updateProjectionMatrix(); } }catch(e){}
   try{guardBodies(R);}catch(e){}
   [60,200,800,1800,3200].forEach(function(ms){setTimeout(function(){try{guardBodies(R);}catch(e){}},ms);});
   return r; };
 R.__townrebuild=true;
 try{guardBodies(R);}catch(e){}
 return true;
}
if(!patch()){ var iv=setInterval(function(){ if(patch())clearInterval(iv); },250); }
// 常駐守衛（600ms）：晚到拼貼/野怪/碰撞一律隱藏/清除（不移除物件）
setInterval(function(){ var R=window.__RO3__; if(!R||!R.ZONE)return;
 if(R.ZONE.id==='prontera'||R.ZONE.id==='prt_fild08')try{guardBodies(R);}catch(e){} },600);
['assets/map/prontera_center_full.webp','assets/map/south_full.webp'].forEach(function(f){try{fullTex(f);}catch(e){}});
window.__TOWNREBUILD__={version:'70.55',guardBodies:guardBodies,fullTex:fullTex,hideOld:hideScenery,hideScenery:hideScenery,guardPortals:guardPortals};
})();
