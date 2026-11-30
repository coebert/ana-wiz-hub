// 10 cm saline head is about 7.5 mmHg. Source: Saugel et al., Critical Care 2020.
export function pressureModel(tilt, standOffsetCm, openToAir, zeroed) {
  const rad = (tilt * Math.PI) / 180;
  const flatHeartY = 0.55 + 0.204;
  const heartY = 0.55 + 0.204 * Math.cos(rad) + 0.29 * Math.sin(rad);
  const stopcockY = flatHeartY + standOffsetCm / 100;
  const offsetCm = (stopcockY - heartY) * 100;
  const hydrostaticError = -0.75 * offsetCm;
  const electronicOffset = zeroed ? 0 : 3;
  return {
    heartY,
    flatHeartY,
    sensorY: stopcockY - 0.005,
    offsetCm,
    hydrostaticError,
    displayed: (openToAir ? 0 : 80 + hydrostaticError) + electronicOffset,
  };
}
