"""Trim local 16/24-bit PCM recordings. No synthesized replacements."""
from pathlib import Path
import wave
import numpy as np

root = Path(__file__).resolve().parents[1]
def cut(name, source, start=0, length=30):
    with wave.open(str(root.parent / 'SFX' / (source+'.wav'))) as src:
        rate=src.getframerate()
        src.setpos(round(start*rate))
        raw=src.readframes(round(length*rate))
        if src.getsampwidth()==3:
            triples=np.frombuffer(raw,'u1').reshape(-1,3)
            a=np.pad(triples,((0,0),(1,0))).view('<i4')
        else:
            assert src.getsampwidth()==2
            a=np.frombuffer(raw,'<i2')
        a=a.reshape(-1,src.getnchannels()).mean(axis=1)
    a-=a.mean()
    # Windowed sinc antialiasing for the 96 kHz field recordings.
    x=np.arange(-48,49)
    kernel=np.sinc(.92*22050/rate*x)*np.hanning(len(x))
    a=np.interp(np.arange(0,len(a),rate/22050),np.arange(len(a)),np.convolve(a,kernel/kernel.sum(),'same'))
    a[:65]*=np.linspace(0,1,65)
    a[-720:]*=np.linspace(1,0,720)
    with wave.open(str(root / 'audio' / (name+'.wav')),'wb') as dest:
        dest.setparams((1,2,22050,0,'NONE',''))
        dest.writeframes((a*(26300/max(abs(a)))).astype('<i2').tobytes())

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
cut('relatch','关柜子',.58,1.77)
cut('pursuit','巡逻铃声',.34,10.9)
cut('warning','巡逻铃声2',2.72,.29)
cut('liftGate','地图大闸开',.04,7.5)
cut('punch','剪票根',1.49,.95)
cut('stamp','压印机',.035,1.4)
cut('switch','拉电闸')
cut('pickupA','捡东西1')
cut('pickupB','捡东西2')
cut('success','完成了什么')
cut('listOpen','查看清单')
cut('swingDoor','开关非滑动门的声音',0,1.23)
cut('latchDoor','开关非滑动门的声音',1.82,.94)
