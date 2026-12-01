export const componentFrequencies = [250, 500, 750] as const;
export const initialAmplitudes = [0.25, 0.15, 0.10];
export const twoToneFrequencies = [220, 440] as const;
export const twoToneInitialAmplitudes = [0.12, 0.06];

export function componentSample(timeSeconds: number, index: number, amplitude: number, phaseDegrees: number, frequencies: readonly number[] = componentFrequencies) {
  return amplitude * Math.sin(2 * Math.PI * frequencies[index] * timeSeconds + phaseDegrees * Math.PI / 180);
}

export function mixtureSample(timeSeconds: number, amplitudes: number[], phaseDegrees: number, frequencies: readonly number[] = componentFrequencies, phaseIndex = 2) {
  return amplitudes.reduce((sum, amplitude, index) => sum + componentSample(timeSeconds, index, amplitude, index === phaseIndex ? phaseDegrees : 0, frequencies), 0);
}

export function periodicCoefficients(amplitudes: number[], phaseDegrees: number, phaseIndex = 2) {
  const real = new Float32Array(4);
  const imag = new Float32Array(4);
  amplitudes.forEach((amplitude, index) => {
    const phase = index === phaseIndex ? phaseDegrees * Math.PI / 180 : 0;
    real[index + 1] = amplitude * Math.sin(phase);
    imag[index + 1] = amplitude * Math.cos(phase);
  });
  return { real, imag };
}
