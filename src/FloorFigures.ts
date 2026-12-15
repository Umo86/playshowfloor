import * as T from "three";
import { colours, hair, skin } from "./data/config";
export function batch(capacity: number) {
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    capacity,
  );
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const obj = new T.Object3D(),
    color = new T.Color();
  let index = 0;
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    yaw = 0,
    pitch = 0,
  ) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(pitch, yaw, 0, "YXZ");
    obj.updateMatrix();
    mesh.setMatrixAt(index, obj.matrix);
    mesh.setColorAt(index++, color.set(c));
  }
  function finish() {
    mesh.count = index;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    index = 0;
  }
  function person(
    id: number,
    x: number,
    z: number,
    angle: number,
    stride: number,
    worker = false,
    reach = 0,
    floor = 0,
  ) {
    const sin = Math.sin(angle),
      cos = Math.cos(angle);
    const suit = worker ? "#ff6514" : colours[id % colours.length],
      face = skin[id % skin.length];
    const bob = Math.abs(stride) * 0.012;
    function put(
      dx: number,
      y: number,
      dz: number,
      w: number,
      h: number,
      d: number,
      c: string,
      tilt = 0,
    ) {
      box(
        x + dx * cos + dz * sin,
        y + floor,
        z + dz * cos - dx * sin,
        w,
        h,
        d,
        c,
        angle,
        tilt,
      );
    }
    put(0, 0.006, 0, 0.26, 0.008, 0.18, "#667477");
    for (const side of [-1, 1]) {
      const leg = side * stride * 0.6;
      put(
        side * 0.042,
        0.07,
        Math.sin(leg) * 0.055,
        0.065,
        0.13,
        0.073,
        "#273249",
        -leg,
      );
      put(
        side * 0.042,
        0.022,
        Math.sin(leg) * 0.115 + 0.01,
        0.069,
        0.042,
        0.094,
        "#131c2a",
      );
      const arm = side * stride * 0.48 + reach;
      put(
        side * 0.104,
        0.244 + bob - 0.074 * Math.cos(arm),
        0.074 * Math.sin(arm),
        0.052,
        0.15,
        0.058,
        suit,
        -arm,
      );
      put(
        side * 0.104,
        0.244 + bob - 0.155 * Math.cos(arm),
        0.155 * Math.sin(arm),
        0.052,
        0.052,
        0.055,
        worker ? "#283040" : face,
      );
    }
    put(0, 0.2 + bob, 0, 0.16, 0.164, 0.11, suit);
    put(0, 0.352 + bob, 0, 0.17, 0.165, 0.16, face);
    put(
      0,
      0.421 + bob,
      -0.008,
      0.18,
      0.07,
      0.178,
      worker ? "#ffbf00" : hair[id % hair.length],
    );
    put(
      0,
      0.235 + bob,
      0.059,
      0.048,
      0.064,
      0.012,
      worker ? "#fcff99" : "#ffffff",
    );
    put(0, 0.16 + bob, 0, 0.166, 0.032, 0.116, worker ? "#edff73" : suit);
    put(
      0,
      0.403 + bob,
      0.047,
      0.198,
      0.022,
      0.156,
      worker ? "#ffdc39" : hair[id % hair.length],
    );
    put(-0.04, 0.352 + bob, 0.081, 0.018, 0.023, 0.008, "#2f2024");
    put(0.04, 0.352 + bob, 0.081, 0.018, 0.023, 0.008, "#2f2024");
  }
  return {
    mesh,
    box,
    person,
    finish,
    dispose() {
      mesh.dispose();
      mesh.geometry.dispose();
      (mesh.material as T.Material).dispose();
    },
  };
}
export const figureParts = 17;
