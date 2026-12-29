"""Build short mono one-shots from the local field recordings."""
from pathlib import Path
import wave
import numpy as np

root = Path(__file__).resolve().parents[1]
def cut(name, source, start, length):
    with wave.open(str(root.parent / 'SFX' / (source+'.wav'))) as src:
        assert src.getsampwidth()==2 and src.getframerate()==44100
        src.setpos(round(start*44100))
        raw=src.readframes(round(length*44100))
        a=np.frombuffer(raw,'<i2').reshape(-1,src.getnchannels()).mean(axis=1)
    a-=a.mean()
    a[:110]*=np.linspace(0,1,110)
    a[-1450:]*=np.linspace(1,0,1450)
    a=np.convolve(a,[.05,.25,.4,.25,.05],mode='same')[::2]
    with wave.open(str(root / 'audio' / (name+'.wav')),'wb') as dest:
        dest.setparams((1,2,22050,0,'NONE',''))
        dest.writeframes((a*(26500/max(abs(a)))).astype('<i2').tobytes())

for key,recording,times in [
    ('hard','坚硬脚步',[2.55,3.69,5.62]),
    ('soft','没那么坚硬脚步',[.16,.67,1.69]),
    ('wood','木板脚步',[1.48,2.24,4.36])]:
    for n,t in enumerate(times):
        cut(key+str(n+1),recording,t-.065,.34 if key=='hard' else .46)
cut('lightOn','开手电',0,.3)
cut('lightOff','关手电',0,.35)
cut('push','开门',.12,.88)
cut('shut','关门',.12,1.28)
cut('unlatch','开柜子',0,.85)
cut('relatch','关柜子',0,1.2)
cut('pray','glass_ping_small',0,1.3)
cut('wrap','paper_move',0,1.1)
cut('pursuit','巡逻铃声',.15,1.55)
