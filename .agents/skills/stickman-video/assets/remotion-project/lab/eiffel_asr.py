"""Optional pronunciation screening: Indonesian ASR, no false claims of human audition."""
import json,re,sys,subprocess
import numpy as np
from pathlib import Path
from huggingface_hub import snapshot_download
from faster_whisper import WhisperModel
scene=Path(sys.argv[1]);spec=json.loads(scene.read_text());manifest=json.loads(Path("output/audio/tts-manifest.json").read_text())
lock=json.loads(Path("lab/monas_voice_lock.json").read_text())["asr"]
report={"model":lock,"language":"id","note":"ASR mismatches are review candidates; FFmpeg float PCM avoids previous PyAV metadata_errors failure; no claim of human listening or exact phoneme verification","scenes":[]}
def norm(s):return re.findall(r"\w+",s.lower())
def distance(a,b):
    d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        row=[i]+[0]*len(b)
        for j,y in enumerate(b,1):row[j]=min(row[j-1]+1,d[j]+1,d[j-1]+(x!=y))
        d=row
    return d[-1]
try:
    model_path=snapshot_download(repo_id=lock["repo"],revision=lock["revision"])
    model=WhisperModel(model_path,device="cpu",compute_type="int8",cpu_threads=2,num_workers=1)
    for s in spec["scenes"]:
        file=Path("output/audio")/manifest["scenes"][s["id"]]["audioFileName"]
        pcm=subprocess.check_output(["ffmpeg","-v","error","-i",str(file),"-ar","16000","-ac","1","-f","f32le","-"])
        samples=np.frombuffer(pcm,dtype=np.float32).copy()
        segments,info=model.transcribe(samples,language="id",beam_size=5,vad_filter=False,condition_on_previous_text=False)
        heard=" ".join(x.text.strip() for x in segments)
        a,b=norm(s["text"]),norm(heard)
        report["scenes"].append({"id":s["id"],"expected":s["text"],"transcribed":heard,"word_error_rate":round(distance(a,b)/max(1,len(a)),3),"review_required":distance(a,b)>0})
    report["status"]="completed"
except Exception as e:
    report["status"]="unavailable";report["error"]=str(e)
Path("output/cloud-report/pronunciation_asr.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False))
