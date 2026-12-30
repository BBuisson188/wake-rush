import { capeShore, sandstone } from "./scenery";
import { runs, riffles, stride, channel } from "./waters";
import * as T from "three";
import { powerboat, dress } from "./hull";
import { Markers } from "./markers";
import { Race } from "./race";
import { landscape } from "./models";
import { Drive } from "./drive";
import { clamp, cabo, lanier, bahamas, cape, canyon, type Track } from "./lake";
import { shoals, tropics } from "./tropics";
import { swellScale } from "./exuma";
import { swells } from "./ocean";
import { headlands } from "./headlands";

// Periodic noise atlas: three independent channels for water normals and cloud cover.
function noise() {
  const data = new Uint8Array(256 * 256 * 4);
  let seed = 159;
  for (let i = 0; i < data.length; i++)
    data[i] = (seed = (seed * 16807) % 2147483647) % 256;
  const tex = new T.DataTexture(data, 256, 256);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}
const skyFrag = `
uniform sampler2D grain;
varying vec3 dir;
void main(){
 vec3 d=normalize(dir);
 vec3 c=mix(vec3(.91,.95,.93),vec3(.045,.47,.84),pow(clamp(d.y*2.,0.,1.),.52));
 vec2 uv=d.xz/max(.015,d.y)*.008;
 float n=texture2D(grain,uv).b*.52+texture2D(grain,uv*2.4).b*.25+texture2D(grain,uv*5.).b*.15+texture2D(grain,uv*11.).b*.08;
 c=mix(c,vec3(1.,.996,.96),smoothstep(.54,.72,n)*smoothstep(.02,.17,d.y)*.88);
 float sun=max(dot(d,normalize(vec3(-.55,.43,-.75))),0.);
 gl_FragColor=vec4(c+vec3(1.,.86,.62)*(.35*pow(sun,14.)+pow(sun,600.)),1.);
}`;
const waterVert = `
uniform float t;
uniform bool sea,tropical,peninsula,river;
varying float zone;
varying vec2 upstream;
varying vec2 slope;
varying vec3 wp;
varying vec4 clip;
void main(){
 wp=(modelMatrix*vec4(position,1.)).xyz;
 float x=wp.x,z=wp.z;
 slope=vec2(0.);
 zone=1.;
 upstream=vec2(0.,-1.);
 if(river){
   float f=-z/${stride}.;
   zone=0.;
   ${runs
     .map((i) => {
       const angle = channel(-(i + 1) * stride).heading;
       return `if(f>${i}. && f<${i + 3}.){
       zone=smoothstep(0.,1.,1.4*min(f-${i}.,${i + 3}.-f));
       upstream=vec2(${Math.sin(angle).toFixed(5)},${(-Math.cos(angle)).toFixed(5)});
     }`;
     })
     .join("\n")}
   float a=.16*z-1.6*t+.043*x;
   float h=.055*sin(a);
   slope=.055*cos(a)*vec2(.043,.16);
   if(zone>0.){
     float warp=1.6*sin(.24*x-.14*z+t*1.8)+.9*sin(.17*x+.31*z-t*2.3);
     ${riffles
       .map(
         ([amp, k, l, w]) => `
      a=${k}*x+${l}*z+${w.toFixed(1)}*t+warp;
      h+=${amp}*zone*sin(a);
      slope+=${amp}*zone*cos(a)*vec2(${k},${l});`,
       )
       .join("\n")}
   }
   float fade=1.-smoothstep(80.,240.,distance(wp.xz,cameraPosition.xz));
   wp.y=h*fade;slope*=fade;
 }else if(sea){
   float h=0.;float a;
   ${swells
     .map(
       ([amp, kx, kz, w, phase]) => `
   a=${kx}*x+${kz}*z+${w}*t+${phase};
   h+=${amp}*sin(a);slope+=${amp}*cos(a)*vec2(${kx},${kz});`,
     )
     .join("\n")}
   float fade=1.-smoothstep(175.,550.,distance(wp.xz,cameraPosition.xz));
   if(peninsula){
     zone=smoothstep(82.,367.,-x);
     fade*=.055+.945*zone;
   }
   if(tropical)fade*=${swellScale};wp.y=h*fade;slope*=fade;
 }else wp.y=(.13*sin(.31*x+.42*z+2.*t)+.075*sin(.53*x-.71*z+2.6*t)+.045*cos(1.2*x+.77*z-3.*t))*(1.-smoothstep(24.,72.,distance(wp.xz,cameraPosition.xz)));
 gl_Position=clip=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const waterFrag = `
