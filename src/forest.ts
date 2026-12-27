import * as T from "three";
// Paint reusable tree cutouts at startup, then draw all trunks and crowns in one batch.
export function forest(trees: number[][]) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const c = canvas.getContext("2d")!;
  let seed = 6143;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 8; i++) {
    c.save();
    c.translate(i * 128 + 64, 252);
    c.fillStyle = "#493829";
    c.fillRect(-3, -186, 6, 186);
    const pine = i % 2 === 0;
    for (let j = 0; j < 85; j++) {
      const y = j / 85;
      const x =
        (rand() - 0.5) *
        (pine ? 94 * (1 - y) : 87 * Math.sqrt(1 - (y * 2 - 1) ** 2));
      const h = -38 - 184 * y + rand() * 8;
      const size = pine ? 6 + 10 * (1 - y) : 13 + 6 * rand();
      const light = 15 + rand() * 12 + y * 10 - x * 0.12;
      const hue = 90 + rand() * 20 + (pine ? 24 : 0);
      for (let k = 0; k < 92; k++) {
        const a = rand() * Math.PI * 2,
          r = rand() * size,
          dx = Math.cos(a) * r,
          dy = Math.sin(a) * r;
        c.fillStyle =
          "hsl(" +
          hue +
          ", " +
          (pine ? 33 : 45) +
          "%, " +
          (light - 0.65 * dy + rand() * 7 - 7) +
          "%)";
        c.beginPath();
        c.arc(x + dx, h + dy, 1 + rand() * 4, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const material = new T.MeshBasicMaterial({
    map,
    alphaTest: 0.37,
    side: T.DoubleSide,
  });
  const mesh = new T.InstancedMesh(geo, material, trees.length * 2);
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      "#include <uv_vertex>",
      `#include <uv_vertex>
   vMapUv.x=(vMapUv.x+mod(floor(float(gl_InstanceID)/2.),8.))*.125;`,
    );
  };
  const obj = new T.Object3D();
  trees.forEach(([x, y, z, h], i) => {
    obj.position.set(x, y, z);
    obj.scale.set(h * (0.72 + rand() * 0.38), h, 1);
    for (let j = 0; j < 2; j++) {
      obj.rotation.y = i * 1.3 + (j * Math.PI) / 2;
      obj.updateMatrix();
      mesh.setMatrixAt(i * 2 + j, obj.matrix);
      mesh.setColorAt(i * 2 + j, new T.Color().setScalar(0.57 + 0.6 * rand()));
    }
  });
  return mesh;
}
