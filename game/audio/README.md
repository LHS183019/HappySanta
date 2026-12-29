# 夜班录音带

在标题页、候场室或暂停页打开「录音带」。切换分类，点名称试听，再点停止。中列上传本地 WAV 或 MP3，右侧「还原」恢复原始素材或清空未配音的槽位。录音保存在本机浏览器的 IndexedDB 中，按来源隔离，不向房主或其他客户端上传。同来源同名槽位共用替换。换端口、换浏览器或使用隐私模式可能需要重新导入。

本次新拟音全部由 [cut-foley.py](../scripts/cut-foley.py) 从项目根目录 SFX 裁切，保留旧的占位音、人声和配乐。表中省略 WAV 扩展名。录音混音及触发逻辑见 [mixer.ts](../src/mixer.ts) 和 [lan.ts](../src/lan.ts)。

## 单人模式

| 触发 | 对应文件 |
| --- | --- |
| 环境配乐、礼盒 | score.mp3、lid |
| 工厂主地面、杂物间、休息室、茶水间、盥洗室、洗手间、档案走廊、备件库、配电间 | hard1–3 |
| 包装耗材库、退件检查、退信处、打单室、维修间、暂存间，另含纸嫁夜 | wood1–3 |
| 员工通道、更衣室、档案室、调度办公室、交班廊、装卸值班室、司机签收处 | soft1–3 |
| Jane 长靴、青蒸鞋跟、老周拖步 | boot、heel、drag |
| 进柜、出柜、开门、关门、升闸 | unlatch、relatch、push、shut、liftGate |
| 展开、收起清单，开灯、关灯、低电量 | listOpen、fold、lightOn、lightOff、sputter |
| 星灯、树、姓名联、住址联 | pickupB、success、pickupA、pickupB |
| 压印、拉闸、剪票、登车 | stamp、switch、punch、boat |

## 多人模式

| 触发 | 对应文件 |
| --- | --- |
| 环境、地面和追猎者脚步、进出柜 | 同单人模式。脚步按落脚位置挑选，连续两步避免同一段 |
| 侧室房门开、关，放行 | swingDoor、latchDoor、liftGate |
| 礼盒、拾取、完成、两联、压印、剪票、登车 | lid、pickupB、success、pickupA / pickupB、stamp、punch、boat |
| 追击循环、校准预警 | pursuit（巡逻铃声）、warning（巡逻铃声2 片段） |
| 挥击、击中、套袋、扎口 | blade、slam、wrap、fold |
| 祈祷起音、维修、校准失败、治疗 | pray、lever、sputter、listOpen |

## 终战

| 触发 | 对应文件 |
| --- | --- |
| 背景、出剑与蓄力、投掷、重击 | score.mp3、blade、egg、slam |
| 翻滚、切阶段、解封、落地、胜利 | 不使用清单或大闸音。部分撞击共用 slam |

## 角色语音

旧笑声、哼唱、报数及奶啸仍可替换。单人发现、捕获、跳盒、合体及战斗台词，六位追猎者的登场、攻击、搜柜，老许砸设备、老王隐身，以及幸存者受伤、入柜、念经均有独立上传位。空位不播放。念经推荐首尾能衔接的干声，在祈祷和赎罪期间按人物位置循环，12 米外静音。

旧占位素材来自 [配乐脚本](../scripts/score.mjs)、[拟音脚本](../scripts/foley-bank.mjs) 和系统占位语音。心跳等旧效果仍由 [foley.ts](../src/foley.ts) 生成。本次没有生成新配音。构建读取已裁切的音频，不需运行原占位脚本。
