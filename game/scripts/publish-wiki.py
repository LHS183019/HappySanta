"""Build the handbook and review changes against a fresh GitHub Wiki checkout."""
import os
from pathlib import Path
from subprocess import CalledProcessError, TimeoutExpired, check_output, run
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
REMOTE = "git@github.com:LHS183019/HappySanta.wiki.git"
HOME = "https://github.com/LHS183019/HappySanta/wiki"


def publish():
    os.chdir(ROOT)
    run([sys.executable, "game/scripts/build-wiki.py"], check=True)
    print("本地预览", ROOT / "docs/wiki-preview.html", flush=True)
    with TemporaryDirectory(prefix="HappySanta-Wiki-") as tmp:
        # Clone only the wiki. Never stage or push the game's main branch.
        # Reuse previously downloaded images when possible. The remote HEAD
        # still decides which revision is checked out and reviewed.
        cache = ROOT / "game/dist/HappySanta.wiki"
        reference = ["--reference-if-able", str(cache)] if (cache / ".git").is_dir() else []
        run(["git", "clone", "--progress", *reference, REMOTE, tmp], check=True, timeout=300)
        path = Path(tmp).resolve()
        git = ["git", "-C", str(path)]
        with ZipFile("HappySanta-Wiki.zip") as archive:
            names = archive.namelist()
            for name in names:
                target = path / name
                if (not target.resolve().is_relative_to(path) or target.is_symlink()
                        or target.parent.is_symlink() or ".git" in target.parts):
                    raise ValueError(f"目标路径异常，停止导入 {name}")
                target.parent.mkdir(exist_ok=True, parents=True)
                target.write_bytes(archive.read(name))
        run([*git, "add", "--", *names], check=True)
        diff = [*git, "--no-pager", "diff", "--cached"]
        if not check_output([*diff, "--name-only"]):
            print("线上 Wiki 已是最新版本，无需推送。", HOME)
            return
        run([*diff, "--check"], check=True)
        run([*diff, "--", "*.md"], check=True)
        run([*diff, "--stat"], check=True)
        print("请检查上方差异，特别是直接在 GitHub 上修改过的内容。")
        print("本次仅更新同名页面和图片，保留其他文件。发布到", HOME)
        if input("输入 PUSH 并回车发布，直接回车仅保留本地预览和压缩包。\n> ").strip() != "PUSH":
            print("已取消发布。")
            return
        run([*git, "commit", "-m", "更新圣诞夜班百科"], check=True)
        run([*git, "push", "origin", "HEAD"], check=True)
        print("已发布", HOME)


if __name__ == "__main__":
    try:
        publish()
    except (CalledProcessError, TimeoutExpired, OSError, ValueError, EOFError, KeyboardInterrupt) as exc:
        print("未完成发布。请检查上方提示和 GitHub SSH 连接，再重新运行。", exc)
        sys.exit(1)
