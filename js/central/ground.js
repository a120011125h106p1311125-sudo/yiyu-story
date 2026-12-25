/* CENTRAL GROUND v70.106 中央地圖（獨立模組：只管地面，壞了只修這檔）
   v70.106 修廣場東側石紋重影：雙尺度疊圖權重 0.38 固定造成兩層石紋半透明重疊，改噪聲變化 0.10~0.30；tile/brick 石石交界混色帶 3m→1.5m，縮小雙石紋重疊區。
   v70.105 根治直線接縫：舊做法逐格分材質＋不同高度，材質交界必然是
   軸向直線＋高低落差線。改單一平面＋shader 以平滑距離場混三種材質，
   邊界加噪聲擾動、混色寬約 3m，不存在格線/直邊/落差；貼圖雙尺度
   旋轉採樣破重複鏡像線。HQ 母檔保留，只用無縫衍生圖。 */
(function () {
'use strict';
var C = window.__CENTRAL__; if (!C || C.part('ground')) return;
var BASE = 'assets/map/routea/';
function build(g, ctx) {
  var L = ctx.layout;
  var tile = C.tex(BASE + 'tile_s_seamless.webp');
  var brick = C.tex(BASE + 'brick_s_seamless.webp');
  var grass = C.tex(BASE + 'grass_s_seamless.webp');
  [tile, brick, grass].forEach(function (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; });

  var base = new THREE.Mesh(new THREE.BoxGeometry(64.4, 0.18, 65.4),
    new THREE.MeshLambertMaterial({ color: 0x6b5f4c }));
  base.position.set(0, -0.12, 1.5); g.add(base);

  /* 房子石板墊：距離場逐棟取 min（佈置表唯讀，只讀座標） */
  var pads = L.houses.map(function (h) {
    var w = (Math.abs(Math.sin(h[2])) > 0.5 ? h[4] : h[3]) / 2 + 1.1;
    var d = (Math.abs(Math.sin(h[2])) > 0.5 ? h[3] : h[4]) / 2 + 1.1;
    return 'dTile=min(dTile,rectSdf(p,vec2(' + h[0].toFixed(2) + ',' + h[1].toFixed(2) +
      '),vec2(' + w.toFixed(2) + ',' + d.toFixed(2) + ')));';
  }).join('\n');

  var mat = new THREE.MeshLambertMaterial({ map: tile, color: 0xffffff });
  mat.onBeforeCompile = function (sh) {
    sh.uniforms.uTile = { value: tile };
    sh.uniforms.uBrick = { value: brick };
    sh.uniforms.uGrass = { value: grass };
    sh.vertexShader = 'varying vec2 vGW;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vGW = vec2(position.x, 1.5 - position.y);');
    sh.fragmentShader = ('varying vec2 vGW;\n' +
      'uniform sampler2D uTile; uniform sampler2D uBrick; uniform sampler2D uGrass;\n' +
      'float gHash(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }\n' +
      'float gNoise(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.0-2.0*f);\n' +
      ' return mix(mix(gHash(i),gHash(i+vec2(1,0)),f.x),mix(gHash(i+vec2(0,1)),gHash(i+vec2(1,1)),f.x),f.y); }\n' +
      'float rectSdf(vec2 p,vec2 c,vec2 h){ vec2 d=abs(p-c)-h; return length(max(d,0.0))+min(max(d.x,d.y),0.0); }\n' +
      'vec3 dualTex(sampler2D t,vec2 p,float span){\n' +
      ' vec3 a=texture2D(t,p/span).rgb;\n' +
      ' vec3 b=texture2D(t,vec2(-p.y,p.x)/(span*1.37)+0.37).rgb;\n' +
      ' return mix(a,b,0.10+gNoise(p*0.23+5.0)*0.20); }\n') +
      sh.fragmentShader.replace('#include <map_fragment>', [
        'vec2 p = vGW;',
        'float n1 = gNoise(p*0.32) * 0.65 + gNoise(p*0.09+7.0) * 0.35;',
        'float n2 = gNoise(p*0.41+13.0) * 0.65 + gNoise(p*0.11+3.0) * 0.35;',
        'float dTile = rectSdf(p, vec2(0.0,2.0), vec2(17.5,21.5));',
        pads,
        'float dBrick = min(min(abs(p.x), abs(p.y)) - 3.4,',
        '                   abs(length(p - vec2(0.0,1.0)) - 5.2) - 1.15);',
        'float tileM = 1.0 - smoothstep(-1.7, 1.7, dTile + (n1 - 0.5) * 2.6);',
        'float brickM = 1.0 - smoothstep(-0.75, 0.75, dBrick + (n2 - 0.5) * 1.6);',
        'vec3 gCol = dualTex(uGrass, p, 7.6) * vec3(0.64,0.73,0.55);',
        'vec3 tCol = dualTex(uTile, p, 6.2) * vec3(0.90,0.85,0.74);',
        'vec3 bCol = dualTex(uBrick, p, 6.2) * vec3(0.69,0.56,0.45);',
        'vec3 groundCol = mix(gCol, tCol, tileM);',
        'groundCol = mix(groundCol, bCol, brickM);',
        'groundCol *= 0.92 + gNoise(p*0.14+21.0) * 0.14;',
        'diffuseColor.rgb *= groundCol;'
      ].join('\n'));
  };
  mat.customProgramCacheKey = function () { return 'central-ground-106'; };

  var ground = new THREE.Mesh(new THREE.PlaneGeometry(64.4, 65.4), mat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0.03, 1.5); /* 全區同一高度，無落差線 */
  ground.renderOrder = 1; ground.frustumCulled = false; g.add(ground);

  var stone = C.tex(BASE + 'stone_hq.webp');
  function ring(r0, r1, color) {
    var m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 56),
      new THREE.MeshLambertMaterial({ color: color }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, 0.055, 1); m.renderOrder = 3; g.add(m);
  }
  ring(6.35, 6.62, 0x8a7a5c); ring(7.6, 7.78, 0xa08a66);
  for (var a = 0; a < 8; a++) {
    var ang = a * Math.PI / 4 + Math.PI / 8;
    var bar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 1.5),
      new THREE.MeshLambertMaterial({ map: stone, color: 0x9c8f78 }));
    bar.position.set(Math.sin(ang) * 7.05, 0.05, 1 + Math.cos(ang) * 7.05);
    bar.rotation.y = ang; bar.renderOrder = 3; g.add(bar);
  }
}
C.register('ground', { build: build });
})();
