import * as T from "three";
import { palette, numberFor } from "./fleet";

// One atlas for the entire fleet. Red is the paint mask, other channels
// carry the baked trim, pinstripes, glass and vents.
function livery(number: number, model: number, small: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = small ? 512 : 1024;
  const c = canvas.getContext("2d")!;
  if (small) c.scale(0.5, 0.5);
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const black = "#101014",
    paint = "#ff0000";
  rect(0, 0, 1024, 1024, paint);
  function digits(x: number, y: number, size: number) {
    c.font = "italic 1000 " + size + "px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineWidth = size * 0.1;
    c.strokeStyle = black;
    c.strokeText(String(number), x, y);
    c.fillStyle = "white";
    c.fillText(String(number), x, y);
  }
  // Opposing side panels have independent lettering.
  for (let i = 0; i < 2; i++) {
    c.save();
    c.translate(i * 1024, i * 216);
    c.scale(i ? -1 : 1, 1);
    const fill = (path: string, color: string) => {
      c.fillStyle = color;
      c.fill(new Path2D(path));
    };
    rect(0, 168, 1024, 46, black);
    fill("M0 30 Q480 63 1024 156 L1024 175 Q570 96 0 30", black);
    fill("M0 35 Q450 64 1024 165 Q710 156 0 35", black);
    fill("M340 72 Q590 105 806 139 L756 143 Z", "white");
    rect(0, 19, 1024, 12, "#121219");
    rect(0, 19, 1024, 3, "#fafaff");
    rect(0, 150, 1024, 3, "#320a0f");
    rect(972, 48, 52, 32, black);
    for (let k = 0; k < 4; k++) rect(977, 50 + 7 * k, 46, 2, "#7b8084");
    for (let k = 0; k < 18; k++) rect(34 + 54 * k, 22, 2, 3, "#23262c");
    if (model === 1) {
      fill(
        "M0 150 L427 59 L550 0 H1024 L790 39 L568 139 L472 145 L644 39 L431 151 Z",
        "#fbfbfb",
      );
      fill("M300 151 L570 51 L749 24 L513 149 Z", black);
      rect(0, 170, 1024, 43, "#bdbfc0");
    }
    if (model === 2) {
      rect(0, 0, 1024, 216, paint);
      fill("M123 158 Q820 39 1014 125 L808 162 Q684 90 123 158", black);
    }
    c.restore();
    digits(i ? 200 : 824, 109 + i * 216, 101);
  }
  // Overhead deck panel, running bow to transom.
  rect(0, 435, 1024, 352, paint);
  for (const sign of [1, -1]) {
    c.save();
    c.translate(512, 611);
    c.scale(1, sign);
    c.fillStyle = "#f8f9ff";
    c.fill(new Path2D("M-500 24 Q-180 128 512 91 L512 138 Q-300 174 -500 24"));
    c.fillStyle = black;
    c.fill(new Path2D("M-483 0 L-250 58 L-119 56 L-119 0"));
    rect(278, 0, 181, 66, black);
    for (let j = 0; j < 14; j++) rect(338 + 9 * j, 0, 3, 61, "#363941");
    rect(298, 0, 2, 86, "#242736");
    rect(85, 85, 309, 2, "#7c151a");
    rect(62, 136, 392, 1.5, "#e2e6ea");
    c.restore();
  }
  c.save();
  c.translate(226, 611);
  c.transform(0, 1, 1, 0, 0, 0);
  digits(0, 0, 90);
  c.restore();
  if (model === 1) {
    rect(0, 435, 1024, 348, "#f5f6f7");
    for (const y of [475, 730]) {
      rect(48, y, 925, 13, paint);
      rect(714, y - 22, 165, 24, black);
      for (let i = 0; i < 9; i++) rect(723 + i * 18, y - 19, 4, 18, "#6a727d");
    }
    c.save();
    c.translate(129, 611);
    c.transform(0, 1, 1, 0, 0, 0);
    digits(0, 0, 108);
    c.restore();
  }
  // Canopy UV mapped from port to starboard.
  rect(0, 792, 1024, 159, "#0b1018");
  c.fillStyle = paint;
  c.fill(
    new Path2D(
      "M267 790 L409 821 Q502 836 570 826 L866 790 L918 790 L683 834 L686 907 L918 950 L868 950 L570 916 Q502 906 409 921 L267 950 L236 950 Q421 871 236 790 Z",
    ),
  );
  for (const i of [0, 1]) {
    c.save();
    c.translate(0, i ? 1740 : 0);
    c.scale(1, i ? -1 : 1);
    c.fillStyle = "#070a0f";
    c.fill(
      new Path2D("M315 796 Q438 827 568 826 L831 796 L770 793 L385 793 Z"),
    );
    c.strokeStyle = "#807878";
    c.lineWidth = 2;
    c.stroke(
      new Path2D("M320 796 Q440 830 568 825 L831 796 M670 834 L671 873"),
    );
    rect(755, 841, 129, 1, "#848482");
    c.restore();
  }
  if (model === 2) {
    rect(0, 792, 1024, 158, paint);
    rect(170, 797, 272, 147, "#080d16");
    rect(181, 798, 2, 146, "#b4bacc");
    for (const y of [800, 907]) {
      c.save();
      c.translate(y === 800 ? 723 : 721, y + 18);
      c.scale(1, 0.34);
      c.fillStyle = "#fffff7";
      c.fillRect(-112, -42, 224, 86);
      c.fillStyle = black;
      c.font = "italic 1000 112px Arial";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.scale(y === 907 ? -1 : 1, y === 907 ? 1 : -1);
      c.fillText(String(number), 0, 3);
      c.restore();
    }
  }
  rect(0, 957, 1024, 67, "#090a0f");
  rect(260, 957, 155, 67, "#858e98");
  rect(460, 957, 145, 67, "#30343d");
  rect(675, 957, 100, 67, paint);
  rect(837, 960, 124, 60, "#020306");
  for (let i = 0; i < 10; i++) rect(838, 964 + i * 5.5, 122, 1.6, "#384048");
  const edge = c.createLinearGradient(0, 957, 0, 1024);
  edge.addColorStop(0, "#151719");
  edge.addColorStop(0.35, "#dce8fa");
  edge.addColorStop(0.49, "#545668");
  edge.addColorStop(0.63, "#fafafa");
  edge.addColorStop(1, "#202124");
  c.fillStyle = edge;
  c.fillRect(160, 957, 52, 67);

  // Two-tone top strakes with an inlaid pinstripe.
  rect(750, 957, 75, 67, paint);
  rect(806, 957, 5, 67, black);
  rect(811, 957, 3, 67, "#aaaeb2");
  const t = new T.CanvasTexture(canvas);
  t.flipY = false;
  t.anisotropy = 4;
  return t;
}

