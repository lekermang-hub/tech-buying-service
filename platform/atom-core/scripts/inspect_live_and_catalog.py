# -*- coding: utf-8 -*-
import json
import re
import urllib.request
from pathlib import Path

out = Path(r"D:\tech-buying-service\platform\atom-core\data\runtime")
out.mkdir(parents=True, exist_ok=True)

req = urllib.request.Request("https://atoq.ru/app/voice", headers={"User-Agent": "ATOM-CORE-integration"})
with urllib.request.urlopen(req, timeout=25) as res:
    html = res.read().decode("utf-8", "replace")
    build = res.headers.get("X-Build-Id")
(out / "live-voice.html").write_text(html, encoding="utf-8")
scripts = re.findall(r'src="([^"]+)"', html)
print(json.dumps({"build": build, "htmlBytes": len(html), "scripts": scripts[:30]}, ensure_ascii=False))

catalog_path = Path(r"C:\Users\Rog\.grok\agent-host-daemon\projects\D-tech-buying-service\agent-tools\589de606-ccfa-43a7-ba05-e88b223e4eac.txt")
catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
wanted = [
    "minimax/speech-2.8-turbo",
    "minimax/speech-2.8-hd",
    "openai/whisper-large-v3-turbo",
    "openai/whisper-large-v3",
    "deepseek/deepseek-v4.1-flash-1214",
]
found = {}
for model in catalog.get("data", []):
    if model.get("id") in wanted or model.get("type") in {"tts", "stt", "speech"}:
        found[model.get("id")] = {
            "type": model.get("type"),
            "name": model.get("name"),
            "supported_parameters": model.get("supported_parameters"),
            "pricing": (model.get("top_provider") or {}).get("pricing"),
            "voices": model.get("voices") or model.get("supported_voices"),
        }
print(json.dumps({"catalogCount": len(catalog.get("data", [])), "speechish": list(found)[:40]}, ensure_ascii=False))
(out / "polza-speech-models.json").write_text(json.dumps(found, ensure_ascii=False, indent=2), encoding="utf-8")
