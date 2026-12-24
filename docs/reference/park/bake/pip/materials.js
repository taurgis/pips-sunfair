/** @file The two materials of Pip, as in Pip's Wind-Ups: painted points, and an ink line that follows the bones. */
import { BackSide, Color, MeshStandardMaterial, ShaderMaterial } from 'three';

export const INK = '#173f45';
const INK_LINE = '#2e5a5f';
export const plainMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });

/**
 * Back faces pushed out along `inkNormal` (geo.js), or along the normal for a
 * shape that has none. Works on plain, instanced and skinned meshes.
 *
 * What stands on `foot` or higher keeps its line above `floor`, or the line
 * would sink into what it stands on. Both are heights in the model's own space.
 */
function inkMaterial(thickness, { foot, floor }) {
  return new ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness }, uInk: { value: new Color(INK_LINE) },
      uFoot: { value: foot - 0.001 }, uFloor: { value: floor + 0.004 },
    },
    vertexShader: /* glsl */`
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec3 inkNormal;
      uniform float uThickness;
      uniform float uFoot;
      uniform float uFloor;
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        // Not normalised: at a hard edge it is longer than one.
        transformed += ( dot( inkNormal, inkNormal ) > 0.5 ? inkNormal : normalize( normal ) ) * uThickness;
        #include <skinning_vertex>
        if ( position.y >= uFoot ) transformed.y = max( transformed.y, uFloor );
        #include <project_vertex>
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uInk;
      void main() {
        gl_FragColor = vec4( uInk, 1.0 );
        #include <colorspace_fragment>
      }
    `,
    side: BackSide,
    toneMapped: false,
  });
}

export const actorInk = inkMaterial(0.022, { foot: 0, floor: 0 });
