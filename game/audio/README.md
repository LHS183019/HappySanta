# 夜班录音带

在开场或暂停页打开「录音带」。点左列试听，再点一次停止。点中列选本地 MP3 或 WAV，右列「还原」恢复打包音频。两章共用音色，在中国篇会听到更慢的配乐。浏览器的 IndexedDB 保存替换文件。隐私窗口、禁用存储或更换离线文件路径时，替换可能无法保留。试听独立于游戏的静音开关。

| 文件 | 游戏内用途 | 录音建议 |
| --- | --- | --- |
| score.mp3 | 环境配乐，追逐、藏身和报数时降低音量 | 48 秒占位，可换任意长度的无缝循环 |
| laugh.wav | Jane靠近、发现玩家和追逐 | 单次短笑，建议 2 秒内，留出脚步空间 |
| three.wav、two.wav、one.wav | 青蒸依次说三、二、一 | 每个文件一个字，去掉开头空白，建议短于 0.7 秒 |
| freeze.wav | 青蒸说木头人，停止移动，听铃后再走 | 建议 1.3 秒以内 |
| hum.mp3 | 老周在岔路封路时哼唱 | 约 6 秒，单次播放 |
| paper.mp3 | 举起清单 | 短纸响 |
| unlatch.wav、relatch.wav | 进柜、出柜，搜柜时开门与关门 | 各用一段独立的门锁声 |
| press.mp3 | 压印和机械操作 | 短撞击声 |

单人和联机共用音效表，以下文件除特别标注外均为 WAV。

- 硬地、木板、软地各使用三段脚步（hard1–3、wood1–3、soft1–3）。同一材质连续两步不会重复，并有小幅音高变化。录音带中的第一条硬地音保留旧的 walk 存储键。boot、heel、drag 分别是 Jane、青蒸和老周。
- push、shut 是开门和关门。lightOn、lightOff 是手电开关。gate、lid 分别是开闸和礼盒掀盖。
- pursuit、wrap、pray 分别是进入追击、套麻袋、祈祷。挥击、命中、扎口、维修和校准失败默认复用 blade、slam、fold、lever 和 sputter 的素材，可在录音带中单独替换。
- fold 是收清单。star、tree、name、address、cut、lever、boat 对应星灯、点树、两联、剪票、拉闸和登车。
- giggle 是青蒸探头。blade、egg、slam、roar 对应终战的拔剑、投掷、重击及奶娃大笑。

新增拟音由 [cut-foley.py](../scripts/cut-foley.py) 从项目根目录的 SFX 录音中裁切。构建只依赖已裁好的文件。

要给其他人分发自定义音频，请在此目录按原格式、原文件名替换，回到 game 目录运行 `npm run build`。如果试听仍是旧版，请先点对应音轨的「还原」，浏览器内的版本优先。

占位配乐、合成哼唱及拟音的生成代码见 [score.mjs](../scripts/score.mjs)，中文报数及笑声使用 [系统合成语音](../scripts/voice-placeholders.ps1)。它们没有使用照片中人物的声音。重新运行生成脚本会覆盖对应的占位素材。混音、触发条件与各轨音量在 [mixer.ts](../src/mixer.ts)。新增的笑声来自[系统合成语音](../scripts/night-cues.ps1)，其余新增拟音来自[音效脚本](../scripts/foley-bank.mjs)。心跳、铃声和部分事件短音由 [foley.ts](../src/foley.ts) 实时合成。已移除旧版的常驻低音及定时响起的扫频风声。
