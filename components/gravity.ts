// A short, time-based press response shared by the instrument and the controls.
export function pressMotion(paint: (depth: number, elapsed: number) => void) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let started = 0;
  let released: number | null = null;
  let releaseDepth = 0;

  function depthAt(time: number) {
    if (released === null) return 1 - 0.74 * Math.exp(-(time - started) / 70);
    const t = (time - released) / 1000;
    return releaseDepth * Math.exp(-8.5 * t) * Math.cos(15 * t);
  }
  function render(time: number) {
    frame = 0;
    const depth = reduced.matches ? Number(released === null) : depthAt(time);
    if (released !== null && (reduced.matches || time - released > 650)) {
      paint(0, 0);
      return;
    }
    paint(depth, released === null ? 0 : time - released);
    if (!reduced.matches && (released !== null || time - started < 550)) {
      frame = requestAnimationFrame(render);
    }
  }
  function draw() {
    cancelAnimationFrame(frame);
    render(performance.now());
  }
  return {
    start() { started = performance.now(); released = null; draw(); },
    release() {
      if (!started || released !== null) return;
      const now = performance.now();
      releaseDepth = depthAt(now);
      released = now;
      draw();
    },
    stop() { cancelAnimationFrame(frame); }
  };
}

export function wirePath(ctx: CanvasRenderingContext2D, count: number,
  point: (index: number) => [number, number]) {
  ctx.beginPath();
  for (let i = 0; i <= count; i++) {
    const [x,y] = point(i);
    if (i === 0) ctx.moveTo(x,y);
    else ctx.lineTo(x,y);
  }
  ctx.stroke();
}
