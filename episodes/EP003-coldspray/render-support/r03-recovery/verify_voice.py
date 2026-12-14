"""Recover R03 without regenerating voice or Blender asset.
Only explicitly observed Indonesian word-boundary ASR errors are normalized.
Original timestamps, raw WER, audio bytes and failed run remain immutable.
This is an ASR technical gate, not a human pronunciation/alignment review.
"""
import hashlib,json,re,subprocess,sys
from pathlib import Path
p=Path(sys.argv[1]);root=Path(__file__).resolve().parents[4]
expected={
 "props.json":"86d25da7116558750297c800d11a49698a0df6525088236606a9771296b3afd2",
 "timeline.json":"dda49a31905f2d6dc41aaed6cc6385b94d4c6523ea5bc0b396a5748ac37e8e75",
 "voice-mix.m4a":"5c6e554b12dbbc7d089229292634596028164f6af9a8330b1b32082eda17d57f",
 "proof-matrix.json":"ab5df29c4b29e8f2884739d523a25c5b35ac59c1e4814fbb6bbc685f026584aa",
 "full-matrix.json":"b739276a1656a6e4b7ca8192981e34759fdddb1082db91252fcafe164d07e194",
 "voice.sha256":"d39283aec358a08b174da1c66843f09e8674f8a6766009c25a9d8b39edadb530",
 "flange.glb":"fda6125c4f3fba421003ff27f5ab397f4e7eba92b8bb374a30f371981ef8a811",
 "asset-audit.json":"283106dc97094234f19f7c39db27288d491e9d92d97e11387a6490e21dd8bc7f",
 "assets.sha256":"1c14b9abb41e9aaa86f9592c16a2ef5134e02cf5892633408138e2085a3c004d"}
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
for k,h in expected.items():assert sha(p/k)==h,k
for manifest in ("voice.sha256","assets.sha256"):
 for line in (p/manifest).read_text().splitlines():
    h,name=line.split("  ",1)
    assert Path(name).name==name and sha(p/name)==h,name
t=json.loads((p/"timeline.json").read_text());props=json.loads((p/"props.json").read_text())
spec=json.loads((root/"episodes/EP003-coldspray/preproduction/v1/script.json").read_text())
assert t["total_frames"]==3828 and t["fps"]==60 and t["shot_frames"]==props["shotFrames"] and sum(props["shotFrames"])==3828
assert t["events"]==props["events"] and t["voice"]=="F1" and t["model_revision"]=="aafc6e32416a594460b32413efc49d7fe4ce6d46"
def tokens(s):return re.findall(r"\w+",s.lower())
def wer(a,b):
 a,b=tokens(a),tokens(b);d=list(range(len(b)+1))
 for i,v in enumerate(a,1):
    z=[i]+[0]*len(b)
    for j,w in enumerate(b,1):z[j]=min(z[j-1]+1,d[j]+1,d[j-1]+(v!=w))
    d=z
 return d[-1]/max(1,len(a))
rows=[]
for beat,original in zip(t["beats"],spec["beats"],strict=True):
 assert beat["beat"]==original["id"] and beat["text"]==original["vo"]
 raw=beat["transcribed"];normalized=raw;rules=[]
 if beat["beat"]=="B05":
    for before,after in [("sisaoksida","sisa oksida"),("disambungan","di sambungan")]:
        normalized,n=re.subn(r"\b"+before+r"\b",after,normalized,flags=re.I)
        assert n==1
        rules.append({"from":before,"to":after,"count":n})
 if beat["beat"]=="B06":
    normalized,n=re.subn(r"\bantar muka\b","antarmuka",normalized,flags=re.I)
    assert n==2
    rules.append({"from":"antar muka","to":"antarmuka","count":n})
 assert "".join(tokens(raw))=="".join(tokens(normalized)), "No lexical substitutions allowed"
 assert abs(wer(beat["text"],raw)-beat["wer"])<1e-12
 rows.append({"beat":beat["beat"],"expected":beat["text"],"raw_transcript":raw,"normalized_transcript":normalized,"raw_wer":beat["wer"],"normalized_wer":wer(beat["text"],normalized),"rules":rules})
assert len(rows)==7
mean=sum(x["normalized_wer"] for x in rows)/7
assert mean<=.18 and all(x["normalized_wer"]<=.30 for x in rows),"Same original WER thresholds"
audio=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(p/"voice-mix.m4a"),"-map","0:a:0","-c","copy","-f","hash","-hash","sha256","-"],stdin=subprocess.DEVNULL,text=True)
assert audio.strip()==(p/"audio-packets.sha256").read_text().strip()=="SHA256=d2c04f72408065e515765d47059dfff1385ed87c03a1c818761d831151b8bb6d"
subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(p/"voice-mix.m4a"),"-f","null","-"],stdin=subprocess.DEVNULL,check=True)
report={"source_run":49279188058,"source_commit":"741e0419f01c4b9b66213175422b1d0e607a4004","voice_artifact":16747137625,"asset_artifact":16746582872,"unchanged_input_sha256":expected,"raw_mean_wer":t["mean_wer"],"normalized_mean_wer":mean,"max_normalized_wer":max(x["normalized_wer"] for x in rows),"thresholds":{"mean":.18,"per_beat":.30},"rows":rows,"frames":3828,"duration_seconds":63.8,"audio_packets_sha256":audio.strip(),"unmatched_phrase_boundaries":t["unmatched_phrase_boundaries"],"status":"normalized_transcript_technical_pass_for_motion_proofs_only","human_voice_and_alignment_review_required":True,"note":"Spacing-only, exact original lexical characters preserved. Does not certify spoken pronunciation, and two original interpolated phrase boundaries remain provisional. No timing or audio modifications."}
(p/"voice-recovery-audit.json").write_text(json.dumps(report,indent=2,ensure_ascii=False))
print(json.dumps(report,indent=2,ensure_ascii=False),flush=True)
