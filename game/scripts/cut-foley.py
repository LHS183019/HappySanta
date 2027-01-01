"""Trim local 16/24-bit PCM recordings. No synthesized replacements."""
from pathlib import Path
import wave
import hashlib
import json
import numpy as np

root = Path(__file__).resolve().parents[1]
manifest = root / 'audio' / 'sources.json'
old = json.loads(manifest.read_text(encoding='utf8')) if manifest.exists() else {}
entries = {}
def digest(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()

def current(name, f, ext, start, length, fx=''):
    dest = root/'audio'/(name+'.'+ext)
    spec = dict(source=f.relative_to(root.parent/'SFX').as_posix(), sha256=digest(f),
                start=start, length=length, filter=fx)
    entries[dest.name] = spec
    if dest.exists() and old.get(dest.name) == spec:
        # Preserve hand-edited clips when the input and edit points haven't changed.
        return True
    print(dest.name, flush=True)
    return False

def cut(name, source, start=0, length=30):
    if current(name, root.parent/'SFX'/(source+'.wav'), 'wav', start, length): return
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
cut('penanceStart','有一些坏事发生了',0,.879)
cut('liftGate','地图大闸开',.04,7.5)
cut('punch','剪票根',1.49,.95)
cut('stamp','压印机',.035,1.4)
cut('switch','拉动电闸拉杆')
cut('pickupA','捡东西1')
cut('pickupB','捡东西2')
cut('success','完成了什么')
cut('listOpen','查看和收起清单')
cut('swingDoor','开关非滑动门的声音',0,1.23)
cut('latchDoor','开关非滑动门的声音',1.82,.94)

# FFmpeg reads the phone recordings and downmixes the combat/footstep takes.
import subprocess
def extract(key, source, start=0, length=120, fx='anull'):
    f, = (root.parent/'SFX').glob(source)
    if current(key, f, 'mp3', start, length, fx): return
    audio=subprocess.check_output(['ffmpeg','-v','error','-ss',str(start),'-i',str(f),
        '-t',str(length),'-af',fx,'-ac','1','-ar','24000','-f','f32le','pipe:1'])
    a=np.frombuffer(audio,'<f4').copy()
    a[:48]*=np.linspace(0,1,48)
    a[-600:]*=np.linspace(1,0,600)
    a*=.81/np.max(np.abs(a))
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar','24000','-i','pipe:0',
        '-b:a','80k',str(root/'audio'/(key+'.mp3'))],input=a.tobytes(),check=True)

for i,t in enumerate([.68,1.36,1.98],1):
    extract('heels'+str(i),'鬼脚步声/*/高跟鞋.wav',t-.055,.45)
    extract('boots'+str(i),'鬼脚步声/*/*00'+str(i)+'.wav',0,.56)
for k,s in [('slash','挥舞剑（短）'),('longSword','挥舞剑（长）'),('blunt','挥舞钝器（短）'),
            ('longBlunt','挥舞钝器（长）'),('whip1','挥舞长鞭1'),('whip2','挥舞长鞭2'),
            ('impact','锐器击中'),('thud','钝器击中'),('crack','鞭子击中')]:
    extract(k,'战斗相关/'+s+'.wav',.18 if k=='longBlunt' else 0,1.45)
# The spoken launch starts around 1.01 s. Fade the impact tails for successive shots.
extract('egg','战斗相关/发射奶弹.m4a',.989,.465)
extract('eggHit1','战斗相关/奶弹命中1.wav',0,1.55,'afade=t=out:st=0.74:d=0.8')
extract('eggHit2','战斗相关/奶弹命中2.wav',0,1.60,'afade=t=out:st=0.82:d=0.77')
extract('dodge1','战斗相关/闪避1.wav',0,.325)
extract('dodge2','战斗相关/闪避2.wav',0,.36)
for key,stem,t,d in [
    ('pain0','奶格玛受击',0,1.13),('down0','奶格玛倒地',.06,.8),
    # Both cow files are the same take. Isolate the moo and the call for mum.
    ('pain1','牛来受击',4.16,1.73),('down1','牛来倒地',.19,4.11),
    ('pain2','奶蛙受击',.04,1.15),('down2','奶蛙倒地',2.60,1.91),
    ('breath','躲柜里呼吸声',0,14),
    ('attack6','老许/老许挥刀1',.75,1.34),('attack6b','老许/老许挥刀2',.67,1.27),
    ('search6','老许/老许开柜',1.43,2.75),
    ('idle6a','老许/老许默认语音1',.65,7.45),('idle6b','老许/老许默认语音2',.67,9),
    ('idle6c','老许/老许默认语音3',.66,2.45)]:
    extract(key,'语音包/'+stem+'*',t,d)
extract('chant','语音包/奶龙经*.m4a',.2,105,
        'highpass=f=160,afftdn=nr=14:nf=-39,lowpass=f=6400,aecho=0.8:0.75:48|114|187:0.28|0.16|0.08')
