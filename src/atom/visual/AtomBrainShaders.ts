export const BRAIN_POINT_VERT = `
attribute float aSeed;
attribute float aRegion;
attribute float aDepth;
uniform float uTime;
uniform float uBreath;
uniform float uPulse;
uniform float uDeform;
uniform float uHigh;
uniform float uLevel;
uniform float uPoint;
uniform float uInward;
uniform float uOutward;
uniform float uRestore;
varying float vRegion;
varying float vGlow;
varying float vDepth;
void main() {
  vRegion = aRegion;
  vDepth = aDepth;
  vec3 p = position;
  float breath = 1.0 + sin(uTime * 0.7 + aSeed * 6.2831) * 0.018 * uBreath;
  p *= breath;
  float fold = sin(p.x * 18.0 + p.y * 11.0 + uTime * 0.35) * uDeform;
  p += normalize(p + 0.0001) * fold;
  float wave = sin(length(p) * 9.0 - uTime * (1.2 + uPulse * 2.0) + aSeed * 4.0);
  p += normalize(p + 0.0001) * wave * 0.01 * (uInward + uOutward);
  p += normalize(p + 0.0001) * uHigh * 0.012;
  float reveal = mix(0.35, 1.0, smoothstep(0.0, 1.0, uRestore + 0.55));
  vGlow = reveal * (0.45 + 0.55 * abs(wave)) * (0.7 + uLevel * 0.6);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uPoint * (0.75 + aDepth * 0.35) * (22.0 / max(0.4, -mv.z)), 1.1, 5.2);
}
`;

export const BRAIN_POINT_FRAG = `
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform float uGlow;
uniform float uSilver;
uniform float uError;
varying float vRegion;
varying float vGlow;
varying float vDepth;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;
  float core = smoothstep(0.5, 0.0, d);
  float halo = smoothstep(0.5, 0.12, d);
  vec3 region = uC0;
  if (vRegion > 0.5) region = uC1;
  if (vRegion > 1.5) region = uC2;
  if (vRegion > 2.5) region = uC3;
  if (vRegion > 3.5) region = mix(uC0, uC3, 0.45);
  if (vRegion > 4.5) region = mix(uC2, uC1, 0.35);
  vec3 silver = vec3(0.86, 0.93, 1.0);
  vec3 color = mix(region, silver, uSilver);
  color = mix(color, vec3(1.0, 0.48, 0.28), uError * 0.55);
  float alpha = (core * 0.7 + halo * 0.12) * vGlow * uGlow * (0.45 + vDepth * 0.28);
  vec3 lit = color * (0.72 + core * 0.22);
  float peak = max(lit.r, max(lit.g, lit.b));
  if (peak > 0.92) lit *= 0.92 / peak;
  gl_FragColor = vec4(lit, alpha);
}
`;

