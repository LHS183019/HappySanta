<div align="center">

![圣诞夜班 · 铃声一响，别回头](docs/art/cover.png)

# 🎄无敌恐怖圣诞杀手🎅

*你在陌生的圣诞工厂醒来，身边放了一份「好孩子」行动清单。*
*想办法逃出工厂，但要小心别被恐怖 ■■■■ 抓到你。*

[线上游玩故事模式](https://lhs183019.github.io/HappySanta/)　|　[下载最新联机版本](https://github.com/LHS183019/HappySanta/releases)　|　[游戏百科](https://github.com/LHS183019/HappySanta/wiki)

</div>

| 模式 | 从这里开始 |
| --- | --- |
| 单人剧情模式 | [浏览器直接开始](https://lhs183019.github.io/HappySanta/)，或解压仓库后双击根目录 `index.html` |
| 多人非对抗竞争模式 | 2～5 人，一名追捕者对抗至多四名幸存者。房主解压 [联机版安装包](https://github.com/LHS183019/HappySanta/releases)，给同局域网的朋友发送邀请 |

## 联机模式

<div align="center">

![实机画面](wiki/images/lobby.jpg)

[完整联机手册](game/LAN.md)　|　[技能和道具速查](https://github.com/LHS183019/HappySanta/wiki/Match)

</div>

### 创建房间和加入房间

暂时只支持 IPv6 联机

1. **房主**在 Windows 安装 [Node.js](https://nodejs.org/en/download)（建议 22.12 或更新的 LTS），完整解压联机包。双击 `联机开房.cmd`，保持终端开启。浏览器未自动打开时，复制终端里的房主专用地址到自己浏览器。
2. **邀请朋友** 输入昵称创建房间，在大厅复制正在使用的 WLAN 或有线网卡邀请，把大厅里的邀请发给朋友。
3. **访客** 在可直连的同一局域网中用浏览器打开本次邀请，输入不同的昵称。普通直连加入无需安装 Node.js。
4. **选角** 默认房主当追捕者，房主可以换位，幸存者看不到追捕者选了谁。全员确认前可取消确认重新选角。
5. **开始游戏！**

| 常见问题 | 试试 |
| --- | --- |
| 同一校园网仍提示 IPv6 前缀不同 | 房主用 `联机开房-校园网.cmd` 重开，发新邀请。访客打开链接后会向房主的终端报出申请，房主核对后访客刷新 |
| 地址以 `fe80:` 开头 | 访客也安装 Node.js、解压联机包，双击 `联机加入.cmd` 粘贴完整邀请 |
| 只有虚拟网卡、一直超时 | 检查实际网卡的 IPv6、访客网络隔离、代理和房主防火墙。默认 TCP 端口为 12255。换用双方可以互访的网络 |
| 曾经能玩，今天链接打不开 | 重启房主服务后旧邀请会失效。短暂断线可先刷新原标签页，终端已经关闭则重新开房 |
| 画面或转向不舒服 | 在大厅设置或对局中按 `Esc` 调整滤镜、鼠标灵敏度。多人菜单不会暂停其他人 |

如果用普通链接无法连上时，可以尝试使用以 `fe80:` 开头的地址的联机方法。

## 资料与开发

[如何管理 GitHub Wiki](docs/wiki-guide.md)　·　[联机实测与复测方法](docs/bench/README.md)

源码开发需要 Node.js 与 npm。在仓库根目录执行以下命令，可从源码启动联机服务。

```powershell
Set-Location game
npm ci
npm run lan
```

单人开发预览用 `npm run dev`。修改联机代码后用 `npm run build:lan` 重新构建。已解压的联机包可以直接用启动脚本运行。
