/* CENTRAL COLLISION v70.104 中央碰撞/深度（獨立模組：只管碰撞與深度）
   footprint 與佈置表同源；NPC 不撞/不站屋頂樹冠攤棚、玩家不穿房子
   噴泉攤位、出生落點安全、遮擋淡化、深度測試。視覺不在這檔。 */
(function () {
'use strict';
var C = window.__CENTRAL__; if (!C || C.part('collision')) return;

function rect(list,key,x0,x1,z0,z1){
  list.push({rect:1,x0:x0,x1:x1,z0:z0,z1:z1,x:(x0+x1)/2,z:(z0+z1)/2,__z86c:1,key:key});
}
function circ(list,key,x,z,r){ list.push({x:x,z:z,r:r,__z86c:1,key:key}); }

function colliders(L){
  var cs=[];
  circ(cs,'ra-fountain',L.fountain[0],L.fountain[1],4.45);
  L.houses.forEach(function(h,i){
    var rot=Math.abs(Math.sin(h[2]))>0.5, hw=(rot?h[4]:h[3])/2, hd=(rot?h[3]:h[4])/2;
    rect(cs,'ra-house'+i,h[0]-hw-0.4,h[0]+hw+0.4,h[1]-hd-2.4,h[1]+hd+0.4); // 北帶:不站屋頂
  });
  rect(cs,'ra-inn',L.inn[0]-2.25,L.inn[0]+2.25,L.inn[1]-4.4,L.inn[1]+2.65);
  rect(cs,'ra-shop',L.shop[0]-2.15,L.shop[0]+2.15,L.shop[1]-4.2,L.shop[1]+2.45);
  L.stalls.forEach(function(s,i){ rect(cs,'ra-stall'+i,s[0]-1.95,s[0]+1.95,s[1]-3.0,s[1]+0.8); });
  rect(cs,'ra-board',L.board[0]-1.35,L.board[0]+1.35,L.board[1]-2.0,L.board[1]+0.55);
  rect(cs,'ra-portal-l',L.portal[0]-2.7,L.portal[0]-1.15,L.portal[1]-3.2,L.portal[1]+1.45);
  rect(cs,'ra-portal-r',L.portal[0]+1.15,L.portal[0]+2.7,L.portal[1]-3.2,L.portal[1]+1.45);
  L.lamps.forEach(function(l,i){ circ(cs,'ra-lamp'+i,l[0],l[1],0.8); });
  L.trees.forEach(function(t,i){
    rect(cs,'ra-tree'+i,t[0]-1.4*t[2],t[0]+1.4*t[2],t[1]-2.3*t[2],t[1]+1.25*t[2]); });
  L.crates.forEach(function(c,i){ rect(cs,'ra-crate'+i,c[0]-0.7,c[0]+1.35,c[1]-0.7,c[1]+0.85); });
  L.funcNpc.forEach(function(f,i){ circ(cs,'ra-npc'+i,f.x,f.z,0.55); });
  circ(cs,'ra-npc-inn',-7.6,-2.2,0.55);
  L.owners.forEach(function(o,i){ circ(cs,'ra-owner'+i,o.x,o.z+o.dz,0.6); });
  L.benches.forEach(function(b,i){ rect(cs,'ra-bench'+i,b[0]-1.05,b[0]+1.05,b[1]-0.45,b[1]+0.45); });
  circ(cs,'ra-gate-s-l',-3.7,29.5,0.95); circ(cs,'ra-gate-s-r',3.7,29.5,0.95);
  circ(cs,'ra-gate-n-l',-3.7,-28,0.95);  circ(cs,'ra-gate-n-r',3.7,-28,0.95);
  circ(cs,'ra-gate-w-u',-28.6,-3.7,0.95);circ(cs,'ra-gate-w-d',-28.6,3.7,0.95);
  circ(cs,'ra-gate-e-u',28.6,-3.7,0.95); circ(cs,'ra-gate-e-d',28.6,3.7,0.95);
  return cs;
}
function tallRects(L){
  return colliders(L).filter(function(c){
    return c.rect && /ra-(house|inn|shop|stall|board|portal|tree)/.test(c.key); });
}

function folkUpdate(ctx){
  var R=ctx.R, tp=window.__TOWNPLUS__;
  if(!tp||!tp.folkRaw)return;
  var folk=tp.folkRaw()||[]; if(!folk.length)return;
  folk.forEach(function(f){
    if(f.route && f.__centralRoute!==99){
      f.__centralRoute=99;
      f.route = f.x<0 ? [[-7.55,6.0],[-7.55,15.5]] : [[10.2,14.5],[10.2,3.0]];
      f.ri=0; f.x=f.route[0][0]; f.z=f.route[0][1];
      f.tx=f.route[1][0]; f.tz=f.route[1][1]; f.wait=0;
    }
    if(!f.route && R.pointBlocked && (R.pointBlocked(f.tx,f.tz,0.55) ||
        (R.lineBlocked && Math.hypot(f.tx-f.x,f.tz-f.z)>1.2 && R.lineBlocked(f.x,f.z,f.tx,f.tz,0.55)) ||
        folk.some(function(o){return o!==f && Math.hypot(o.x-f.tx,o.z-f.tz)<1.7;}))){
      f.tx=f.x; f.tz=f.z; f.wait=Math.max(f.wait||0,0.6);
    }
  });
  function separate(){
    for(var pass=0;pass<6;pass++)
    for(var i=0;i<folk.length;i++)for(var j=i+1;j<folk.length;j++){
      var a=folk[i],b=folk[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
      if(d>=1.75)continue;
      if(d<0.01){dx=(i%2?1:-1);dz=0.3;d=Math.hypot(dx,dz);}
      var push=(1.75-d)/2,ux=dx/d,uz=dz/d;
      [[-ux,-uz],[-uz,ux],[uz,-ux]].some(function(t){
        var ax=a.x+t[0]*push,az=a.z+t[1]*push;
        if(!R.pointBlocked||!R.pointBlocked(ax,az,0.55)){a.x=ax;a.z=az;return true;}return false;});
      [[ux,uz],[uz,-ux],[-uz,ux]].some(function(t){
        var bx=b.x+t[0]*push,bz=b.z+t[1]*push;
        if(!R.pointBlocked||!R.pointBlocked(bx,bz,0.55)){b.x=bx;b.z=bz;return true;}return false;});
    }
  }
  separate();
  if(R.player&&R.player.pos)folk.forEach(function(f){
    var dx=f.x-R.player.pos.x,dz=f.z-R.player.pos.z,d=Math.hypot(dx,dz);
    if(d<1.3&&d>0.01){
      var nx=R.player.pos.x+dx/d*1.3,nz=R.player.pos.z+dz/d*1.3;
      if(!R.pointBlocked||!R.pointBlocked(nx,nz,0.55)){f.x=nx;f.z=nz;}
      else{ // 居民被擋推不開:推玩家,不穿身
        var px=f.x-dx/d*1.05,pz=f.z-dz/d*1.05;
        if(!R.pointBlocked||!R.pointBlocked(px,pz,0.5)){
          R.player.pos.x=px;R.player.pos.z=pz;
          if(R.player.sprite)R.player.sprite.position.copy(R.player.pos);
        }
      }
    }
  });
  folk.forEach(function(f){
    var hit=(R.resolveColliders&&R.pointBlocked)?R.pointBlocked(f.x,f.z,0.55):null;
    if(hit){
      var px=(f.__cpx===undefined?f.x:f.__cpx), pz=(f.__cpz===undefined?f.z+1:f.__cpz);
      var otx=f.tx,otz=f.tz;
      R.resolveColliders(f,0.55,null,px,pz);
      if(!f.route){
        var wp=null;
        if(hit.rect){
          var corners=[[hit.x0-1.1,hit.z0-1.1],[hit.x1+1.1,hit.z0-1.1],
                       [hit.x0-1.1,hit.z1+1.1],[hit.x1+1.1,hit.z1+1.1]],best=1e9;
          corners.forEach(function(cn){
            if(R.pointBlocked(cn[0],cn[1],0.55))return;
            if(R.lineBlocked&&R.lineBlocked(f.x,f.z,cn[0],cn[1],0.55))return;
            var cost=Math.hypot(cn[0]-f.x,cn[1]-f.z)+Math.hypot(cn[0]-otx,cn[1]-otz);
            if(cost<best){best=cost;wp=cn;}
          });
        }
        if(wp&&Math.hypot(wp[0]-f.x,wp[1]-f.z)>0.4){f.tx=wp[0];f.tz=wp[1];f.wait=0;}
        else{f.tx=f.x;f.tz=f.z;f.wait=Math.max(f.wait||0,0.5);}
      }
    }
    f.__cpx=f.x;f.__cpz=f.z;
    var now=Date.now();
    if(!f.__stuckT||Math.hypot(f.x-(f.__stuckX||0),f.z-(f.__stuckZ||0))>0.35){
      f.__stuckT=now;f.__stuckX=f.x;f.__stuckZ=f.z;
    }else if(now-f.__stuckT>2500&&Math.hypot(f.tx-f.x,f.tz-f.z)>1.2&&!(f.wait>0)){
      var exits=[[0,9.5],[-7.55,10],[10.2,8],[0,-10],[-3.4,14.6],[3.4,14.6]];
      for(var ei=0;ei<exits.length;ei++){
        var ex=exits[ei];
        if(R.pointBlocked&&R.pointBlocked(ex[0],ex[1],0.55))continue;
        if(R.lineBlocked&&R.lineBlocked(f.x,f.z,ex[0],ex[1],0.55))continue;
        f.tx=ex[0];f.tz=ex[1];break;
      }
      f.__stuckT=now;f.__stuckX=f.x;f.__stuckZ=f.z;
    }
  });
  separate();
}
function depthUpdate(ctx){
  var R=ctx.R;
  // 玩家/寵物深度測試（中央正確遮擋，不站屋頂）
  var sps=[];
  if(R.player&&R.player.sprite)sps.push(R.player.sprite);
  var pet=window.__PET__&&window.__PET__.sprite&&window.__PET__.sprite();
  if(pet)sps.push(pet);
  sps.forEach(function(sp){if(sp.material)sp.material.depthTest=true;});
  if(pet&&R.resolveColliders&&R.player)
    R.resolveColliders(pet.position,0.35,null,R.player.pos.x,R.player.pos.z);
  // 遮擋淡化：玩家在高物件北側時只淡該物件
  var b=C.part('buildings'), now=Date.now();
  if(b&&b.occluders&&R.player&&now-(depthUpdate._f||0)>120){
    depthUpdate._f=now;
    var px=R.player.pos.x,pz=R.player.pos.z;
    b.occluders().forEach(function(oc){
      var c=oc.rect;
      var danger=px>c.x0-0.4&&px<c.x1+0.4&&pz<c.z0+0.6&&pz>c.z0-4.6;
      var ms=Array.isArray(oc.mesh.material)?oc.mesh.material:[oc.mesh.material];
      ms.forEach(function(m){
        var want=danger?0.35:1; // v70.104 淡化不全透
        if(m.opacity!==want){m.opacity=want;m.transparent=danger;m.depthWrite=!danger;m.needsUpdate=true;}
      });
    });
  }
  // 出生/回城落點:每次進中央落在副本走廊/屋頂邊就改廣場東南(v70.104)
  if(R.player&&R.player.pos&&depthUpdate._zone!=='prontera'){
    depthUpdate._zone='prontera';
    var sx=R.player.pos.x,sz=R.player.pos.z;
    if(Math.abs(sx)<3.2&&sz>4.5&&sz<24){
      R.player.pos.x=ctx.layout.spawnSafe[0];R.player.pos.z=ctx.layout.spawnSafe[1];
      if(R.player.sprite)R.player.sprite.position.copy(R.player.pos);
    }
  }
  // 南門往返:目的地在副本門另一側時先走中央通道
  if(R.player&&R.player.moveTarget&&!R.player.goal&&!window.__FIX155_ROUTE__){ // v70.156 route期間不劫持路點
    var mt=R.player.moveTarget,pp=R.player.pos,pz2=ctx.layout.portal[1];
    if((pp.z<pz2-2&&mt.z>pz2+2)||(pp.z>pz2+2&&mt.z<pz2-2)){
      R.player.goal=mt.clone?mt.clone():{x:mt.x,z:mt.z};
      R.player.moveTarget={x:0,z:pz2+(mt.z>pp.z?3.2:-3.2)};
    }
  }
  // 出生/回城落點安全
  if(R.player&&R.pointBlocked&&R.resolveColliders&&
     R.pointBlocked(R.player.pos.x,R.player.pos.z,0.5)){
    R.resolveColliders(R.player.pos,0.5,null,R.player.pos.x,R.player.pos.z+3);
    if(R.pointBlocked(R.player.pos.x,R.player.pos.z,0.5)&&
       !window.__FIX155_ROUTE__&&!window.__FIX156_KB__){ // v70.156 移動意圖期間不打回出生/不清目的地,卡住由fix155重算/側移
      R.player.pos.x=ctx.layout.spawnSafe[0];R.player.pos.z=ctx.layout.spawnSafe[1];
      R.player.moveTarget=null;R.player.goal=null;
    }
    if(R.player.sprite)R.player.sprite.position.copy(R.player.pos);
  }
  if(now-(depthUpdate._sp||0)>1000){
    depthUpdate._sp=now;
    var sp=window.__SAVEPOINT__;
    if(sp&&sp.map==='prontera'&&((Math.abs(sp.x)<1.2&&sp.z>4.5&&sp.z<11)||
       (R.pointBlocked&&R.pointBlocked(sp.x,sp.z,0.5)))){
      sp.x=ctx.layout.spawnSafe[0];sp.z=ctx.layout.spawnSafe[1];
    }
  }
}
setInterval(function(){var R=window.__RO3__;if(!R||!R.ZONE||R.ZONE.id!=='prontera')depthUpdate._zone=null;},500); // v70.104 離城重置,回城再校落點
C.register('collision',{colliders:colliders,tallRects:tallRects,
  update:function(ctx){folkUpdate(ctx);depthUpdate(ctx);}});
})();
