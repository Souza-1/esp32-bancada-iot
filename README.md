# ESP32 Bancada IoT — Monitor Ultrassónico HC-SR04 e Telemetria Serial

Projeto de bancada IoT que integra **ESP32**, sensor ultrassónico **HC-SR04** (com divisor resistivo no `ECHO`), LED onboard, buzzer PWM e uma **aplicação web local** (`HTML`, `CSS` e `JavaScript`) a comunicar via **Web Serial API** e **Web Audio API**.

## Visão Geral e Contexto de Uso

A proposta do projeto é transformar medições de distância num **sistema contínuo de monitorização e aviso/manutenção** sem bloquear o ciclo principal do microcontrolador. Em vez de depender apenas do Monitor Série **da IDE** (PlatformIO), o sistema combina três camadas complementares de retorno:

- **Sensor ultrassónico (HC-SR04):** mede a proximidade de objetos ou obstáculos em centímetros e alimenta a lógica de decisão.
- **Retorno físico imediato (LED onboard + buzzer PWM):** sinaliza visual e sonoramente a aproximação com temporização não bloqueante baseada em `millis()`, mantendo a resposta do firmware estável.
- **Aplicação web em tempo real (ecrã):** apresenta distância em `cm` e `m`, barra de progresso, ciclo/pulso e estado das faixas dinâmicas num painel dark mode limpo, com opção de reproduzir o bip no PC (`Som PC: ON/OFF`).

Este fluxo é útil tanto em **testes de bancada** (validar leitura, estabilidade de sinal e margem de atuação antes de integrar num suporte ou caixa) como em **rotinas de inspeção e manutenção** (acompanhar folgas, limites de curso ou aproximação crítica com aviso multissensorial).

## Faixas de Aproximação

| Faixa | Estado / Interpretação | Uso prático |
| :--- | :--- | :--- |
| `<= 10 cm` | Alerta crítico | Limite mínimo / risco de colisão |
| `10–20 cm` | Proximidade alta | Ajuste fino / atenção reforçada |
| `20–30 cm` | Atenção moderada | Pré-aviso de aproximação |
| `> 30 cm` | Área livre | Operação normal |

## Arquitetura e Pinagem

> **Nota de hardware:** o diagrama de simulação em `docs/` valida o encaminhamento e o divisor resistivo. Na montagem física, o projeto utiliza uma **DOIT ESP32 DevKit V1 (30 pinos)**, onde `VIN` fornece os 5 V da USB.

| Componente / Sinal | Ligação | Observação |
| :--- | :--- | :--- |
| HC-SR04 `TRIG` | `GPIO 13` | Pulso de disparo |
| HC-SR04 `ECHO` | `GPIO 12` | Divisor resistivo (`3,3 kΩ` em série + `2,2 kΩ` para `GND`) |
| LED onboard | `GPIO 2` | Indicador visual sincronizado |
| Buzzer PWM | `GPIO 25` | Acionamento não bloqueante |
| Alimentação / Massa | `VIN` / `GND` comum | Referência partilhada entre ESP32, sensor e divisor |

<p align="center">
  <img src="docs/circuito-esp32.png" alt="Diagrama do circuito ESP32 + HC-SR04" width="720" />
</p>

### Montagem Física na Bancada

| Vista frontal e LEDs | Detalhe da pinagem e divisor |
| :--- | :--- |
| ![Implementação física 01](docs/projeto-fisico01.jpeg) | ![Implementação física 02](docs/projeto-fisico02.jpeg) |

## Aplicação Web (HTML, CSS e JS)

A interface em `web/` corre no navegador e comunica diretamente com a placa via **Web Serial API** (115200 baud):

- `web/index.html`: estrutura do painel de telemetria e controlos (`Conectar USB`, `Som PC: OFF/ON`).
- `web/style.css`: layout em dark mode limpo, barra de proximidade e cartões de leitura.
- `web/app.js`: leitura do fluxo série, atualização das faixas (`<= 10 cm`, `10–20 cm`, `20–30 cm`, `> 30 cm`) e síntese sonora opcional via **Web Audio API**.

## Como Executar

1. **Firmware (PlatformIO):** abra `esp32-bancada-iot` no VS Code, compile e envie `src/main.cpp` para a placa (ex.: `COM4`).
2. **Conflito de porta:** feche o Monitor Série do PlatformIO antes de ligar pelo navegador.
3. **Painel web:** sirva a pasta `web/` localmente (ex.: Live Server em `127.0.0.1:5500/web/`), clique em **Conectar USB**, escolha a porta série e, se quiser, ative **Som PC**.
4. **Simulação / referência:** o ficheiro `docs/diagram.json` guarda o layout usado na validação do divisor no Wokwi.