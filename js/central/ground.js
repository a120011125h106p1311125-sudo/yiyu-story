/* CENTRAL GROUND v70.267 毛毛接手整個重做:舊中央地面(shader混色+平鋪磚草)整個砍掉,
   素材保留不刪。改一張整圖地面 central_full267(母檔 media-generation-...739 保留),
   單平面單貼圖,無第二層、無平鋪、無接縫。後面地圖照此模板:一張整圖一層地面。 */
(function () {
'use strict';
var C = window.__CENTRAL__; if (!C || C.part('ground')) return;
function build(g, ctx) {
  var tex = C.tex('assets/map/routea/central_full267.webp');
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(46, 46),
    new THREE.MeshLambertMaterial({ map: tex }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0.03, 1.5);
  ground.renderOrder = 2;
  var base = new THREE.Mesh(new THREE.PlaneGeometry(190, 190),
    new THREE.MeshLambertMaterial({ color: 0x5d8a48 }));
  base.rotation.x = -Math.PI / 2; base.position.set(0, 0.01, 1.5);
  base.renderOrder = 1; base.frustumCulled = false; g.add(base); ground.frustumCulled = false; g.add(ground);
}
C.register('ground', { build: build });
})();
