"""Replace the 15 authored retreat frames, preserving the base AAC audio stream."""
from pathlib import Path
import argparse,hashlib,json,shutil,subprocess

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--base',type=Path,required=True)
p.add_argument('--polish',type=Path,required=True)
p.add_argument('--out',type=Path,required=True)
a=p.parse_args()
ff=shutil.which('ffmpeg')
fp=shutil.which('ffprobe')
if not ff or not fp: raise RuntimeError('ffmpeg and ffprobe must be installed')
def probe(path):
 return json.loads(subprocess.check_output([fp,'-v','error','-show_streams','-of','json',str(path)],text=True))
def h(path):
 return hashlib.sha256(path.read_bytes()).hexdigest()
def stream(data,kind):
 return next(x for x in data['streams'] if x['codec_type']==kind)
base=probe(a.base);patch=probe(a.polish)
for data,count in [(base,1800),(patch,15)]:
 v=stream(data,'video')
 assert (v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']))==(1080,1920,'30/1',count)
a.out.parent.mkdir(parents=True,exist_ok=True)
filters='[0:v]split=2[vpre][vpost];[vpre]trim=start_frame=0:end_frame=1631,setpts=PTS-STARTPTS[pre];[1:v]trim=start_frame=0:end_frame=15,setpts=PTS-STARTPTS[fix];[vpost]trim=start_frame=1646:end_frame=1800,setpts=PTS-STARTPTS[post];[pre][fix][post]concat=n=3:v=1:a=0[v]'
cmd=[ff,'-hide_banner','-loglevel','warning','-y','-i',str(a.base),'-i',str(a.polish),'-filter_complex',filters,'-map','[v]','-map','0:a:0','-c:v','libx264','-preset','medium','-threads','4','-crf','16','-pix_fmt','yuv420p','-r','30','-c:a','copy','-t','60','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',str(a.out)]
subprocess.run(cmd,check=True)
final=probe(a.out);v=stream(final,'video');assert int(v['nb_frames'])==1800
assert (v['width'],v['height'],v['r_frame_rate'])==(1080,1920,'30/1')
# Compare demuxed AAC bytes; there is no narration resynthesis or AAC re-encode.
def audio_sha(path):
 b=subprocess.check_output([ff,'-hide_banner','-loglevel','error','-i',str(path),'-map','0:a:0','-c:a','copy','-f','adts','pipe:1'])
 return hashlib.sha256(b).hexdigest()
source_audio=audio_sha(a.base);final_audio=audio_sha(a.out);assert source_audio==final_audio
report={'frame_map':[{'source':'base','first_frame':0,'last_frame':1630},{'source':'native_polish','first_frame':1631,'last_frame':1645},{'source':'base','first_frame':1646,'last_frame':1799}], 'total_frames':1800,'changed_authored_frame_count':15,'base_sha256':h(a.base),'native_polish_sha256':h(a.polish),'final_sha256':h(a.out),'native_resolution':[1080,1920],'fps':30,'video_encoding':'H.264 CRF16 from native rendered source frames','audio_stream_copied_byte_identically':True,'demuxed_aac_sha256':final_audio,'no_upscaling_or_frame_interpolation':True}
a.out.with_suffix('.conform.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
