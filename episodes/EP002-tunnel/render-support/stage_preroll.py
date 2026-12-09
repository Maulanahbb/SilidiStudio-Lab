"""Stage a three-frame preroll without modifying the preserved episode adapter."""
import argparse
from pathlib import Path
PAD=3
def main():
    p=argparse.ArgumentParser()
    p.add_argument("index",type=Path)
    a=p.parse_args()
    s=a.index.read_text()
    pairs=[
        ("const f=useCurrentFrame(),",f"const f=Math.max(0,useCurrentFrame()-{PAD}),"),
        ("durationInFrames={total(DEFAULT)}",f"durationInFrames={{total(DEFAULT)+{PAD}}}"),
        ("durationInFrames:total(props),fps:60",f"durationInFrames:total(props)+{PAD},fps:60"),
    ]
    for old,new in pairs:
        if s.count(old)!=1:
            raise RuntimeError(f"Unexpected adapter: {old}")
        s=s.replace(old,new)
    a.index.write_text(s)
if __name__=="__main__":main()
