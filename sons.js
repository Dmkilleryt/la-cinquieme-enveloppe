// Les sons du decor, fabriques sur place. Muets tant que le visiteur n'a pas allume le son.
let audio = null, loud = false, motor = null, level = 0;

export const son = oui => { loud = !!oui; if (!loud) hum(0); };

export function boom(power = 0.5, hz = 52, long = 1.1) {
  if (!loud) return;
  audio ||= new AudioContext();
  const n = Math.floor(audio.sampleRate * long), buffer = audio.createBuffer(1, n, audio.sampleRate), d = buffer.getChannelData(0);
  let low = 0;
  for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * 0.09; d[i] = (low * 3 + Math.sin(i / audio.sampleRate * 6.28 * hz) * 0.6) * Math.exp(-i / n * 6); }
  const source = audio.createBufferSource(), gain = audio.createGain();
  gain.gain.value = power;
  source.buffer = buffer;
  source.connect(gain).connect(audio.destination);
  source.start();
}

// Le moteur de la foreuse, seulement quand le son est allume.
export function hum(wish) {
  const next = loud && document.hasFocus() && !document.hidden ? Math.round(wish * 20) / 20 : 0;
  if (next === level || (!motor && !next)) return;
  level = next;
  if (!motor) {
    audio ||= new AudioContext();
    const low = audio.createBiquadFilter();
    low.frequency.value = 850;
    motor = audio.createGain();
    motor.gain.value = 0;
    for (const hz of [74, 111.5, 223]) { const o = audio.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz; o.connect(low); o.start(); }
    low.connect(motor).connect(audio.destination);
  }
  motor.gain.setTargetAtTime(level * 0.08, audio.currentTime, 0.08);
}
