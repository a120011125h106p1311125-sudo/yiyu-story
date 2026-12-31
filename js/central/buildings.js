/* CENTRAL v70.269 建築層全部重新生成,舊素材不用。 */
(function(){'use strict';var C=window.__CENTRAL__;if(!C||C.part('buildings'))return;
var MATS={};
function spr(g,file,x,z,w,h){
 if(!MATS[file])MATS[file]=new THREE.SpriteMaterial({map:C.tex('assets/map/routea/'+file),transparent:true,depthTest:true,depthWrite:true,alphaTest:0.35});
 var s=new THREE.Sprite(MATS[file]);
 s.scale.set(w,h,1);s.center.set(0.5,0.06);s.position.set(x,0,z);
 s.renderOrder=100+z;g.add(s);return s;
}
function build(g,ctx){
 var L=ctx.layout;
 L.houses.forEach(function(hs,i){
   spr(g,i%2?'central269_house_terra.webp':'central269_house_blue.webp',hs[0],hs[1],12,12.5);
 });
 spr(g,'central269_fountain.webp',L.fountain[0],L.fountain[1],9.5,9.5);
 L.stalls.forEach(function(s){spr(g,'central269_stall.webp',s[0],s[1],4.6,5);});
 spr(g,'central269_stall.webp',L.inn[0],L.inn[1],5,5.4);
 spr(g,'central269_stall.webp',L.shop[0],L.shop[1],5,5.4);
 L.trees.forEach(function(t){spr(g,'central269_tree.webp',t[0],t[1],3.2*t[2],5.4*t[2]);});
 L.lamps.forEach(function(l){spr(g,'central269_lamp.webp',l[0],l[1],2.4,4.8);});
}
C.register('buildings',{build:build,occluders:function(){return[];}});
})();
