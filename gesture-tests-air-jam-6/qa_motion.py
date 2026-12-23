import subprocess, sys
import numpy as np
for clip in sys.argv[1:]:
    raw = subprocess.check_output(["ffmpeg","-v","error","-i",clip,"-vf","scale=180:320,format=gray","-f","rawvideo","-"])
    n = len(raw)//(180*320)
    a = np.frombuffer(raw[:n*180*320],dtype=np.uint8).reshape(n,180*320).astype(np.float32)
    d1 = np.abs(np.diff(a,axis=0)).mean(axis=1)
    d3 = np.abs(a[3:]-a[:-3]).mean(axis=1)
    d30 = np.abs(a[30:]-a[:-30]).mean(axis=1)
    print(f"{clip.split('/')[-1]}: {n}f | berurutan min {d1.min():.2f} mean {d1.mean():.2f} | 100ms min {d3.min():.2f} mean {d3.mean():.2f} | 1dtk mean {d30.mean():.2f} | beku(<0.05) frame {(d1<0.05).sum()} jendela100ms {(d3<0.05).sum()}")
