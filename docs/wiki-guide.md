# Happy Santa 百科维护手册

[打开线上百科](https://github.com/LHS183019/HappySanta/wiki) · [浏览角色图鉴](https://github.com/LHS183019/HappySanta/wiki/Cast)

## 日常更新只需三步

1. 在项目的 `wiki/` 目录改文字或配图。首页是 `Home.md`，导航是 `_Sidebar.md`。不要直接改生成的 HTML 或压缩包。
2. 在项目根目录双击 [更新游戏百科.cmd](../更新游戏百科.cmd)。它会生成本地预览和 ZIP，再用当前电脑的 GitHub SSH 连接读取最新 Wiki。若没有差异，脚本会直接结束。
3. 查看窗口里的增删内容，有需要时打开 [本地预览](wiki-preview.html)。输入 `PUSH` 并回车才会公开发布，直接回车可以取消。如果网页上有人改过同一篇，请先把想保留的改动合并到本地原稿。改名和删除的旧页面需要单独处理。

需要 Git、Python 3.10 或更新版本，以及有写权限的 GitHub SSH 账号。脚本只推送独立的 Wiki 仓库，不提交游戏主仓库。本地原稿的版本管理仍由主仓库负责。只想构建、不连接 GitHub 时，在项目根目录执行 `python game/scripts/build-wiki.py`。

## 手动发布参考

HappySanta 的 Wiki 已经启用并发布，日常更新可以跳过下列步骤。首次给其他仓库配置时，参见 [GitHub 官方的页面管理说明](https://docs.github.com/en/communities/documenting-your-project-with-wikis/adding-or-editing-wiki-pages)。

## 先在本地看

- 在项目里双击 [wiki-preview.html](wiki-preview.html)，无需启动服务。保留旁边的 `../wiki/images` 文件夹。窄屏点上方目录切换条目。
- 想直接看 Markdown，从 [Home.md](../wiki/Home.md) 进入。源码的相对链接既适合本地，也适合在主仓库浏览。
- [HappySanta-Wiki.zip](../HappySanta-Wiki.zip) 是发布专用包，包含 20 个条目、侧栏、页脚和 17 张正文引用的图片。解压后 `Home.md` 应该就在第一层。导入包内的页面与图片链接面向正式 Wiki，推送前请用本地预览验收。

## 第一次启用

1. 在 [HappySanta 仓库](https://github.com/LHS183019/HappySanta) 进入 **Settings → General → Features**，确认 **Wikis** 勾选。本次只读查询显示开关已开启。如需调整，请用具有管理权限的账号。[Wiki 设置说明](https://docs.github.com/en/communities/documenting-your-project-with-wikis/disabling-wikis)
2. 点 **Wiki**。如果没有任何页面，点 **Create the first page**，保留标题 Home，写一行简介，点 **Save Page**。如果已经有内容，保留现有页面，先克隆并审阅差异。
3. 电脑上准备 Git，使用对该项目有写权限的 GitHub 账号。在 **HappySanta 项目根目录** 打开 PowerShell，首次执行以下命令。它把 Wiki 克隆到主仓库的同级目录，避免把 Wiki 的 Git 历史嵌进游戏项目。

```powershell
git clone https://github.com/LHS183019/HappySanta.wiki.git ../HappySanta.wiki
git -C ../HappySanta.wiki remote show origin
git -C ../HappySanta.wiki status --short --branch
```

检查输出中的 HEAD branch。只有推送到该 Wiki 默认分支的内容会展示，请以实际输出为准。如果克隆报找不到仓库，先确认网页上的初始页已经保存、账号正确。

## 导入与发布

先看 `git status`，如果本地 Wiki 有未提交的编辑，先保存并处理冲突。以下命令会覆盖解压目录中同名的页面和图片，保留其他页面。若此前有网页编辑，先把要保留的内容合并回主仓库的 `wiki/`，再重新生成压缩包。

```powershell
git -C ../HappySanta.wiki pull --ff-only
Expand-Archive -LiteralPath ./HappySanta-Wiki.zip -DestinationPath ../HappySanta.wiki -Force
git -C ../HappySanta.wiki status --short
git -C ../HappySanta.wiki diff
```

核对页面后才执行下面这组发布命令。首次登录可能需要 Git 凭据管理器授权。每行成功后再执行下一行。

```powershell
git -C ../HappySanta.wiki add -- "*.md" images
git -C ../HappySanta.wiki diff --cached --stat
git -C ../HappySanta.wiki commit -m "更新圣诞夜班百科与角色图鉴"
git -C ../HappySanta.wiki push
```

推送后访问 [Wiki 首页](https://github.com/LHS183019/HappySanta/wiki/Home)，从侧栏依次打开 Cast、Egg 和 Finale，核对立绘、截图及返回链接。GitHub 会识别 `_Sidebar.md` 和 `_Footer.md`。[侧栏与页脚说明](https://docs.github.com/en/communities/documenting-your-project-with-wikis/creating-a-footer-or-sidebar-for-your-wiki)

## 新增或改名条目

1. 在主仓库的 `wiki/` 修改 Markdown 或 `images/`。新条目使用简短英文文件名，例如 `Guide.md`，正文首行写中文标题。在现有条目和侧栏加上相对链接。例子为 `[新手页](Guide.md)` 和 `![说明图](images/guide.png)`。
2. 使用 Python 3.10 或更新版本，从项目根目录执行 `python game/scripts/build-wiki.py`。只依赖标准库，会检查站内链接、图片和首页可达性，再更新网页及 ZIP。预览支持本套百科使用的标题、段落、列表、表格、粗体、链接及图片。复杂 Markdown 排版以 GitHub 显示为准。
3. 打开本地网页复核，再重复上节的拉取、导入和提交。改名时检查 Wiki 仓库是否残留旧名页面，确认后自行处置。若推送被拒，先核对远端新增内容，避免强制推送。
4. 构建脚本会为本项目生成完整的 Wiki 页面链接和 GitHub Wiki 图片地址。若迁到其他账号或仓库，先修改构建脚本中的 `repo` 及文中项目入口，再生成一次。[GitHub 的链接与图片说明](https://docs.github.com/en/communities/documenting-your-project-with-wikis/editing-wiki-content)

首次上线已逐页检查 20 个条目和 17 张配图。
