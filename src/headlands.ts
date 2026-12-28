import * as T from "three";
import { stacks, edge } from "./ocean";

// Broken granite ridges with a dark tidal shelf. Each column shares its
// vertical fractures across ledges so the faces read as continuous strata.
export function headlands(grain: T.Texture) {
  let seed = 415;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  type P = [number, number, number];
  const coords: number[] = [];
  const connect = (a: P[], b: P[]) => {
    a.forEach((p, i) => {
      const j = (i + 1) % a.length;
      coords.push(...p, ...a[j], ...b[i], ...b[i], ...a[j], ...b[j]);
    });
  };
  function crag(x: number, z: number, w: number, d: number, h: number, n = 23) {
    const columns = Array.from({ length: n }, (_, i) => {
      const a = (2 * Math.PI * i) / n,
        r = 0.73 + rand() * 0.27;
      return [Math.cos(a) * r, Math.sin(a) * r, 0.75 + rand() * 0.25];
    });
    let last: P[] = [];
    const lean = rand() * 0.55 - 0.28;
    for (const [level, width] of [
      [-9, 1.06],
      [2, 1],
      [0.11 * h, 0.9],
      [0.26 * h, 0.91],
      [0.44 * h, 0.73],
      [0.63 * h, 0.65],
      [0.73 * h, 0.49],
      [0.97 * h, 0.32],
      [h, 0],
    ]) {
      const f = level / h;
      const rim = columns.map(([u, v, s]): P => {
        const scale = width * (0.92 + rand() * 0.14);
        return [
          x + w * (u * scale + f * lean),
          level * (width ? s : 1),
          z + d * v * scale,
        ];
      });
      if (last.length) connect(last, rim);
      last = rim;
    }
  }
  for (const [x, z, w, d, h] of stacks) {
    crag(x, z, w, d, h);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4,
        r = 0.48 + rand() * 0.34;
      crag(
        x + Math.cos(a) * w * r,
        z + Math.sin(a) * d * r,
        w * 0.31,
        d * 0.34,
        h * (0.14 + rand() * 0.65),
        8,
      );
    }
  }
  // The arch follows the opening between the two pillars, not a solid rock.
  let last: P[] = [];
  for (let i = -18; i <= 18; i++) {
    const k = i / 18,
      x = k * 145;
    const bottom = 49 - 48 * k * k + rand() * 5,
      top = 75 - 10 * k + rand() * 9 + 4 * Math.cos(k * 10);
    const ring = Array.from({ length: 14 }, (_, j): P => {
      const a = (j * Math.PI) / 7,
        y = (1 + Math.sin(a)) * 0.5;
      return [
        x + rand() * 3,
        bottom + (top - bottom) * y,
        -244 + Math.cos(a) * (20 + rand() * 9 + 8 * k * k),
      ];
    });
    if (last.length) connect(last, ring);
    last = ring;
  }
  for (let j = 0; j < 56; j++) {
    const angle = 1.35 + j * 0.066,
      r = edge + 58 + rand() * 57;
    crag(
      r * Math.cos(angle),
      r * Math.sin(angle),
      105,
      98,
      52 + rand() * 182,
      14,
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  geo.computeVertexNormals();
  const mat = new T.ShaderMaterial({
    uniforms: { grain: { value: grain } },
    side: T.DoubleSide,
    vertexShader: `varying vec3 p,n;
  void main(){p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p,n;uniform sampler2D grain;
  void main(){
    vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
    vec2 uv=vec2(p.x+.61*p.z,p.y-.19*p.x+.13*p.z);
    float warp=texture2D(grain,uv*.00018).r;
    uv.y+=warp*3.;
    float b=texture2D(grain,uv*vec2(.00024,.0012)).g;
    float seam=texture2D(grain,uv*vec2(.0016,.00024)).r;
    float fines=texture2D(grain,uv*.009).b;
    float strata=texture2D(grain,uv*vec2(.0018,.015)).r;
    vec3 rock=mix(vec3(.49,.285,.18),vec3(1.,.81,.56),.5*warp+.42*b+.18*strata);
    float light=max(0.,dot(N,normalize(vec3(.54,.68,.52))));
    float tide=smoothstep(2.,7.,p.y+3.*warp);
    rock*=mix(vec3(.48,.52,.62),vec3(1.1,1.05,.97),light);
    rock*=.63+.32*seam+.2*fines+.13*strata;
    rock*=.58+.42*tide;
    rock+=vec3(.2,.17,.13)*smoothstep(.82,.99,N.y);
    float dist=distance(p,cameraPosition);
    gl_FragColor=vec4(mix(rock,vec3(.79,.84,.91),1.-exp(-.0000025*dist*dist)),1.);
  }`,
  });
  return new T.Mesh(geo, mat);
}
