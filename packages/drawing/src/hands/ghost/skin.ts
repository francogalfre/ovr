// Draws a hand off screen as light (red), rim (green), hidden share (blue) and coverage (alpha).
export const SKIN_VERTEX = `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 nail;
attribute float crease;
attribute float fade;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vNail;
varying float vCrease;
varying float vFade;
void main() {
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vNormal = transformedNormal;
  vView = -mvPosition.xyz;
  vNail = nail;
  vCrease = crease;
  vFade = 1.0 - fade;
}`;

export const BODY_FRAGMENT = `
uniform float opacity;
uniform float nails;
uniform float creaseAmount;
uniform float solidity;
uniform sampler2D occluder;
uniform vec2 resolution;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vNail;
varying float vCrease;
varying float vFade;
void main() {
  vec3 normal = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 view = normalize(vView);
  vec3 sun = normalize(vec3(-0.45, 0.7, 0.55));
  float key = max(dot(normal, sun), 0.0);
  float sky = 0.5 + 0.5 * normal.y;
  float shade = 0.34 + 0.52 * key + 0.16 * sky;
  float rim = pow(1.0 - clamp(abs(dot(normal, view)), 0.0, 1.0), 2.2);
  float gloss = pow(max(dot(reflect(-sun, normal), view), 0.0), 24.0);
  shade += gloss * 0.12;
  float plate = 0.0;
  if (nails > 0.5) {
    float reach = length(vNail.xy);
    float facing = smoothstep(0.25, 0.6, vNail.z);
    plate = (1.0 - smoothstep(0.86, 1.04, reach)) * facing;
    float border = exp(-pow((reach - 1.02) / 0.11, 2.0)) * facing;
    shade += plate * 0.2 + gloss * plate * 0.45;
    shade -= border * 0.34 * creaseAmount;
    shade -= vCrease * 0.3 * creaseAmount;
  }
  float behind = texture2D(occluder, gl_FragCoord.xy / resolution).r;
  float hidden = step(behind + 0.00002, gl_FragCoord.z);
  float cover = opacity * vFade * mix(1.0, 0.3, hidden);
  gl_FragColor = vec4(shade * cover, max(max(rim, plate * 0.3), solidity) * cover, hidden * cover, cover);
}`;
