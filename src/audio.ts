// Procedural engine harmonics and filtered spray. No streamed audio.
export class Motor {
  ctx?: AudioContext;
  gain?: GainNode;
  wind?: GainNode;
  foam?: AudioBuffer;
  voices: OscillatorNode[] = [];
  start() {
    if (!window.AudioContext) return;
    try {
      if (!this.ctx) {
        const ctx = (this.ctx = new AudioContext());
        const out = (this.gain = ctx.createGain());
        out.gain.value = 0;
        out.connect(ctx.destination);
        const filter = ctx.createBiquadFilter();
        filter.frequency.value = 380;
        filter.connect(out);
        for (let i = 0; i < 3; i++) {
          const o = ctx.createOscillator();
          o.type = i ? "triangle" : "sawtooth";
          o.connect(filter);
          o.start();
          this.voices.push(o);
        }
        const wind = (this.wind = ctx.createGain());
        wind.connect(out);
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        this.foam = buffer;
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++)
          samples[i] = Math.random() * 2 - 1;
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        noise.connect(wind);
        noise.start();
      }
      void this.ctx.resume();
    } catch {
      this.ctx = undefined;
      this.voices = [];
    }
  }
  splash(force: number) {
    if (!this.ctx || !this.foam) return;
    const ctx = this.ctx,
      noise = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    const t = ctx.currentTime;
    noise.buffer = this.foam;
    filter.frequency.setValueAtTime(2500, t);
    filter.frequency.exponentialRampToValueAtTime(270, t + 0.32);
    gain.gain.setValueAtTime(0.16 * force, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.39);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    noise.stop(t + 0.4);
  }
  beep(hz: number, length = 0.17) {
    const ctx = this.ctx;
    if (!ctx) return;
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.value = hz;
    o.connect(g);
    g.connect(ctx.destination);
    g.gain.value = 0.1;
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + length);
    o.start();
    o.stop(ctx.currentTime + length);
  }
  tick(active: boolean, speed: number, power: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.gain!.gain.setTargetAtTime(
      active ? 0.049 + 0.026 * power : 0,
      t,
      0.055,
    );
    this.wind!.gain.setTargetAtTime(speed * 0.55, t, 0.16);
    this.voices.forEach((o, i) =>
      o.frequency.setTargetAtTime(
        (34 + speed * 74 + power * 33) * [1, 1.025, 2.02][i],
        t,
        0.1,
      ),
    );
  }
}
