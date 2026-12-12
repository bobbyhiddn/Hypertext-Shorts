"""Local narration backends for the build.

Usage: python3 tools/tts.py <backend> <jobs.json>
jobs.json: {"voice": "...", "jobs": [{"text": "...", "out": "path.wav"}]}

pocket  Kyutai Pocket TTS (France). Weights download from Hugging Face on first run.
coqui   Coqui VITS LJSpeech (Coqui, Germany). Model folder from COQUI_VITS_DIR,
        default ~/.cache/hypertext/tts_models--en--ljspeech--vits.
The model is loaded once and every line in the job list is generated with it.
"""
import json
import os
import sys
from pathlib import Path


def run_pocket(voice, jobs):
    import scipy.io.wavfile
    from pocket_tts import TTSModel

    model = TTSModel.load_model()
    state = model.get_state_for_audio_prompt(voice or "alba")
    for job in jobs:
        audio = model.generate_audio(state, job["text"])
        scipy.io.wavfile.write(job["out"], model.sample_rate, audio.numpy())
        print(f"pocket: {job['out']}", flush=True)


def run_coqui(voice, jobs):
    from TTS.api import TTS

    model_dir = Path(os.environ.get(
        "COQUI_VITS_DIR",
        Path.home() / ".cache/hypertext/tts_models--en--ljspeech--vits"))
    tts = TTS(model_path=str(model_dir / "model_file.pth"),
              config_path=str(model_dir / "config.json"), progress_bar=False)
    for job in jobs:
        tts.tts_to_file(text=job["text"], file_path=job["out"])
        print(f"coqui: {job['out']}", flush=True)


def main():
    backend, jobs_path = sys.argv[1], sys.argv[2]
    data = json.loads(Path(jobs_path).read_text())
    {"pocket": run_pocket, "coqui": run_coqui}[backend](data.get("voice"), data["jobs"])


if __name__ == "__main__":
    main()
