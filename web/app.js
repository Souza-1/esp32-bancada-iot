const btnConnect = document.getElementById("btnConnect");
const btnAudio = document.getElementById("btnAudio");
const valorCmEl = document.getElementById("valorCm");
const valorMEl = document.getElementById("valorM");
const barraEl = document.getElementById("barra");
const intervaloTxtEl = document.getElementById("intervaloTxt");
const ledVisualEl = document.getElementById("ledVisual");
const estadoPulsoEl = document.getElementById("estadoPulso");
const msgEl = document.getElementById("msg");
const badgeEl = document.getElementById("badge");

let audioEnabled = false;
let audioCtx = null;
let pulseTimer = null;
let activeIntervalMs = 0;
let ledState = false;

btnAudio.addEventListener("click", () => {
  audioEnabled = !audioEnabled;
  if (audioEnabled && !audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioEnabled && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  btnAudio.textContent = audioEnabled ? "Som PC: ON" : "Som PC: OFF";
  btnAudio.classList.toggle("active", audioEnabled);
});

function playPcBeep() {
  if (!audioEnabled || !audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "square";
  osc.frequency.value = 2100;
  gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.09);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.095);
}

function syncPulseLoop(intervalMs) {
  if (intervalMs === activeIntervalMs) return;
  activeIntervalMs = intervalMs;

  if (pulseTimer) {
    clearInterval(pulseTimer);
    pulseTimer = null;
  }

  if (!intervalMs || intervalMs <= 0) {
    ledState = false;
    ledVisualEl.classList.remove("on");
    estadoPulsoEl.textContent = "Inativo";
    return;
  }

  estadoPulsoEl.textContent = "Ativo";
  pulseTimer = setInterval(() => {
    ledState = !ledState;
    ledVisualEl.classList.toggle("on", ledState);
    if (ledState) playPcBeep();
  }, intervalMs);
}

function aplicarFaixaVisual(distanciaCm) {
  const pct = Math.min(100, Math.max(0, (distanciaCm / 40) * 100));
  barraEl.style.width = `${pct}%`;

  if (distanciaCm <= 10) {
    barraEl.style.background = "var(--warn)";
    badgeEl.className = "badge alert";
    badgeEl.textContent = "CRÍTICO <= 10cm";
  } else if (distanciaCm <= 20) {
    barraEl.style.background = "var(--warn)";
    badgeEl.className = "badge alert";
    badgeEl.textContent = "ALERTA 10–20cm";
  } else if (distanciaCm <= 30) {
    barraEl.style.background = "var(--mid)";
    badgeEl.className = "badge mid";
    badgeEl.textContent = "ATENÇÃO 20–30cm";
  } else {
    barraEl.style.background = "var(--ok)";
    badgeEl.className = "badge";
    badgeEl.textContent = "LONGE > 30cm";
  }
}

btnConnect.addEventListener("click", async () => {
  if (!("serial" in navigator)) {
    msgEl.textContent = "Use Chrome ou Edge para Web Serial.";
    return;
  }

  try {
    const port = await navigator.serial.requestPort();
    await port.open({ baudRate: 115200 });
    btnConnect.disabled = true;
    badgeEl.textContent = "CONECTADO";
    badgeEl.className = "badge";
    msgEl.textContent = "Recebendo telemetria...";

    const decoder = new TextDecoderStream();
    port.readable.pipeTo(decoder.writable);
    const reader = decoder.readable.getReader();

    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const linhas = buffer.split("\n");
      buffer = linhas.pop();

      for (const linha of linhas) {
        const limpa = linha.trim();
        if (!limpa.startsWith("{")) continue;

        try {
          const dado = JSON.parse(limpa);
          if (dado.status === "ok" && dado.distanciaCm !== null) {
            valorCmEl.textContent = dado.distanciaCm.toFixed(1);
            valorMEl.textContent = `${dado.distanciaM.toFixed(2)} m`;
            intervaloTxtEl.textContent = `${dado.intervaloMs} ms`;
            aplicarFaixaVisual(dado.distanciaCm);

            msgEl.textContent = "Leitura ativa via USB";
            syncPulseLoop(dado.intervaloMs);
          } else {
            valorCmEl.textContent = "--.-";
            valorMEl.textContent = "--.-- m";
            intervaloTxtEl.textContent = "-- ms";
            barraEl.style.width = "0%";
            badgeEl.className = "badge offline";
            badgeEl.textContent = "SEM ECO";
            msgEl.textContent = "Fora de alcance ou sem retorno";
            syncPulseLoop(0);
          }
        } catch (_) {}
      }
    }
  } catch (err) {
    msgEl.textContent = "Conexão cancelada ou porta ocupada.";
  }
});