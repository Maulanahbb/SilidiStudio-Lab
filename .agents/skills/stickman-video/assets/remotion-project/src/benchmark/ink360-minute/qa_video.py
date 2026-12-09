"""Decode an actual Ink360 export, inspect stream/timing and extract every cue."""
from pathlib import Path
import argparse,json,subprocess,hashlib,re,os
import imageio_ffmpeg

def run(args):
    return subprocess.run(args,check=True,capture_output=True,text=True).stderr

def main():
    p=argparse.ArgumentParser();p.add_argument('--video',type=Path,required=True);p.add_argument('--timeline',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--width',type=int,default=1080);p.add_argument('--height',type=int,default=1920);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    ff=imageio_ffmpeg.get_ffmpeg_exe();fps=list(Path('node_modules/@remotion').rglob('ffprobe'));fp=str(fps[0].resolve()) if fps else 'ffprobe'
    info=json.loads(subprocess.check_output([fp,'-v','error','-count_frames','-show_streams','-show_format','-of','json',str(a.video)],text=True))
    video=next(s for s in info['streams'] if s['codec_type']=='video');audio=next(s for s in info['streams'] if s['codec_type']=='audio')
    assert (video['width'],video['height'],video['r_frame_rate'],int(video['nb_read_frames']))==(a.width,a.height,'30/1',1800),video
    assert abs(float(video['duration'])-60)<1/30,video
    assert audio['codec_name']=='aac' and int(audio['sample_rate'])==48000 and int(audio['channels'])==2,audio
    decode=run([ff,'-hide_banner','-v','error','-xerror','-i',str(a.video),'-f','null','-'])
    loud=run([ff,'-hide_banner','-i',str(a.video),'-vn','-af','loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json','-f','null','-'])
    measurement=json.loads(loud[loud.rfind('{'):loud.rfind('}')+1]);assert -15.3<=float(measurement['input_i'])<=-13.0,measurement;assert float(measurement['input_tp'])<=-1.0,measurement
    timeline=json.loads(a.timeline.read_text());contacts=[e['frame'] for e in timeline.get('events',[]) if e['type'] in ('catch','box_set','keys','door_latch')];frames=sorted(set([0,1799]+contacts+[s['startFrame']+round((s['durationFrames']-1)*u) for s in timeline['shots'] for u in (.15,.5,.85)]))
    selection='+'.join(f'eq(n,{f})' for f in frames)
    subprocess.run([ff,'-hide_banner','-loglevel','error','-y','-i',str(a.video),'-vf',f"select='{selection}',scale=360:640",'-vsync','vfr',str(a.out/'frame-%03d.jpg')],check=True)
    samples=[{'image':f'frame-{i+1:03}.jpg','frame':f,'time':f/30,'cue':next(s['key'] for s in timeline['shots'] if s['startFrame']<=f<s['endFrame'])} for i,f in enumerate(frames)]
    report={'width':a.width,'height':a.height,'fps':30,'frames':1800,'duration':float(video['duration']),'audio':audio,'actual_encoded_loudness_lufs':float(measurement['input_i']),'actual_encoded_true_peak_dbtp':float(measurement['input_tp']),'full_decode_pass':True,'sha256':hashlib.sha256(a.video.read_bytes()).hexdigest(),'color':{k:video.get(k) for k in ['color_space','color_transfer','color_primaries','pix_fmt']},'samples':samples,'artistic_approval':False,'listener_approval':False}
    (a.out/'report.json').write_text(json.dumps(report,indent=2));(a.out/'probe.json').write_text(json.dumps(info,indent=2));print(json.dumps({k:v for k,v in report.items() if k not in ['samples','audio']},indent=2))
if __name__=='__main__':main()