export const BRAIN_FIBER_VERT = `
attribute float aProgress;
attribute float aBand;
uniform float uTime;
uniform float uPulse;
uniform float uMid;
uniform float uStructured;
varying float vProgress;
varying float vBand;
varying float vPulse;
void main() {
  vProgress = aProgress;
  vBand = aBand;
  float travel = fract(uTime * (0.12 + uPulse * 0.35) + aBand * 0.17);
  float lane = uStructured > 0.5 ? floor(aProgress * 8.0) / 8.0 : aProgress;
  vPulse = smoothstep(0.08, 0.0, abs(lane - travel));
  vec3 p = position;
  p += normal * sin(uTime * 1.4 + aProgress * 12.0) * 0.004 * (0.4 + uMid);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

export const BRAIN_FIBER_FRAG = `
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform float uGlow;
uniform float uFiber;
uniform float uSilver;
varying float vProgress;
varying float vBand;
varying float vPulse;
void main() {
  vec3 color = mix(uC0, uC1, smoothstep(0.0, 0.45, vProgress));
  color = mix(color, uC2, smoothstep(0.4, 0.75, vProgress));
  color = mix(color, uC3, smoothstep(0.7, 1.0, fract(vProgress + vBand * 0.2)));
  color = mix(color, vec3(0.86, 0.93, 1.0), uSilver * 0.22);
  float alpha = (0.5 + vPulse * 0.45) * uGlow * uFiber;
  vec3 lit = color * (0.78 + vPulse * 0.16);
  float peak = max(lit.r, max(lit.g, lit.b));
  if (peak > 0.9) lit *= 0.9 / peak;
  gl_FragColor = vec4(lit, min(alpha, 0.38));
}
`;

export const BRAIN_SHELL_VERT = `
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
void main() {
  vNormal = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = normalize(-mv.xyz);
  vPos = position;
  gl_Position = projectionMatrix * mv;
}
`;

export const BRAIN_SHELL_FRAG = `
uniform float uTime;
uniform float uOpacity;
uniform float uInward;
uniform vec3 uTint;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
void main() {
  float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.6);
  float grid = smoothstep(0.96, 1.0, abs(sin(vPos.y * 28.0 + uTime * 0.2))) * 0.18;
  grid += smoothstep(0.97, 1.0, abs(sin(atan(vPos.z, vPos.x) * 16.0))) * 0.12;
  float wave = 0.5 + 0.5 * sin(length(vPos.xy) * 10.0 - uTime * (0.6 + uInward * 2.0));
  float alpha = (fres * 0.42 + grid * 0.7 + wave * 0.03 * uInward) * uOpacity * 0.7;
  vec3 color = mix(uTint, mix(uTint, vec3(0.72, 0.9, 1.0), 0.35), fres);
  gl_FragColor = vec4(color, alpha);
}
`;

export const BRAIN_CORTEX_VERT = `
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
varying float vRegion;
uniform float uRegion;
void main() {
  vRegion = uRegion;
  vPos = position;
  vNormal = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

export const BRAIN_CORTEX_FRAG = `
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform float uGlow;
uniform float uSilver;
uniform float uTime;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
varying float vRegion;
void main() {
  vec3 n = normalize(vNormal);
  vec3 view = normalize(vView);
  float ndv = abs(dot(n, view));
  float fres = pow(1.0 - ndv, 2.35);
  float fold = clamp(length(dFdx(n)) + length(dFdy(n)), 0.0, 1.0);
  float gyri = smoothstep(0.035, 0.22, fold);
  float sulcus = smoothstep(0.42, 0.08, ndv);
  vec3 region = uC0;
  if (vRegion > 0.5) region = uC1;
  if (vRegion > 1.5) region = uC2;
  if (vRegion > 2.5) region = uC3;
  if (vRegion > 3.5) region = mix(uC3, uC0, 0.35);
  vec3 light = mix(region, uC1, 0.22 + fres * 0.18);
  light = mix(light, uC2, gyri * 0.28);
  light = mix(light, vec3(0.78, 0.9, 1.0), uSilver * 0.28);
  float pulse = 0.5 + 0.5 * sin(uTime * 1.15 + vPos.y * 7.0 + vPos.x * 3.0);
  vec3 color = light * (0.5 + fres * 0.42 + gyri * 0.55 + pulse * 0.06);
  float luma = dot(color, vec3(0.299, 0.587, 0.114));
  color *= 1.0 - smoothstep(0.72, 1.05, luma) * 0.42;
  float alpha = 0.42 + fres * 0.22 + gyri * 0.28;
  alpha *= 1.0 - sulcus * 0.12;
  gl_FragColor = vec4(color * min(uGlow, 0.88), alpha);
}
`;

export const BRAIN_CORE_FRAG = `
uniform vec3 uColor;
uniform float uCore;
uniform float uLow;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5);
  float glow = smoothstep(0.5, 0.0, d);
  float alpha = glow * glow * (0.08 + uCore * 0.2 + uLow * 0.1);
  gl_FragColor = vec4(uColor * (0.62 + glow * 0.08), alpha);
}
`;

export const BRAIN_CORE_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
