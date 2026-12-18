export function insulationX(y) {
  // Conservative radius inside the polygonal envelope of the actual glass profile.
  const y0 = 3.30;
  return y <= y0 ? 2.419 : Math.max(0, 2.455 * Math.sqrt(Math.max(0,1-((y-y0)/3.19)**2))-.018);
}
