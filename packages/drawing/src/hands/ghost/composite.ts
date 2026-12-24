// Turns the off screen hands into the frosted ghost: traced edges, a dark halo and a soft shadow.
export const COMPOSITE_VERTEX =
  "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

export const COMPOSITE_FRAGMENT = `
uniform sampler2D hands;
uniform sampler2D depth;
uniform vec2 resolution;
uniform float scale;
uniform float near;
uniform float far;
uniform float unit;
uniform float lift;
varying vec2 vUv;

const float BODY = 0.52;
const float RIM = 0.9;
const float LINE = 0.65;
const vec3 TINT = vec3(0.83, 0.875, 0.93);

float metres(vec2 at) {
  float d = texture2D(depth, at).r;
  return near * far / (far - d * (far - near)) / unit;
}

void main() {
  vec2 px = scale / resolution;
  vec4 here = texture2D(hands, vUv);
  float cover = here.a;
  float shade = cover > 0.0 ? here.r / cover : 0.0;
  float rim = cover > 0.0 ? here.g / cover : 0.0;
  float z = metres(vUv);
  float outer = 0.0;
  float inner = 0.0;
  float crease = 0.0;
  for (int i = 0; i < 8; i++) {
    float angle = float(i) * 0.7853981;
    vec2 way = vec2(cos(angle), sin(angle));
    float around = texture2D(hands, vUv + way * px * 1.6).a;
    outer = max(outer, around);
    inner = max(inner, cover - around);
    float other = metres(vUv + way * px * 1.4);
    crease = max(crease, smoothstep(0.006, 0.012, z - other) * step(0.01, around));
  }
  float crest = 0.0;
  if (cover > 0.05) {
    float l = metres(vUv - vec2(px.x, 0.0) * 1.3);
    float r = metres(vUv + vec2(px.x, 0.0) * 1.3);
    float u = metres(vUv + vec2(0.0, px.y) * 1.3);
    float d = metres(vUv - vec2(0.0, px.y) * 1.3);
    crest = smoothstep(0.004, 0.011, abs(l + r - 2.0 * z) + abs(u + d - 2.0 * z));
  }
  float tone = clamp((shade - 0.42) * 1.75, 0.0, 1.0);
  vec3 color = mix(TINT * 0.42, mix(TINT, vec3(1.0), 0.7), tone);
  color = mix(color, vec3(0.99, 1.0, 1.0), clamp(rim * RIM, 0.0, 1.0));
  float alpha = clamp(mix(BODY, 0.94, rim * RIM), 0.0, 1.0) * cover;
  float edge = max(inner * 0.9, max(crest, crease));
  color = mix(color, vec3(0.98, 0.99, 1.0), edge * 0.75);
  alpha = max(alpha, edge * 0.82 * cover);
  float ink = clamp(outer - cover, 0.0, 1.0) * LINE;
  vec2 drop = vec2(-0.008, 0.012) + vec2(-0.022, 0.03) * lift;
  float spread = 0.008 + 0.016 * lift;
  float soft = 0.0;
  for (int i = 0; i < 12; i++) {
    float angle = float(i) * 2.399963;
    float reach = sqrt((float(i) + 0.5) / 12.0) * spread * 2.0;
    vec2 around = vec2(cos(angle), sin(angle) * resolution.x / resolution.y) * reach;
    soft += texture2D(hands, vUv - drop * vec2(1.0, -1.0) + around).a;
  }
  float darkness = min(1.0, soft / 12.0 * 1.6) * (0.34 - 0.18 * lift) * (1.0 - cover);
  vec3 under = vec3(0.043, 0.043, 0.059);
  float base = max(ink, darkness);
  float total = alpha + base * (1.0 - alpha);
  vec3 mixed = total > 0.0 ? (color * alpha + under * base * (1.0 - alpha)) / total : vec3(0.0);
  gl_FragColor = vec4(mixed * total, total);
}`;