uniform sampler2D grain,mirror,depthMap;
uniform float t;
uniform vec3 hull;
uniform bool sea,tropical,peninsula,river;
varying float zone;
varying vec2 upstream;
varying vec2 slope;
varying vec3 wp;
varying vec4 clip;
void main(){
 vec2 p=wp.xz;
 vec3 eye=normalize(cameraPosition-wp);
 vec2 n=texture2D(grain,p*vec2(.004,.008)+t*.0019).rg-.5;
 n+=.55*(texture2D(grain,p*vec2(.019,.041)-t*.004).gb-.5);
 n+=.29*(texture2D(grain,p*vec2(.05,.1)+t*.007).br-.5);
 n+=.19*(1.-smoothstep(45.,140.,clip.w))*cos(vec2(.31*p.x+.42*p.y,.53*p.x-.71*p.y)+2.*t);
 vec3 N=normalize(vec3(n.x*.26-slope.x,1.,n.y*.28-slope.y));
 float fres=pow(1.-clamp(dot(N,eye),0.,1.),3.);
 vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
 vec3 ref=texture2D(mirror,uv+n*vec2(.038,.13)-slope*.24).rgb;
 vec3 c=mix(vec3(.012,.29,.36),vec3(.055,.56,.58),.44+n.x*.45+n.y*.24);
 if(sea){
   float face=clamp(.28+.1*wp.y+.24*n.y+1.4*dot(slope,vec2(.62,.78)),0.,1.);
   c=mix(vec3(.008,.125,.315),vec3(.015,.61,.74),face);
 }
 if(peninsula){
   vec3 bay=mix(vec3(.015,.38,.39),vec3(.085,.71,.62),.44+.48*n.x+.21*n.y);
   c=mix(bay,c,zone);
 }
 if(river){
   c=mix(vec3(.012,.18,.185),vec3(.065,.55,.51),.36+.51*n.x+.18*n.y+.32*wp.y);
   c=mix(c,ref,.13+.54*fres);
   // Shear the downstream streaks around persistent pockets of boiling water.
   vec2 curl=texture2D(grain,p*.00039+t*.0012).rg-.5;
   vec2 drift=vec2(dot(p,vec2(-upstream.y,upstream.x)),dot(p,upstream)+t*7.)+curl*3.;
   float froth=texture2D(grain,drift*vec2(.003,.0008)).g*.55+
     texture2D(grain,drift*.009+t*.009).r*.45;
   float spume=texture2D(grain,drift*.043).b-.5;
   float foam=smoothstep(.39,.74,froth+wp.y*.43+length(slope)*.42+curl.x*.22+spume*.28);
   c=mix(c,vec3(.87,.97,.96),zone*foam);
 }else if(tropical){
   float depth=texture2D(depthMap,p/2048.+.5).r;
   float shoal=depth+.11*n.x+.08*n.y;
   float light=texture2D(grain,p*.0018+t*.001).g;
   vec3 channel=mix(vec3(.005,.32,.56),vec3(.008,.87,.83),.36+.42*light-.33*shoal+.11*wp.y);
   c=mix(vec3(.53,.985,.86),channel,smoothstep(.0,.65,shoal));
   c+=.1*n.x+.07*n.y;
   c=mix(c,ref,.055+.66*fres);
   c+=.33*(1.-smoothstep(.02,.11,shoal));
 }else c=mix(c,ref,.16+.80*fres);
 vec3 r=reflect(-eye,N);
 float spec=max(0.,dot(r,normalize(vec3(-.55,.43,-.75))));
 c+=vec3(1.,.96,.8)*(pow(spec,38.)*.3+pow(spec,270.)*2.);
 c+=smoothstep(.65,.84,n.y)*.35;
 if(sea&&!river){
   float foam=texture2D(grain,p*.005+t*.003).b*.55+texture2D(grain,p*.022-t*.009).r*.45;
   float crest=smoothstep(2.6,3.35,wp.y+foam*1.85);
   c=mix(c,vec3(.84,.965,1.),crest*smoothstep(.36,.74,foam));
 }
 vec2 delta=p-hull.xz;
 float s=sin(hull.y), co=cos(hull.y);
 vec2 q=vec2(delta.x*co+delta.y*s,delta.y*co-delta.x*s);
 c*=.54+.46*smoothstep(.72,1.27,length(q/vec2(1.58,4.65)));
 gl_FragColor=vec4(mix(c,vec3(.72,.85,.91),smoothstep(160.,710.,clip.w)*.72),1.);
}`;

// Two ribbons follow the actual stern path. Expand and dissolve older foam, even at rest.
class Wake {
  sprayPos = new T.BufferAttribute(new Float32Array(320 * 3), 3);
  spray = new T.Points(
    new T.BufferGeometry().setAttribute("position", this.sprayPos),
    new T.PointsMaterial({
      size: 0.095,
      opacity: 0.7,
      color: 0xe1faff,
      transparent: true,
      depthWrite: false,
    }),
  );

  geo = new T.BufferGeometry();
  pos = new T.BufferAttribute(new Float32Array(72 * 4 * 3), 3);
  life = new T.BufferAttribute(new Float32Array(72 * 4), 1);
  history = Array.from({ length: 72 }, () => ({
    x: 0,
    z: 0,
    yaw: 0,
    t: -8,
    v: 0,
  }));
  mesh: T.Mesh;
  constructor(grain: T.Texture) {
    const indices = [];
    for (let i = 0; i < 71; i++)
      for (const k of [4 * i, 4 * i + 2])
        indices.push(k, k + 1, k + 4, k + 1, k + 4, k + 5);
    this.geo.setIndex(indices);
    this.geo.setAttribute("position", this.pos);
    this.geo.setAttribute("life", this.life);
    this.mesh = new T.Mesh(
      this.geo,
      new T.ShaderMaterial({
        uniforms: { grain: { value: grain } },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader: `attribute float life; varying float a; varying vec2 p;
    void main(){p=position.xz;a=life;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform sampler2D grain; varying float a; varying vec2 p;
    void main(){float n=texture2D(grain,p*.016).r*.65+texture2D(grain,p*.077).b*.35;
    gl_FragColor=vec4(.84,.99,1.,a*smoothstep(.23,.69,n));}`,
      }),
    );
    this.mesh.frustumCulled = this.spray.frustumCulled = false;
  }
  update(d: Drive) {
    if (d.time < this.history[0].t || d.crash > 1.7)
      for (const h of this.history) h.t = -8;
    if (d.time - this.history[0].t > 0.036) {
      const h = this.history.pop()!;
      h.x = d.x;
      h.z = d.z;
      h.yaw = d.yaw;
      h.t = d.time;
      h.v = d.flight > 0.06 ? 0 : clamp(d.speed / 17);
      this.history.unshift(h);
    }
    // Ballistic spray fans out on the outside of a bank.
    const burst = d.impact * d.splash * 2;
    const power = clamp(d.speed / 36) * (d.flight > 0.06 ? 0 : 1) + burst * 2;
    for (let i = 0; i < this.sprayPos.count; i++) {
      const side = i % 2 ? 1 : -1;
      const age = (d.time * 2.8 + i * 0.618) % 1;
      const height =
        power * (1 + Math.sin(i * 34) * 0.52 - d.steer * side * 0.47);
      const x = side * (1.18 + age * height * 2.6);
      const z =
        1.1 +
        Math.cos(i * 15) * (1 + burst * 3) +
        age * d.speed * (0.25 - 0.15 * burst);
      const y = 0.16 + age * (height * 3.3 - age * 4.5);
      const sn = Math.sin(d.yaw),
        cs = Math.cos(d.yaw);
      this.sprayPos.setXYZ(
        i,
        d.x + x * cs - z * sn,
        d.y + y,
        d.z + x * sn + z * cs,
      );
    }
    this.sprayPos.needsUpdate = true;
    this.history.forEach((h, i) => {
      const age = clamp(d.time - h.t, 0, 3),
        sin = Math.sin(h.yaw),
        cos = Math.cos(h.yaw);
      for (let j = 0; j < 4; j++) {
        const w =
          (j < 2 ? -1 : 1) *
          (j % 2
            ? 1.36 + age * 6 * h.v + 0.37 * Math.sin(i * 4)
            : age * 2 * h.v);
        const x = h.x + cos * w - sin * 2.1,
          z = h.z + sin * w + cos * 2.1;
        this.pos.setXYZ(i * 4 + j, x, d.track.wave(x, z, d.time) + 0.13, z);
        this.life.setX(
          i * 4 + j,
          h.v * clamp(1 - age * 0.39) * (j % 2 ? 1 : 0.65),
        );
      }
    });
    this.pos.needsUpdate = this.life.needsUpdate = true;
  }
}

export class View {
  renderer = new T.WebGLRenderer({ antialias: false, alpha: false });
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(52, 1, 0.18, 1200);
  probe = new T.WebGLCubeRenderTarget(128, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  boat = powerboat(this.probe.texture);
  grain = noise();
  wake = new Wake(this.grain);
  target = new T.WebGLRenderTarget(512, 320);
  mirrorCam = new T.PerspectiveCamera();
  water: T.Mesh;
  markers = new Markers(lanier);
  oceanMarkers = new Markers(cabo);
  coast = headlands(this.grain);
  lake = landscape();
  isles = tropics();
  cayMarkers = new Markers(bahamas);
  beach = capeShore();
  walls = sandstone(this.grain);
  channelMarkers = new Markers(cape);
  riverMarkers = new Markers(canyon);
  current?: Track;
  lift = 0;
  fleet = Array.from({ length: 5 }, () => ({
    mesh: powerboat(this.probe.texture),
    wake: new Wake(this.grain),
  }));
  uniforms = {
    grain: { value: this.grain },
    mirror: { value: this.target.texture },
    hull: { value: new T.Vector3() },
    t: { value: 0 },
    sea: { value: false },
    tropical: { value: false },
    peninsula: { value: false },
    river: { value: false },
    depthMap: { value: shoals() },
  };
  heading = 0;
  distance = 0;
  frame = 0;
  budget = 900000;
  constructor() {
    const s = this.scene;
    document.body.prepend(this.renderer.domElement);
    s.fog = new T.FogExp2(0xc6e0ee, 0.00194);
    const sun = new T.DirectionalLight(0xffebca, 2.32);
    sun.position.set(-55, 70, -75);
    const sky = new T.Mesh(
      new T.SphereGeometry(1030, 24, 16),
      new T.ShaderMaterial({
        uniforms: { grain: this.uniforms.grain },
        side: T.BackSide,
        depthWrite: false,
        vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
        fragmentShader: skyFrag,
      }),
    );
    sky.frustumCulled = false;
    const [land, trees] = this.lake;
    this.coast.visible = this.oceanMarkers.mesh.visible = false;
    for (const f of this.fleet) s.add(f.mesh, f.wake.mesh);
    s.add(
      sky,
      this.isles,
      this.beach,
      this.walls,
      this.coast,
      this.oceanMarkers.mesh,
      this.cayMarkers.mesh,
      this.channelMarkers.mesh,
      this.riverMarkers.mesh,
      trees,
      land,
      this.markers.mesh,
      this.boat,
      this.wake.mesh,
      this.wake.spray,
      sun,
      new T.HemisphereLight(0xe6f6ff, 0xb3d7ed, 1.68),
    );
    this.target.texture.colorSpace = T.SRGBColorSpace;
    // Distribute vertices densely near the boat and thin them out toward shore.
    const g = new T.PlaneGeometry(2, 2, 124, 124).rotateX(-Math.PI / 2);
    const pos = g.attributes.position,
      stretch = (x: number) => x * 42 + 160 * x ** 3 + 900 * x ** 9;
    for (let i = 0; i < pos.count; i++)
      pos.setXYZ(i, stretch(pos.getX(i)), 0, stretch(pos.getZ(i)));
    this.water = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: waterVert,
        fragmentShader: waterFrag,
      }),
    );
    this.water.frustumCulled = false;
    s.add(this.water);
    this.resize();

    this.renderer.domElement.addEventListener("webglcontextrestored", () =>
      this.captureCoast(),
    );
  }
  captureCoast() {
    // Capture the surroundings once per course, without racers, and share the small cube across hulls.
    const cam = new T.CubeCamera(0.2, 1150, this.probe);
    cam.position.set(0, this.uniforms.sea.value ? 4.3 : 1.45, 0);
    const hidden = [
      this.boat,
      this.markers.mesh,
      this.oceanMarkers.mesh,
      this.cayMarkers.mesh,
      this.channelMarkers.mesh,
      this.riverMarkers.mesh,
      this.wake.spray,
      this.wake.mesh,
      ...this.fleet.flatMap((f) => [f.mesh, f.wake.mesh]),
    ];
    const previous = hidden.map((m) => m.visible);
    hidden.forEach((m) => (m.visible = false));
    cam.update(this.renderer, this.scene);
    hidden.forEach((m, i) => (m.visible = previous[i]));
  }
  resize() {
    const scale = Math.min(
      1.5,
      Math.sqrt(this.budget / (innerWidth * innerHeight)),
    );
    this.renderer.setSize(
      Math.floor(innerWidth * scale),
      Math.floor(innerHeight * scale),
      false,
    );
    this.camera.aspect = innerWidth / innerHeight;
    this.frame = 0;
  }
  draw(
    d: Drive,
    dt: number,
    menu: boolean,
    far: boolean,
    back: boolean,
    t: number,
    race?: Race,
    highlight = true,
  ) {
    const { camera: c, boat, water, scene, renderer: r, mirrorCam: m } = this;
    const v = clamp(d.speed / 42),
      pull = v + (d.boost ? 0.4 : 0);
    const sea = d.track.ocean;
    const tropical = d.track.id === bahamas.id;
    if (this.current !== d.track) {
      this.current = d.track;
      this.beach.visible = this.uniforms.peninsula.value = d.track.single;
      this.walls.visible = this.uniforms.river.value = d.track.linear;
      this.uniforms.tropical.value = tropical;
      this.isles.visible = tropical;
      this.uniforms.sea.value = sea;
      this.coast.visible = d.track.id === cabo.id;
      this.lake.forEach((m) => (m.visible = !sea));
      this.captureCoast();
      this.frame = 0;
    }
    const markers = d.track.single
      ? this.channelMarkers
      : d.track.linear
        ? this.riverMarkers
        : tropical
          ? this.cayMarkers
          : sea
            ? this.oceanMarkers
            : this.markers;
    for (const m of [
      this.markers,
      this.oceanMarkers,
      this.cayMarkers,
      this.channelMarkers,
      this.riverMarkers,
    ])
      m.mesh.visible = m === markers && !menu;
    const time = menu && sea ? t * 0.31 : t;
    this.uniforms.t.value = time;
    const turn = menu && sea ? -2.14 : d.yaw;
    const displayZ = menu && sea ? (tropical ? 92 : 160) : d.z;
    this.uniforms.hull.value.set(d.x, turn, displayZ);
    dress(boat, d.model, d.color);
    boat.position.set(
      d.x,
      menu ? d.track.wave(0, displayZ, time) : d.y,
      displayZ,
    );
    // In the garage the boat is turned across the moving waves.
    const previewPitch =
      menu && sea
        ? Math.atan(
            (d.track.wave(
              3 * Math.sin(turn),
              displayZ - 3 * Math.cos(turn),
              time,
            ) -
              d.track.wave(
                -3 * Math.sin(turn),
                displayZ + 3 * Math.cos(turn),
                time,
              )) /
              6,
          )
        : 0;
    boat.rotation.set(
      menu ? previewPitch + 0.026 * Math.sin(t) : d.pitch,
      -turn,
      menu ? 0.03 * Math.cos(t) : d.bank,
      "YXZ",
    );
    water.position.set(Math.round(d.x), 0, Math.round(displayZ));
    if (!menu)
      markers.update(
        d.moorings,
        d.x,
        d.z,
        t,
        race && highlight ? race.player.next % d.track.gates.length : -1,
      );
    for (let i = 0; i < this.fleet.length; i++) {
      const f = this.fleet[i],
        o = race?.boats[i + 1];
      f.mesh.visible =
        !!o && !o.finish && Math.hypot(o.x - d.x, o.z - d.z) < 340;
      f.wake.mesh.visible = false;
      if (o && f.mesh.visible) {
        dress(f.mesh, o.model, o.color, true);
        f.mesh.position.set(o.x, o.y, o.z);
        f.mesh.rotation.set(o.pitch, -o.yaw, o.bank, "YXZ");
        if (o.speed > 1) f.wake.update(o);
      }
    }
    if (menu) {
      const portrait = c.aspect < 1;
      const scale =
        (portrait ? 1.37 : Math.max(0.9, 1.7 / c.aspect)) *
        (d.model === 2 ? 0.83 : 1);
      c.position.set(
        -10.6 * scale,
        (3.48 + 0.22 * Math.sin(t * 0.5)) * scale,
        (-8.8 + 0.7 * Math.sin(t * 0.24)) * scale,
      );
      if (sea)
        c.position.set(
          -1.8 * scale,
          4.3 * scale + boat.position.y,
          displayZ + 14 * scale,
        );
      c.fov = 43;
      c.lookAt(0, sea ? 2.14 + boat.position.y : 1.94, displayZ);
      c.setViewOffset(
        innerWidth,
        innerHeight,
        portrait ? 0 : -innerWidth * 0.184,
        innerHeight * (portrait ? 0.07 : innerHeight < 561 ? 0.115 : 0.047),
        innerWidth,
        innerHeight,
      );
      this.heading = 0;
      this.distance = 12;
      this.lift = 0;
    } else {
      c.clearViewOffset();
      if (d.crash > 1.68) this.heading = d.yaw;
      if (!d.time) this.heading = d.yaw;
      this.heading += (d.yaw - this.heading) * (1 - Math.exp(-dt * 6));
      this.distance +=
        ((far ? 20 : d.model === 2 ? 10 : 12) + pull * 2 - this.distance) *
        (1 - Math.exp(-dt * 5));
      const a = this.heading + (back ? Math.PI : 0),
        x = Math.sin(a),
        z = -Math.cos(a);
      const target = sea ? d.y * 0.78 : d.y * 0.23;
      if (!d.time || d.crash > 1.7) this.lift = target;
      this.lift += (target - this.lift) * (1 - Math.exp(-dt * 5));
      c.position.set(
        d.x - x * this.distance,
        this.distance * (far ? 0.48 : 0.38) + this.lift + (sea ? 1.05 : 0),
        d.z - z * this.distance,
      );
      if (d.track.linear) {
        const bank = channel(c.position.z);
        c.position.x = clamp(
          c.position.x,
          bank.x - bank.width + 3,
          bank.x + bank.width - 3,
        );
      }
      if (sea)
        c.position.y = Math.max(
          c.position.y,
          d.track.wave(c.position.x, c.position.z, t) + 1.5,
        );
      c.lookAt(
        d.x + x * 10,
        sea ? 0.52 + this.lift * 0.58 + d.y * 0.42 : 0.76,
        d.z + z * 10,
      );
      if (sea && d.time < 0.11) c.fov = 53;
      c.fov += (53 + pull * 9 - c.fov) * (1 - Math.exp(-dt * 5));
      this.wake.update(d);
    }
    c.updateProjectionMatrix();
    if (this.frame++ % 3 === 0 || Math.abs(d.steer) > 0.2 || d.crash > 1.7) {
      m.copy(c);
      m.position.y *= -1;
      m.quaternion.x *= -1;
      m.quaternion.z *= -1;
      m.projectionMatrix.elements[9] *= -1;
      water.visible = this.wake.mesh.visible = this.wake.spray.visible = false;
      r.setRenderTarget(this.target);
      r.render(scene, m);
      r.setRenderTarget(null);
      water.visible = true;
    }
    this.wake.spray.visible = this.wake.mesh.visible = !menu && d.speed > 1;
    this.fleet.forEach(
      (f, i) =>
        (f.wake.mesh.visible =
          f.mesh.visible && !!race && race.boats[i + 1].speed > 1),
    );
    this.wake.spray.visible &&= d.flight < 0.06;
    r.render(scene, c);
  }
}
