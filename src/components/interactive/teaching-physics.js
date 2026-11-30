// 10 cm saline head is about 7.5 mmHg. Source: Saugel et al., Critical Care 2020.
export function pressureModel(tilt, standOffsetCm, openToAir, zeroed) {
  const rad = tilt * Math.PI / 180;
  const flatHeartY = .55 + .204;
  const heartY = .55 + .204 * Math.cos(rad) + .29 * Math.sin(rad);
  const stopcockY = flatHeartY + standOffsetCm / 100;
  const offsetCm = (stopcockY - heartY) * 100;
  const hydrostaticError = -.75 * offsetCm;
  const electronicOffset = zeroed ? 0 : 3;
  return {
    heartY, flatHeartY, sensorY: stopcockY - .005, offsetCm, hydrostaticError,
    displayed: (openToAir ? 0 : 80 + hydrostaticError) + electronicOffset
  };
}
