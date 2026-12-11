#!/usr/bin/env python3
"""Encoded-frame continuity gate for the existing two-view 3A proof, not artistic approval."""
import json, math, pathlib, subprocess, sys
W,H,N,FPS=270,480,144,30
SIZE=W*H

def decode(video,ffmpeg):
    proc=subprocess.run([ffmpeg,'-v','error','-xerror','-i',str(video),'-map','0:v:0','-an','-vf','scale=270:480:flags=area,format=gray','-fps_mode','passthrough','-c:v','rawvideo','-f','rawvideo','-pix_fmt','gray','-'],check=True,stdout=subprocess.PIPE)
    raw=proc.stdout
    if len(raw)%SIZE: raise ValueError('partial decoded frame')
    return [raw[i:i+SIZE] for i in range(0,len(raw),SIZE)]

def timestamps(video,ffprobe):
    raw=subprocess.check_output([ffprobe,'-v','error','-select_streams','v:0','-show_frames','-show_entries','frame=best_effort_timestamp_time','-of','json',str(video)])
    return [float(x['best_effort_timestamp_time']) for x in json.loads(raw)['frames']]

def pts_ok(ts):
    return len(ts)==2*N and all(math.isfinite(t) and abs(t-i/FPS)<.0001 for i,t in enumerate(ts))

def mad(a,b):
    return sum(abs(x-y) for x,y in zip(a,b))/len(a)

def patch(a):
    # Top-right asphalt, clear of actor and overlay in both fixed review views.
    return b''.join(a[y*W+240:y*W+260] for y in range(5,30))

def score(frames):
    errors=[]; views=[]
    if len(frames)!=2*N or any(len(x)!=SIZE for x in frames):
        return {'errors':['wrong decoded frame count or dimensions'],'views':[]}
    for v in range(2):
        a=frames[v*N:(v+1)*N]
        d=[mad(a[i],a[i-1]) for i in range(1,N)]
        p=[patch(x) for x in a]
        bg=[mad(p[i],p[i-1]) for i in range(1,N)]
        # 23..100 local frames cover the active walking core. Intentional
        # lead-in/stop holds and the editorial cut at 144 are excluded from the minimum.
        active=d[22:100]; lo=(.15,.35)[v]; hi=(3.0,5.5)[v]
        frozen=[i for i in range(23,101) if d[i-1]<lo]
        jumps=[i for i in range(1,N) if d[i-1]>hi]
        flicker=[i for i in range(1,N) if bg[i-1]>1.0]
        if frozen: errors.append(f'view {v} low motion at {frozen}')
        if jumps: errors.append(f'view {v} excessive frame change at {jumps}')
        if flicker: errors.append(f'view {v} static patch change at {flicker}')
        views.append({'view':v,'activeMinMAD':min(active),'activeMaxMAD':max(active),'maxMAD':max(d),'maxStaticPatchMAD':max(bg),'lowMotionFrames':frozen,'jumpFrames':jumps,'patchChangeFrames':flicker})
    return {'errors':errors,'views':views}

def selftest(frames,ts):
    # Mutate the real decoded proof, not a toy image. Preserve frame count for
    # the first three controls. No mutation of the original byte strings.
    dup=frames.copy();dup[60]=dup[59]
    jump=frames.copy();jump[50]=jump[80]
    pulse=frames.copy();pulse[200]=pulse[200].translate(bytes(min(255,x+20) for x in range(256)))
    badts=ts.copy();badts[60]=badts[59]
    a,b,c=score(dup),score(jump),score(pulse)
    return {'duplicate':any(60 in v['lowMotionFrames'] for v in a['views']), 'jump':any(50 in v['jumpFrames'] for v in b['views']), 'brightnessPulse':any(56 in v['patchChangeFrames'] for v in c['views'] if v['view']==1), 'missingFrame':bool(score(frames[:-1])['errors']), 'duplicateTimestamp':not pts_ok(badts)}

if __name__=='__main__':
    path=pathlib.Path(sys.argv[1]);video=path/'Ink360_Walk3A_Roll_1080p.mp4'
    frames=decode(video,sys.argv[2]);ts=timestamps(video,sys.argv[3]);report=score(frames)
    report['decodedFrames']=len(frames);report['timestampPass']=pts_ok(ts)
    report['negativeControls']=selftest(frames,ts) if len(frames)==2*N and len(ts)==2*N else {}
    report['status']='pass' if not report['errors'] and report['timestampPass'] and len(report['negativeControls'])==5 and all(report['negativeControls'].values()) else 'fail'
    report['scope']='Encoded 270x480 grayscale MAD audit of current fixed-camera 3A proof; detects selected freezes, large jumps, static-patch brightness pulses, frame-count and timestamp errors. Not optical flow, all flicker detection, physics, or artistic approval.'
    (path/'temporal-QA.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2));sys.exit(report['status']!='pass')