cut('adjust','拉动电闸拉杆',.02,.4)
cut('calibrate','剪票根',1.74,.38)
cut('errorClick','开关非滑动门的声音',0,.38)

extract('frogCry','语音包/蛙啸.mp3',0,3.98,'afade=t=out:st=2.65:d=1.33')
for key,stem,a,b in [
    ('close6','老许/老许开柜',4.54,4.98),
    ('stunShared','Jane青蒸老周/多人模式/三人共用被蛋砸',.55,1.53),
    ('stun6','老许/老许被蛋砸',1.56,2.33),
    ('stun7','老王/老王被蛋砸1',0,4.07),('stun7b','老王/老王被蛋砸2',0,4.16),
    ('stun7c','老王/老王被蛋砸3',.12,4.10),('stun7d','老王/老王被蛋砸4',.33,3.91),
    ('stun8','老潘/老潘被蛋砸',.65,3.21),
    ('execute6','老许/老许处决',.57,3.65),('execute7','老王/老王处决',0,5.46),
    ('execute8','老潘/老潘处决',.6,4.66),
    ('hit6','老许/老许命中1',.61,2.25),('hit6b','老许/老许命中2',.2,1.87),
    ('hit6c','老许/老许命中3',.17,1.85),
    ('breach6','老许/老许砸门1',.53,5.22),('breach6b','老许/老许砸门2',.55,4.97),
    ('device6','老许/老许砸设备1',.45,4.1),('device6b','老许/老许砸设备2',.76,4.66),
    ('intro8','老潘/老潘登场',.49,4.48),('attack8c','老潘/老潘挥刀3',.32,2.52),
    ('breach8c','老潘/老潘砸板3',.57,7.75),
    ('smashXu','老许/老许砸板',1.08,1.91),('smashXub','老许/老许砸板2',.88,1.63),
    ('reveal7','老王/老王解除隐身',.53,1.67),('reveal7b','老王/老王解除隐身2',.38,2.84),
    ('search8','老潘/老潘开柜',.04,3.4),
    ('hit7','老王/老王命中1',0,2.19),('hit7b','老王/老王命中2',.7,4.34),
    ('hit8','老潘/老潘命中',.58,4.31),('hit8b','老潘/老潘命中2',.08,1.35),
    ('hit8c','老潘/老潘命中3',1.13,3.98),
    ('breach8','老潘/老潘砸门1',.45,3.23),('breach8b','老潘/老潘砸门2',.70,5.63),
    ('packed8b','老潘/老潘扎袋子2',.64,3.53),
    ('packed8','老潘/老潘扎袋子',.94,6.81),
    ('attack8','老潘/老潘挥刀1',.88,1.7),('attack8b','老潘/老潘挥刀2',.397,1.53),
    ('idle7a','老王/老王默认语音1',.41,5.28),('idle7b','老王/老王默认语音2',.4,27.85),
    ('idle7c','老王/老王默认语音3',.42,2.88),
    ('idle8a','老潘/老潘默认语音1',.2,4.94),('idle8b','老潘/老潘默认语音2',.69,9.02),
    ('idle8c','老潘/老潘默认语音3',.6,7.59),
    ('breach7','老王/老王砸门1',.38,4.93),('breach7b','老王/老王砸门2',.77,5.68),
    ('breach7c','老王/老王砸门3',.42,3.11)]:
    extract(key,'语音包/'+stem+'.m4a',a,b-a)
# The second phrase is much quieter on the phone take. Lift only the tail.
extract('search7','语音包/老王/老王开柜.m4a',.36,1.878,
        "volume='1+1.55*clip((t-0.50)/0.48,0,1)':eval=frame")
for i,(a,b) in enumerate([(.5,2.31),(.44,2.18),(.55,1.78),(.5,1.74),(.35,2.12),(.34,1.26)]):
    extract('attack7'+['','b','c','d','e','f'][i],f'语音包/老王/老王挥刀{i+1}.m4a',a,b-a)

sisters = '语音包/Jane青蒸老周/'
for key,stem,a,b in [
    ('attack3','Jane挥刀1',.87,1.64),('attack4','青蒸挥刀1',.38,1.52),('attack5','老周挥刀1',.61,1.42),
    ('attackShared','三人共用挥刀1',.51,1.46),('hitShared','三人共用命中',.63,1.59),
    ('hit5','老周命中',.49,1.55),('search4','青蒸开柜',1.84,4.15),
    ('search5','老周开柜',.30,3.10),
    ('idle3a','Jane默认语音',1.09,4.95),('idle3b','Jane老周共用默认语音1',1.11,11.36),
    ('idle4a','青蒸默认语音1',1.73,12.3),('idle5a','老周默认语音',1.55,12.26)]:
    extract(key,sisters+'多人模式/'+stem+'.m4a',a,b-a)
