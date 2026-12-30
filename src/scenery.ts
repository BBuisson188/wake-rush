import * as T from "three";
import { Batch } from "./models";
import { channel, riverEnd, dunes, spit } from "./waters";
type Point = [number, number, number];
function sequence(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

export function capeShore() {
  const land = new Batch(),
    rand = sequence(451);
  function scrub(x: number, z: number, y: number, size: number) {
    const ring = land.ring(x, y + size * 0.3, z, size, size * 0.76, 6);
    land.join(
      0x3e5a2e,
      land.ring(x, y - size * 0.36, z, size * 0.7, size * 0.56, 6),
      ring,
    );
    land.join(
      rand() > 0.5 ? 0x749147 : 0x9caa57,
      ring,
      land.ring(x, y + size * 0.86, z, 0.32 * size, 0.3 * size, 6),
    );
  }
  function pine(x: number, z: number, y: number) {
    const h = 8 + rand() * 13;
    land.join(
      0x634630,
      land.ring(x, y, z, 0.45, 0.45, 5),
      land.ring(x + 1, y + h, z, 0.24, 0.24, 5),
    );
    for (let j = 0; j < 3; j++)
      scrub(x + rand() * 4 - 1, z + rand() * 4 - 2, y + h - j * 2, h * 0.29);
  }
  for (const [a, b, w, d] of dunes) {
    let row = land.ring(a, -6, b, w + 6, d + 6, 48);
    for (const [f, y, color] of [
      [1, 1, 0xe8cea5],
      [0.87, 5, 0xfff5de],
      [0.73, 8, 0xd6cb8c],
      [0.55, 10, 0x97a151],
      [0, 11, 0x718139],
    ]) {
      const next = land.ring(a, y, b, w * f, d * f, 48);
      next.forEach((v) => (v[1] += rand() * 2));
      land.join(color, row, next);
      row = next;
    }
    for (let j = 0; j < 42; j++) {
      const u = j * 2.4,
        r = rand() * 0.5 + 0.27;
      pine(a + w * r * Math.sin(u), b + d * r * Math.cos(u), 6);
    }
  }
  let prev: Point[] = [];
  const bands = [
    [-1.05, -5, 0],
    [-1, 1, 0xd8b486],
    [-0.87, 4, 0xfff6de],
    [-0.56, 7, 0xfff8e5],
    [-0.31, 8, 0xcad078],
    [0.19, 9, 0x97a850],
    [0.56, 6, 0xd9cd87],
    [0.91, 3, 0xfff1db],
    [1, 1, 0xeed8b0],
    [1.05, -5, 0xd5b08b],
  ];
  for (let j = 0; j <= 120; j++) {
    const z = (j * 788) / 120 - 394,
      { x, width } = spit(z);
    const row = bands.map(([u, h]): Point => [
      x + u * width,
      h < 0 ? h : (h + rand() * 3) * Math.min(1, width / 50),
      z,
    ]);
    if (prev.length)
      for (let i = 1; i < row.length; i++)
        land.quad(bands[i][2], row[i - 1], row[i], prev[i], prev[i - 1]);
    prev = row;
    if (width > 28) {
      for (let k = 0; k < 3; k++)
        scrub(x + (rand() - 0.5) * width, z, 6, rand() * 5 + 3);
      if (rand() < 0.52) pine(x + width * (rand() - 0.5) * 0.48, z, 6);
    }
  }
  // Beach range tower beside the bay approach.
  const { x } = spit(318);
  for (const side of [-1, 1])
    for (const depth of [-1, 1])
      land.box(0x5b4838, x + side * 3.4, 19, 318 + depth * 3.4, 0.64, 28, 0.64);
  for (let i = 0; i < 3; i++)
    land.box(0x544a44, x, 16 + i * 8, 318, 8, 0.65, 8);
  land.box(0xf7f4df, x + 4, 28, 318, 0.5, 11, 7);
  land.box(0xe43b22, x + 4.3, 28, 318, 0.25, 11, 3);
  land.box(0xfaf0c6, x, 34, 318, 2, 3, 2);
  return land.mesh();
}

// Build both banks in short chunks. Distant bends are frustum-culled.
export function sandstone(grain: T.Texture) {
  const group = new T.Group(),
    rand = sequence(845);
  const material = new T.ShaderMaterial({
    uniforms: { grain: { value: grain } },
    side: T.DoubleSide,
    vertexShader: `varying vec3 p,n;
    void main(){p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D grain; varying vec3 p,n;
    void main(){
      vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
      float u=.7*p.x+.59*p.z;
      float vein=texture2D(grain,vec2(u,p.y)*.00016).g;
      float y=p.y+4.*sin(u*.019)+1.45*vein;
      vec2 uv=vec2(u,y);
      float bed=texture2D(grain,uv*vec2(.00016,.0014)).r;
      float grit=texture2D(grain,uv*vec2(.005,.021)).r;
      float crack=texture2D(grain,uv*vec2(.002,.00021)).b;
      float strata=sin(y*.69+vein)*.04+.13*smoothstep(.79,.95,sin(y*.28));
      vec3 c=mix(vec3(.55,.20,.116),vec3(.99,.58,.32),bed*.85+strata);
      c+=vec3(.12,.13,.11)*(1.-smoothstep(4.,8.,p.y));
      float direct=dot(N,normalize(vec3(-.64,.52,.56)));
      float shade=smoothstep(-.05,.38,direct)*smoothstep(-.05,.5,.29+.32*sin(u*.042)+p.y*.007);
      c*=mix(vec3(.58,.56,.72),vec3(1.17,1.13,1.02),shade);
      c*=.61+.24*grit+.33*crack+.21*vein;
      c*=.6+.4*smoothstep(.1,2.,p.y);
      float d=distance(cameraPosition,p);
      gl_FragColor=vec4(mix(c,vec3(.88,.77,.68),1.-exp(-.000004*d*d)),1.);
    }`,
  });
  for (const side of [-1, 1]) {
    let last: Point[] = [],
      coords: number[] = [];
    const end = riverEnd + 740;
    for (let station = -740; station <= end; station += 10) {
      const z = -station,
        { x, width } = channel(z);
      const ridge =
        115 +
        42 * Math.sin(0.014 * z + side) +
        rand() * 16 +
        36 * Math.cos(0.031 * z);
      // Continue the channel around bends beyond the playable boundaries.
      const bend = Math.max(0, station - riverEnd - 200, -station - 200);
      const foot =
        x +
        side * width +
        Math.sin((Math.min(1, bend / 400) * Math.PI) / 2) ** 2 * 420;
      const fissure = rand() * 8 + Math.sin(0.043 * z) * 7;
      const row = [
        [0, -7],
        [0, 3],
        [6, 9],
        [9, 12],
        [10, 23],
        [16, 26],
        [18, 38],
        [26, 42],
        [27, 62],
        [42, 67],
        [52, 83],
        [64, 89],
        [66, 100],
        [120, 101],
        [183, 146],
        [200, 190],
        [229, 196],
      ].map(([setback, h], i): Point => {
        const y = i < 2 ? h : h * ridge * 0.01;
        const dx =
          i < 2
            ? rand() * Math.min(1.8, Math.max(0, width - 26))
            : Math.max(1, setback + fissure + rand() * 4);
        return [foot + side * dx, y, z];
      });
      if (last.length)
        for (let j = 1; j < row.length; j++)
          coords.push(
            ...last[j - 1],
            ...row[j - 1],
            ...row[j],
            ...last[j - 1],
            ...row[j],
            ...last[j],
          );
      last = row;
      if (station % 500 === 0 || station === end) {
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
        geo.computeVertexNormals();
        group.add(new T.Mesh(geo, material));
        coords = [];
      }
    }
  }
  return group;
}
