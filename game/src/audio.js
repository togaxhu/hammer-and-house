// audio.js — every sound is synthesized with WebAudio: granite clicks, brush
// hiss, the delivery slide and end-of-end chimes. No audio files.
(function () {
  "use strict";
  var ctx = null, muted = false, sweepGain = null;

  function ensureContext() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    if (muted || !ensureContext()) return;
    var osc = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  function noiseBurst(dur, gain, filterFreq) {
    if (muted || !ensureContext()) return;
    var len = Math.floor(ctx.sampleRate * dur);
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buffer;
    var filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = filterFreq || 2400;
    var g = ctx.createGain(); g.gain.value = gain;
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
  }

  function stoneClick(force) {           // granite meeting granite
    tone(1900 + Math.min(force, 300) * 3, 0.07, "triangle", 0.05 + Math.min(force, 300) / 3000);
    noiseBurst(0.05, 0.05, 3400);
  }
  function deliverySlide() { noiseBurst(0.7, 0.035, 900); }
  function setSweeping(on) {             // continuous brush hiss while sweeping
    if (muted || !ensureContext()) return;
    if (on && !sweepGain) {
      var len = ctx.sampleRate;
      var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      var src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
      var filter = ctx.createBiquadFilter(); filter.type = "highpass"; filter.frequency.value = 2600;
      sweepGain = ctx.createGain(); sweepGain.gain.value = 0.028;
      src.connect(filter).connect(sweepGain).connect(ctx.destination);
      src.start();
      sweepGain._src = src;
    } else if (!on && sweepGain) {
      sweepGain._src.stop(); sweepGain = null;
    }
  }
  function endChime(scored) {
    if (scored) { tone(659, 0.22, "sine", 0.07); setTimeout(function () { tone(880, 0.34, "sine", 0.07); }, 130); }
    else tone(392, 0.3, "sine", 0.05);
  }
  function toggleMute() { muted = !muted; if (muted) setSweeping(false); return muted; }

  window.HH.Audio = {
    stoneClick: stoneClick, deliverySlide: deliverySlide, setSweeping: setSweeping,
    endChime: endChime, toggleMute: toggleMute, ensureContext: ensureContext,
    isMuted: function () { return muted; }
  };
})();