for key,stem,a,b in [
    ('noticeJane','Jane发现玩家',1.48,4.13),
    ('caughtJane','Jane抓人1',.91,2.48),('caughtJaneb','Jane抓人2',.64,2.35),
    ('caughtJanec','Jane抓人3',.43,1.94),
    ('caughtQing','青蒸抓人1',.59,2.65),('caughtQingb','青蒸抓人2',.46,2.29),
    ('yourTurn','青蒸“轮到你了”',.93,2.3),('myTurn','青蒸“轮到我了”1',.75,3.7),
    ('myTurnb','青蒸“轮到我了”2',.74,2.25),('snicker','青蒸偷笑',.46,1.22),
    ('zhouHum','老周哼歌',1.55,12.26),('surprise','老周跳盒',1.92,3.15),('caughtZhou','老周抓人',.72,3.47)]:
    extract(key,sisters+'单人模式/'+stem+'.m4a',a,b-a)
for speed,times in enumerate([
    ('慢速',1.16,2.42,2.55,3.95,4.11,5.4,6.66,7.49),
    ('中速',.84,1.52,1.66,2.32,2.43,2.94,3.17,4.02),
    ('快速',.90,1.27,1.32,1.68,1.7,2.01,2.06,2.83),
    # The final ultra-fast clip contains 一木头人 unbroken. 木 starts 192 ms in.
    ('极快速',1.21,1.65,1.67,1.948,1.948,2.74)]):
    for label,a,b in zip(['three','two','one','freeze'],times[1::2],times[2::2]):
        extract(label+str(speed),sisters+'单人模式/木头人倒数（'+times[0]+'）.m4a',a,b-a)
for key,stem,a,b in [('mergeVoice','合成周静怡1',.92,3.22),('mergeOther','合成周静怡2',1.18,4.08),
                    ('lament','天要亡我大宋',1.36,7.43),('lastStand','战至最后一刻',1.6,8.68),
                    ('regret','终究是做错了',0,1.82),('releaseFrogs','我去把小奶蛙都放回家',.09,4.36),
                    ('schoolLunch','是啊今天吃什么',1.25,5.19)]:
    extract(key,sisters+'剧情台词/'+stem+'.m4a',a,b-a)
# Identical takes share one cut via mixer.recordings (including Jane 1/3).
extract('laugh2',sisters+'单人模式/Jane笑声2.m4a',.56,3.38)
# Use one take per projectile. Compress the first three to fit 370 ms apart.
for i,(a,b) in enumerate([(1.105,1.49),(1.49,1.89),(1.89,2.315),(2.315,2.806)],1):
    extract(f'groundBolt{i}',sisters+'单人模式/一阶段远程飞弹.m4a',a,round(b-a,3),
            f'atrim=duration={round(b-a,3)},atempo=1.18' if i<4 else 'anull')
for key,stem,a,b in [
    ('groundArea','一阶段远程AoE',.54,1.39),
    ('skyBolt1','二阶段远程飞弹',2.29,2.82),
    ('skyBolt2','二阶段远程飞弹',3.10,3.66),
    ('skyBolt3','二阶段远程飞弹',3.93,4.53),
    ('skyRain1','二阶段远程AoE',1.14,2.21),
    ('skyRain2','二阶段远程AoE',3.87,4.68),
    ('skyLand','二阶段落地',.43,1.35)]:
    extract(key,sisters+'单人模式/'+stem+'.m4a',a,round(b-a,3))
extract('giftBell','巡逻铃声2.wav',.04,.257)
extract('rattle','老周箱子抖动*.ogg',.14,.63,'afade=t=out:st=0.45:d=0.17')
extract('hushWang','语音包/老王/老王进入隐身状态*.m4a',.77,1.42)
for key, name in [('persuadeXu','老许'),('persuadeWang','老王'),('persuade','老潘')]:
    extract(key,f'语音包/{name}/{name}说服.m4a')
multi='多人模式专用/'
# The first impact lands ~0.35s into the crate animation. Keep the settling tail.
extract('pileFall',multi+'推倒杂物箱子.wav',.24,2.74)
extract('sip','消耗能量饮料.wav',.055,.55)
# The loud latch is a separate success cue so an interrupted unlock stays quiet.
extract('hatchKey',multi+'开启备用通道（需要剪辑）.wav',.01,2.96)
extract('hatchOpen',multi+'开启备用通道（需要剪辑）.wav',2.97,1.10)
extract('giftPut',multi+'老周放置&拿起礼物盒_需要剪辑.wav',5.185,.405)
extract('giftLift',multi+'老周放置&拿起礼物盒_需要剪辑.wav',9.685,.335)
extract('bandage',multi+'包扎伤口.wav',.1,3)
extract('wrap',multi+'装入麻袋*.wav',0,2.37)
extract('tie',multi+'绑起麻袋*.mp3',7.08,.47)
extract('decorate',multi+'装饰圣诞树_LOOP.wav',.72,16.25)
manifest.write_text(json.dumps(entries,ensure_ascii=False,indent=2,sort_keys=True)+'\n',encoding='utf8')
