(function (root) {
  let germanVoice = null;
  let unlocked = false;

  function pickVoice() {
    const voices = speechSynthesis.getVoices();
    germanVoice =
      voices.find((v) => /de-DE/i.test(v.lang) && /google|neural|natural/i.test(v.name)) ||
      voices.find((v) => /de-DE/i.test(v.lang)) ||
      voices.find((v) => /^de/i.test(v.lang)) ||
      null;
  }

  if (typeof speechSynthesis !== "undefined") {
    pickVoice();
    speechSynthesis.addEventListener("voiceschanged", pickVoice);
  }

  function unlock() {
    if (unlocked || typeof speechSynthesis === "undefined") return;
    const utter = new SpeechSynthesisUtterance(" ");
    utter.volume = 0;
    speechSynthesis.speak(utter);
    unlocked = true;
  }

  function speak(text, { rate = 0.92, lang = "de-DE" } = {}) {
    if (!text || typeof speechSynthesis === "undefined") return;
    speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = rate;
    utter.pitch = 1;
    if (germanVoice) utter.voice = germanVoice;
    speechSynthesis.speak(utter);
  }

  function stop() {
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }

  root.Speech = { speak, stop, unlock, pickVoice };
})(window);
