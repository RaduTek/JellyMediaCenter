export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const mod = (a: number, n: number) => ((a % n) + n) % n;
