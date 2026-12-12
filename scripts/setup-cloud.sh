#!/usr/bin/env bash
# Set-up for a locked-down Linux sandbox that cannot reach Hugging Face or Remotion's
# browser host (this is how the first wisdom test was rendered). On your own machine
# you don't need this: see "Set up" in the README.
set -euo pipefail
apt-get update && apt-get install -y ffmpeg espeak-ng
python3 -m pip install numpy scipy torchaudio "coqui-tts[codec]"
npm ci
# Stand-in voice: Coqui's VITS LJSpeech model (Coqui, Germany), from Coqui's own GitHub release.
mkdir -p ~/.cache/hypertext && cd ~/.cache/hypertext
if [ ! -d tts_models--en--ljspeech--vits ]; then
  curl -sSL -o vits.zip https://github.com/coqui-ai/TTS/releases/download/v0.6.1_models/tts_models--en--ljspeech--vits.zip
  unzip -q vits.zip && rm vits.zip
fi
echo "Render with: HYPERTEXT_SPARTICUZ=1 npm run build -- 001-wisdom --voice coqui"
