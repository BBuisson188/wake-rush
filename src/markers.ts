import * as T from "three";
import { bahamas, markerStyle, Moorings, type Track } from "./lake";

// Each post has a row in a single atlas, repeated around the post so it
// remains readable from either approach. Animate pivots without extra draws.
export class Markers {
  mesh: T.InstancedMesh;
  focus = { value: -1 };
  pivot = new T.Object3D();
  track: Track;
  constructor(track: Track) {
    this.track = track;
    const { buoys, ocean } = track;
    const isCay = track.id === bahamas.id;
    const style = isCay
      ? { letter: "", port: "#0062ff", starboard: "#ff126a" }
      : ocean
        ? { letter: "B", port: "#fbb60d", starboard: "#ee4709" }
        : markerStyle;
    const canvas = document.createElement("canvas");
    // Keep atlases compact and within mobile texture size limits even on long circuits.
    canvas.width = 120;
    canvas.height = 160 * buoys.length;
    const c = canvas.getContext("2d")!;
    c.scale(120 / 192, 160 / 256);
    const profile = isCay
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
        [0.997, 0.98, 0.95, 0.91, 0.87, 0.836, 0.05, 0.02, 0.01][
          i % profile.length
        ],
      );
    buoys.forEach((_, i) => {
      const color = i % 2 ? style.starboard : style.port;
      c.save();
      c.translate(0, 256 * i);
      c.fillStyle = color;
      c.fillRect(0, 0, 192, 256);
      c.fillStyle = "#152633";
      c.fillRect(0, 216, 192, 40);
      c.fillStyle = "white";
      c.fillRect(0, 19, 192, 7);
      c.fillRect(0, 199, 192, 8);
      c.fillRect(0, 242, 192, 5);
      if (ocean) {
        c.fillStyle = isCay ? "#fff" : "#061f34";
        c.fillRect(0, 154, 192, 14);
      }
      c.textAlign = "center";
      c.font = "900 97px Arial";
      c.fillText(String((isCay ? Math.floor(i / 2) : i) + 1), 96, 115, 122);
      c.font = "900 73px Arial";
      if (!ocean) c.fillText(style.letter, 96, 184);
      c.restore();
    });
    const map = new T.CanvasTexture(canvas);
    map.flipY = false;
    map.wrapS = T.RepeatWrapping;
    const material = new T.ShaderMaterial({
      uniforms: { atlas: { value: map }, focus: this.focus },
      vertexShader: `varying vec2 tex;varying float light,activeGate;
    uniform float focus;
    void main(){
     float id=float(gl_InstanceID);
     tex=vec2(uv.x,(id+uv.y)/${buoys.length}.);
     activeGate=abs(floor(id*.5)-focus)<.1?1.:0.;
     light=.75+.35*max(dot(normalize(mat3(instanceMatrix)*normal),normalize(vec3(-.6,.4,.6))),0.);
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
      fragmentShader: `uniform sampler2D atlas; varying vec2 tex; varying float light,activeGate;
    void main(){
      vec3 c=texture2D(atlas,tex).rgb*light*(1.+activeGate*.35);
      gl_FragColor=vec4(mix(c,vec3(.73,.84,.92),smoothstep(135.,430.,gl_FragCoord.w==0.?0.:1./gl_FragCoord.w)),1.);
    }`,
    });
    this.mesh = new T.InstancedMesh(geo, material, buoys.length);
    this.mesh.frustumCulled = false;
  }
  update(m: Moorings, px: number, pz: number, t: number, focus: number) {
    const { buoys, wave } = this.track;
    this.focus.value = focus;
    buoys.forEach(([x, z], i) => {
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
      this.mesh.setMatrixAt(i, this.pivot.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
