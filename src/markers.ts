import * as T from "three";
import { bahamas, markerStyle, Moorings, type Track } from "./lake";

// Each post has a row in a single atlas, repeated around the post so it
// remains readable from either approach. Animate pivots without extra draws.
export class Markers {
  mesh: T.InstancedMesh;
  clock = { value: 0 };
  first = { value: 0 };
  focus = { value: -1 };
  pivot = new T.Object3D();
  track: Track;
  constructor(track: Track) {
    this.track = track;
    const { buoys, ocean } = track;
    const isCay = track.id === bahamas.id;
    const style = track.single
      ? { letter: "", port: "#03ae65", starboard: "#f22b22" }
      : track.linear
        ? { letter: "", port: "#ffd326", starboard: "#fc631d" }
        : isCay
          ? { letter: "", port: "#0062ff", starboard: "#ff126a" }
          : ocean
            ? { letter: "B", port: "#fbb60d", starboard: "#ee4709" }
            : markerStyle;
    const canvas = document.createElement("canvas");
    // Keep atlases compact and within mobile texture size limits even on long circuits.
    canvas.width = 120;
    const pixels = Math.min(160, Math.floor(7200 / buoys.length));
    canvas.height = pixels * buoys.length;
    const c = canvas.getContext("2d")!;
    c.scale(120 / 192, pixels / 256);
    const profile = track.single
      ? [
          [-2.7, 2.2],
          [0.3, 2.8],
          [1.35, 2.8],
          [1.8, 1.95],
          [2.02, 1.88],
          [2.1, 1.34],
          [6.6, 1.34],
          [6.7, 1.56],
          [7, 1.56],
          [7.1, 1.17],
          [9.1, 0.85],
          [9.2, 1.1],
          [9.56, 1.1],
          [9.6, 0.6],
          [10.65, 0.6],
          [10.7, 0],
        ]
      : track.linear
        ? [
            [-1.6, 1.25],
            [0.35, 1.87],
            [0.7, 1.86],
            [0.9, 1.56],
            [1.1, 1.58],
            [1.3, 1.42],
            [4.3, 1.22],
            [4.82, 0.6],
            [4.84, 0],
          ]
        : isCay
          ? [
              [-1, 1.8],
              [0.35, 2.25],
              [0.75, 2.25],
              [1.2, 1.45],
              [1.5, 1.35],
              [1.8, 1.35],
              [6, 1.35],
              [6.6, 1.12],
              [7, 0],
            ]
          : ocean
            ? [
                [-1.8, 1.4],
                [0.45, 2.1],
                [0.74, 2.15],
                [0.93, 1.96],
                [1.24, 1.82],
                [1.5, 1.79],
                [6.6, 1.06],
                [7.2, 0.76],
                [7.3, 0],
              ]
            : [
                [-0.65, 0.84],
                [0.21, 1.08],
                [0.48, 1.08],
                [0.63, 0.28],
                [1.65, 0.25],
                [1.68, 0.85],
                [5.86, 0.85],
                [5.96, 0.8],
                [5.96, 0],
              ];
    const geo = new T.LatheGeometry(
      profile.map(([y, w]) => new T.Vector2(w, y)),
      24,
    );
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        uv.getX(i) * 2,
        track.single
          ? [
              253, 249, 241, 236, 230, 227, 79, 76, 69, 67, 32, 28, 21, 18, 4,
              2,
            ][i % profile.length] / 256
          : [0.997, 0.98, 0.95, 0.91, 0.87, 0.836, 0.05, 0.02, 0.01][
              i % profile.length
            ],
      );
    buoys.forEach((_, i) => {
      const color = (track.single ? track.gates[i].side > 0 : i % 2)
        ? style.starboard
        : style.port;
      c.save();
      c.translate(0, 256 * i);
      c.fillStyle = color;
      c.fillRect(0, 0, 192, 256);
      c.fillStyle = "#152633";
      c.fillRect(0, 216, 192, 40);
      c.fillStyle = "white";
      c.fillRect(0, 19, 192, 7);
      if (track.single) {
        c.clearRect(0, 32, 192, 35);
        c.strokeStyle = color;
        c.lineWidth = 8;
        for (let k = 0; k < 3; k++) {
          const a = 64 * k;
          c.beginPath();
          c.moveTo(a, 30);
          c.lineTo(a, 69);
          c.lineTo(a + 64, 30);
          c.stroke();
        }
        c.fillStyle = color;
        c.fillRect(0, 227, 192, 23);
        c.fillStyle = "white";
        c.fillRect(0, 79, 192, 8);
      }
      c.fillRect(0, 199, 192, 8);
      c.fillRect(0, 242, 192, 5);
      if (ocean && !track.single) {
        c.fillStyle = isCay ? "#fff" : "#061f34";
        c.fillRect(0, 154, 192, 14);
      }
      c.textAlign = "center";
      c.font = "900 97px Arial";
      c.fillText(
        String(
          track.single
            ? track.gates[i].number
            : (isCay || track.linear ? Math.floor(i / 2) : i) + 1,
        ),
        96,
        track.single ? 183 : 115,
        122,
      );
      c.font = "900 73px Arial";
      if (!ocean) c.fillText(style.letter, 96, 184);
      c.restore();
    });
    const map = new T.CanvasTexture(canvas);
    map.flipY = false;
    map.wrapS = T.RepeatWrapping;
    const material = new T.ShaderMaterial({
      uniforms: {
        atlas: { value: map },
        focus: this.focus,
        clock: this.clock,
        first: this.first,
      },
      vertexShader: `varying vec2 tex;varying float light,activeGate,height;
    uniform float focus,first;
    void main(){
     float id=first+float(gl_InstanceID);height=position.y;
     tex=vec2(uv.x,(id+uv.y)/${buoys.length}.);
     activeGate=abs(floor(id*${track.single ? "1." : ".5"})-focus)<.1?1.:0.;
     light=.75+.35*max(dot(normalize(mat3(instanceMatrix)*normal),normalize(vec3(-.6,.4,.6))),0.);
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
      fragmentShader: `uniform float clock;uniform sampler2D atlas; varying vec2 tex; varying float light,activeGate,height;
    void main(){
      vec4 paint=texture2D(atlas,tex);
      vec3 c=paint.rgb*light*(1.+activeGate*.35);
      ${
        track.single
          ? `
      if(paint.a<.28)discard;
      if(height>9.57){
        float period=paint.r>paint.g?2.5:4.;
        c+=vec3(1.,.95,.72)*(1.-smoothstep(.21,.45,mod(clock,period)));
      }`
          : ""
      }
      gl_FragColor=vec4(mix(c,vec3(.73,.84,.92),smoothstep(135.,430.,gl_FragCoord.w==0.?0.:1./gl_FragCoord.w)),1.);
    }`,
    });
    this.mesh = new T.InstancedMesh(geo, material, buoys.length);
    this.mesh.frustumCulled = false;
  }
  update(m: Moorings, px: number, pz: number, t: number, focus: number) {
    const { buoys, wave } = this.track;
    this.clock.value = t;
    this.focus.value = focus;
    // River markers are sorted upstream. Draw just the local range in one batch.
    let first = 0,
      end = buoys.length;
    if (this.track.linear) {
      while (first < end && buoys[first][1] > pz + 700) first++;
      while (end > first && buoys[end - 1][1] < pz - 700) end--;
    }
    this.first.value = first;
    this.mesh.count = end - first;
    for (let i = first; i < end; i++) {
      const [x, z] = buoys[i];
      const s = m.swings[i],
        a = m.angle(i);
      this.pivot.position.set(x, wave(x, z, t), z);
      this.pivot.rotation.set(
        s.x * a,
        Math.atan2(px - x, pz - z) - Math.PI / 2,
        s.z * a + 0.022 * Math.sin(t * 2 + i),
        "ZXY",
      );
      this.pivot.updateMatrix();
      this.mesh.setMatrixAt(i - first, this.pivot.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
