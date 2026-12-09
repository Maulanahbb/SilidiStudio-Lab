from pathlib import Path
import wave,hashlib,json,shutil
base=Path('stability-input');out=Path('stability-out');out.mkdir(exist_ok=True)
pub=Path('public/ink360-stability-v4');pub.mkdir(parents=True,exist_ok=True)
start,count=1018,157
with wave.open(str(base/'audio/mix.wav'),'rb') as w:
 assert w.getframerate()==48000
 params=w.getparams();w.setpos(start*1600);data=w.readframes(count*1600)
 assert len(data)==count*1600*params.nchannels*params.sampwidth
 with wave.open(str(pub/'mix.wav'),'wb') as f:f.setparams(params);f.writeframes(data)
shutil.copy2(pub/'mix.wav',out/'mix.wav')
Path('public/ink360').mkdir(parents=True,exist_ok=True)
shutil.copytree(base/'textures','public/ink360',dirs_exist_ok=True)
manifest=json.loads((base/'textures/manifest.json').read_text())
for item in manifest:
 assert hashlib.sha256((base/'textures'/item['file']).read_bytes()).hexdigest()==item['sha256']
shutil.copy2(base/'textures/manifest.json',out/'texture_manifest.json')
for name in ['core.ts','scene.ts','timeline.json']:
 assert (Path('src/benchmark/ink360-minute')/name).read_bytes()==(base/'source'/name).read_bytes(),name
t=json.loads((base/'source/timeline.json').read_text())
shots=[x for x in t['shots'] if x['startFrame']>=start and x['endFrame']<=start+count]
assert len(shots)==2 and shots[0]['startFrame']==start and shots[-1]['endFrame']==start+count
events=[{**e,'local_frame':e['rendered_frame']-start} for e in json.loads((base/'audio/events.json').read_text()) if start<=e['rendered_frame']<start+count]
(out/'audio_provenance.json').write_text(json.dumps({'source_run':48223673663,'source_frames':[start,start+count-1],'source_mix_sha256':hashlib.sha256((base/'audio/mix.wav').read_bytes()).hexdigest(),'crop_sha256':hashlib.sha256((pub/'mix.wav').read_bytes()).hexdigest(),'sample_rate':48000,'samples':count*1600,'voice':'verified Supertonic 3 M1 reused, no new synthesis','events':events},indent=2))
print('EXACT_SOURCE_AND_AUDIO_READY',count)