type Vertex = [number, number, number, number, number];
function shell(model: number) {
  const xyz: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  // Parametric strips share normals within each curved surface, split at chines.
  function grid(n: number, m: number, fn: (u: number, v: number) => Vertex) {
    const start = xyz.length / 3;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [x, y, z, a, b] = fn(i / n, j / m);
        xyz.push(x, y, z);
        uv.push(a / 1024, b / 1024);
        if (i * j) {
          const h = start + j * (n + 1) + i;
          index.push(h - n - 2, h - 1, h, h, h - n - 1, h - n - 2);
        }
      }
  }
  const width = (u: number) =>
    0.023 + 1.35 * (1 - (1 - u) ** 3.6) - 0.13 * u ** 5;
  const seam = (u: number) => 0.99 - 0.2 * u + 0.045 * Math.sin(5 * u);
  const z = (u: number) => 8.7 * u - 5.35;
  const deck = (u: number, v: number) =>
    seam(u) + 0.18 * Math.sqrt(Math.max(0, 1 - v * v));
  if (model === 0) {
    for (const sign of [-1, 1]) {
      grid(40, 16, (u, v) => [
        sign *
          width(u) *
          (1 -
            0.155 * v * v +
            0.014 * Math.sin(v * 7) +
            0.013 * Math.sin(v * 16)),
        seam(u) - Math.min(1, u * 6 + 0.035) * 0.86 * v,
        z(u) - 0.36 * v * v * u,
        sign < 0 ? 1016 * u + 4 : 1020 - 1016 * u,
        (sign < 0 ? 0 : 216) + 6 + 198 * v,
      ]);
      // Stainless rub rail and recessed hatch pulls.
      grid(40, 5, (u, v) => [
        sign * (width(u) + 0.012 + 0.018 * Math.sin(v * Math.PI)),
        seam(u) + 0.023 - 0.052 * v,
        z(u),
        183,
        960 + 60 * v,
      ]);
      for (const a of [0.38, 0.76, 0.935]) {
        grid(5, 8, (u, v) => {
          const k = a + u * 0.033;
          return [
            sign * width(k) * 0.873 + 0.046 * Math.cos(v * Math.PI * 2),
            deck(k, 0.873) + 0.019 + 0.028 * Math.sin(v * Math.PI * 2),
            z(k),
            181,
            963 + 57 * v,
          ];
        });
      }
      grid(34, 4, (u, v) => [
        sign * width(u) * 0.833 * (1 - v),
        seam(u) - Math.min(1, u * 6 + 0.035) * (0.86 + 0.54 * v),
        z(u) - 0.36 * u,
        60,
        995,
      ]);
    }
    grid(34, 20, (u, v) => [
      width(u) * Math.sin(Math.PI * (v - 0.5)),
      deck(u, Math.sin(Math.PI * (v - 0.5))),
      z(u),
      4 + 1016 * u,
      444 + 334 * v,
    ]);
    grid(22, 4, (u, v) => {
      const across = Math.sin((u - 0.5) * Math.PI);
      return [
        across * width(1),
        (1 - v) * seam(1) + v * deck(1, across),
        z(1),
        716,
        989,
      ];
    });
    grid(14, 16, (u, v) => [
      (2 * u - 1) *
        width(1) *
        (1 -
          0.155 * v * v +
          0.014 * Math.sin(v * 7) +
          0.013 * Math.sin(v * 16)),
      seam(1) - 0.86 * v,
      z(1) - 0.36 * v * v,
      80,
      982,
    ]);
    // Smooth windscreen and roofline, raked down at the rear.
    grid(38, 24, (u, v) => {
      const f = Math.sin(Math.PI * u),
        w = Math.sin((v - 0.5) * Math.PI);
      const along = 0.35 + 0.59 * u,
        span = (0.56 + 0.22 * f) * w;
      return [
        width(along) * span,
        deck(along, span) -
          0.014 +
          f ** 1.38 * (0.019 + 0.54 * Math.cos((v - 0.5) * Math.PI) ** 0.78),
        z(along),
        5 + 1014 * u,
        796 + 150 * v,
      ];
    });
  } else {
    const sprint = model === 2;
    const gap = sprint ? 0.92 : 1.25;
    const rail = (u: number) =>
      gap * (0.82 + 0.18 * Math.sin(u * Math.PI * 0.86));
    const span = (u: number) =>
      (sprint ? 0.57 : 0.61) * (0.018 + 0.982 * (1 - (1 - u) ** 3.4));
    const ridge = (u: number) => (sprint ? 0.73 - 0.21 * u : 0.92 - 0.14 * u);
    for (const side of [-1, 1]) {
      // Twin independent sponsons surround a clear tunnel.
      grid(30, 12, (u, v) => {
        const w = Math.sin((v - 0.5) * Math.PI);
        const edge = Math.cos((v - 0.5) * Math.PI);
        return [
          side * (rail(u) + span(u) * w),
          ridge(u) + span(u) * edge * 0.44,
          z(u),
          754 + v * 66,
          989,
        ];
      });
      for (const edge of [-1, 1]) {
        grid(30, 8, (u, v) => [
          side * (rail(u) + edge * span(u) * (1 - 0.43 * v * v)),
          ridge(u) - span(u) * v * (sprint ? 1.15 : 1.44),
          z(u) - 0.19 * v,
          side < 0 ? 8 + u * 1008 : 1016 - u * 1008,
          (side < 0 ? 0 : 216) + 5 + 200 * v,
        ]);
        grid(20, 2, (u, v) => [
          side * (rail(u) + edge * span(u) * 0.57 * (1 - v)),
          ridge(u) - span(u) * ((sprint ? 1.15 : 1.44) + 0.56 * v),
          z(u) - 0.19,
          sprint ? 63 : 310,
          982,
        ]);
      }
      grid(12, 2, (u, v) => [
        side * (rail(1) + span(1) * Math.sin((u - 0.5) * Math.PI)),
        ridge(1) + span(1) * Math.cos((u - 0.5) * Math.PI) * 0.44 * v,
        z(1),
        710,
        989,
      ]);
      grid(12, 8, (u, v) => [
        side * (rail(1) + span(1) * (2 * u - 1) * (1 - 0.43 * v * v)),
        ridge(1) - span(1) * v * (sprint ? 1.15 : 1.44),
        z(1) - 0.19 * v,
        sprint ? 710 : 318,
        989,
      ]);
      grid(16, 1, (u, v) => [
        side * rail(0.858) + v * 0.09 * Math.sin(u * Math.PI * 2),
        ridge(0.858) + span(0.858) * 0.45,
        2.115 + v * 0.11 * Math.cos(u * Math.PI * 2),
        180,
        961 + v * 57,
      ]);
    }
    const start = sprint ? -3.16 : -3.68;
    const base = sprint ? 0.53 : 0.85;
    const center = (u: number, v: number) =>
      start + (3.3 - start) * u + 0.64 * (1 - v * v) * (1 - u) ** 4;
    grid(30, 16, (u, v) => [
      (v * 2 - 1) * gap,
      base + 0.16 * Math.sin(Math.PI * v),
      center(u, v * 2 - 1),
      5 + u * 1014,
      sprint ? 690 : 444 + v * 333,
    ]);
    grid(12, 5, (u, v) => [
      (u * 2 - 1) * gap,
      base + 0.16 * Math.sin(Math.PI * u) - v * 0.26,
      center(0, u * 2 - 1) + 0.14 * v,
      sprint ? 708 : 310,
      989,
    ]);
    grid(10, 2, (u, v) => [
      (u * 2 - 1) * gap,
      base + 0.16 * Math.sin(Math.PI * u) - v * 0.4,
      3.3,
      50,
      989,
    ]);
    grid(34, 24, (u, v) => {
      const arch = Math.cos((v - 0.5) * Math.PI);
      const width = sprint ? 0.55 : 0.89;
      const length = sprint ? 5.98 : 5.14;
      const along = sprint
        ? Math.min(1, u * 2.4) ** 1.44
        : Math.sin(Math.PI * u) ** 0.89;
      const h = sprint ? (1.12 - 0.22 * u) * along : 0.63 * along;
      const x = width * Math.sin((v - 0.5) * Math.PI) * (0.69 + 0.31 * along);
      return [
        x,
        base +
          0.15 * Math.cos((x / gap) * 1.57) -
          0.01 +
          h * arch ** (sprint ? 0.39 : 0.84),
        3.15 - (1 - u) * length,
        5 + 1014 * u,
        796 + 150 * v,
      ];
    });
    if (sprint) {
      grid(24, 5, (u, v) => {
        const x = 0.55 * Math.sin((u - 0.5) * Math.PI);
        return [
          x,
          base +
            0.15 * Math.cos((x / gap) * 1.57) -
            0.01 +
            0.9 * Math.cos((u - 0.5) * Math.PI) ** 0.39 * v,
          3.15,
          62,
          990,
        ];
      });
      for (const side of [-1, 1]) {
        grid(12, 2, (u, v) => [
          side * (0.48 + v * 0.3),
          1.03 + v * 0.19 + 0.018 * Math.sin(u * 6.28),
          -0.68 + 0.018 * Math.cos(u * 6.28),
          162,
          985,
        ]);
        grid(16, 3, (u, v) => [
          side * 0.78 + v * 0.115 * Math.sin(u * 6.28),
          1.22 + v * 0.12 * Math.cos(u * 6.28),
          -0.68 - 0.04 * v,
          62,
          980,
        ]);
      }
    }
  }
  function motor(x: number) {
    const curve = (v: number) => Math.sign(v) * Math.abs(v) ** 0.56;
    // Bevelled cowl with recessed intakes and a silver lower unit.
    const sections = [
      [0.08, 0.16, 0.25],
      [0.32, 0.23, 0.37],
      [0.46, 0.34, 0.44],
      [0.57, 0.365, 0.45],
      [0.595, 0.35, 0.43],
      [0.61, 0.375, 0.46],
      [0.95, 0.413, 0.5],
      [1.22, 0.425, 0.52],
      [1.37, 0.412, 0.5],
      [1.5, 0.372, 0.43],
      [1.59, 0.31, 0.32],
      [1.615, 0.255, 0.26],
      [1.641, 0.01, 0.01],
    ];
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1],
        b = sections[i];
      grid(24, 1, (u, v) => {
        const [h, w, d] = v ? b : a;
        return [
          x + w * curve(Math.sin(u * 2 * Math.PI)),
          h,
          3.91 + d * curve(Math.cos(u * 2 * Math.PI)) - 0.075 * h,
          i === 2 ? 310 : i === 5 ? 185 : 62,
          962 + v * 55,
        ];
      });
    }
    // Intake bevels, lower facia and vertical trim.
    grid(8, 6, (u, v) => [
      x + (u - 0.5) * (0.35 + 0.12 * v),
      0.79 + 0.49 * v,
      4.36 - 0.06 * (u - 0.5) ** 2 - 0.095 * (v - 0.6) ** 2,
      842 + 114 * u,
      963 + 54 * v,
    ]);
    grid(8, 6, (u, v) => [
      x + (u - 0.5) * (0.32 + 0.015 * v),
      1.633 - 0.023 * v,
      3.59 + 0.37 * v,
      842 + 114 * u,
      963 + 54 * v,
    ]);
    for (const side of [-1, 1]) {
      grid(5, 7, (u, v) => [
        x + side * (0.23 + 0.054 * v + 0.027 * u),
        0.66 + 0.65 * v,
        4.337 - 0.04 * (v - 0.7) ** 2 + 0.014 * Math.sin(u * 3.14),
        181,
        961 + 59 * u,
      ]);
      grid(5, 7, (u, v) => [
        x + side * (0.16 + 0.14 * v + 0.08 * u),
        0.27 + 0.26 * v,
        4.226 - 0.019 * u + 0.078 * v,
        181,
        968 + 42 * u,
      ]);
    }
    grid(6, 1, (u, v) => [
      x + (u - 0.5) * 0.22,
      0.681 + 0.032 * v,
      4.34,
      706,
      986,
    ]);
    grid(8, 5, (u, v) => [
      x + 0.235 * Math.sin(u * 2 * Math.PI),
      -0.59 + 1.1 * v,
      3.86 + 0.306 * Math.cos(u * 2 * Math.PI),
      63,
      990,
    ]);
    grid(8, 1, (u, v) => [
      x + 0.17 * Math.sin(u * Math.PI * 2),
      0.46 + 0.18 * Math.cos(u * Math.PI * 2),
      3.2 + 0.7 * v,
      339,
      991,
    ]);
  }
  if (model === 2) motor(0);
  else {
    motor(-0.59);
    motor(0.59);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  if (model === 2) geometry.scale(0.88, 0.95, 0.76);
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
const hulls = [0, 1, 2].map(shell);
export function powerboat(env: T.CubeTexture) {
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      environment: { value: env },
      decal: { value: null as T.Texture | null },
      paint: { value: new T.Color() },
    },
    vertexShader: `
   varying vec3 n,p,local; varying vec2 tex;
   void main(){
     local=position;tex=uv; n=mat3(modelMatrix)*normal;
     p=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `
   uniform samplerCube environment; uniform sampler2D decal; uniform vec3 paint;
   varying vec3 n,p,local; varying vec2 tex;
   void main(){
    vec3 base=texture2D(decal,tex).rgb;
    float mask=clamp(base.r-base.g,0.,1.);
    base+=mask*(paint-vec3(1.,0.,0.));
    vec3 V=normalize(cameraPosition-p);
    vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
    vec3 R=reflect(-V,N);
    float incidence=clamp(dot(N,V),0.,1.);
    float f=pow(1.-incidence,4.);
    vec3 sun=normalize(vec3(-.62,.75,-.50));
    vec3 env=textureCube(environment,R,1.25).rgb;
    // Glossy gelcoat over metallic base, with distinct glass and chrome responses.
    float glass=step(.774,tex.y)*step(tex.y,.928)*(1.-mask);
    float chrome=step(.932,tex.y)*step(.15,tex.x)*step(tex.x,.39);
    float shade=.42+.28*N.y+.56*max(dot(N,sun),0.);
    float ao=1.-.52*smoothstep(2.42,3.45,local.z)*(1.-smoothstep(3.4,4.12,local.z));
    float rim=pow(max(0.,1.-abs(R.y-.19)),58.);
    float sparkle=pow(max(dot(R,sun),0.),110.)+.3*pow(max(dot(R,sun),0.),25.);
    float gloss=.086+f*.67+glass*.16+chrome*.47;
    vec3 sheen=env*(.6+env*.56);
    vec3 c=base*shade*(.87+.19*env.r)+sheen*gloss;
    c+=vec3(1.,.96,.91)*(sparkle+rim*.26);
    c*=ao;
    c+=.075*pow(max(0.,1.-abs(R.y-.43)),12.)*vec3(1.,.94,.86);
    c=mix(c,base*.8,smoothstep(35.,130.,distance(cameraPosition,p))*.35);
    gl_FragColor=vec4(mix(c,vec3(.77,.87,.95),smoothstep(90.,550.,distance(cameraPosition,p))),1.);
   }`,
  });
  return new T.Mesh(hulls[0], material);
}
export function dress(
  mesh: ReturnType<typeof powerboat>,
  model: number,
  color: number,
  small = false,
) {
  const n = numberFor(model, color);
  if (mesh.userData.number === n) return;
  const uniforms = mesh.material.uniforms;
  mesh.geometry = hulls[model];
  uniforms.decal.value?.dispose();
  uniforms.decal.value = livery(n, model, small);
  uniforms.paint.value.set(palette[color]).convertLinearToSRGB();
  mesh.userData.number = n;
}
