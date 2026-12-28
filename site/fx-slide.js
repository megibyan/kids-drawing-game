// The effect "slide": the next sheet comes up from below and lies down on the one before, which gives way a little;
// going back, the sheet on top slides down again and the one under it comes back up. It is the real sheets that move.
// The interface is written at the top of fx.js.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const GIVE = 16; // how far the sheet underneath moves, in hundredths of the screen's height

export default {
  change(from, to, direction, onProgress) {
    // the sheet that travels is the later one of the two: it lies on top
    const onwards = direction > 0, over = onwards ? to : from, under = onwards ? from : to;
    let p = 0, raf = 0, answer = null;
    over.classList.add('slide-over');
    under.classList.add('slide-under');
    const paint = () => {
      const up = onwards ? p : 1 - p; // 0: the travelling sheet is below the screen, 1: it lies in place
      over.style.transform = `translate3d(0, ${((1 - up) * 100).toFixed(3)}%, 0)`;
      under.style.transform = `translate3d(0, ${(-up * GIVE).toFixed(3)}%, 0)`;
      onProgress(p);
    };
    const stop = () => { cancelAnimationFrame(raf); answer?.(false); answer = null; };
    paint();
    return {
      drag(k) { stop(); p = clamp(k); paint(); },
      run(goal) {
        stop();
        return new Promise((resolve) => {
          const start = p, span = Math.abs(goal - start);
          if (!span) return resolve(true);
          const time = Math.max(150, 560 * span ** 0.75);
          let t0 = 0;
          answer = resolve;
          const frame = (now) => {
            t0 ||= now;
            const k = clamp((now - t0) / time);
            // a hand has pulled it already when it lets go; from rest it starts gently
            const eased = start > 0.02 && start < 0.98 ? 1 - (1 - k) ** 3 : k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
            p = start + (goal - start) * eased;
            paint();
            if (k < 1) raf = requestAnimationFrame(frame); else { answer = null; resolve(true); }
          };
          raf = requestAnimationFrame(frame);
        });
      },
      destroy() {
        stop();
        over.classList.remove('slide-over'); under.classList.remove('slide-under');
        over.style.transform = under.style.transform = '';
      },
    };
  },
};
