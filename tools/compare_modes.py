"""Build an offline comparison from the two modes-browser capture runs."""
import base64
import io
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
temp = Path(os.environ["TEMP"])
names = "流光 心象 群唱 回環 微境 浮名 繪光 莫奈 雲階 時計 商籟 靜止 凝彩 傾訴 月箋".split()
ids = "classic cadenza cappella claddagh diorama fume lumiere monet partita pendolo sonnet still tempera tilt letter".split()

def image(label, width, mode):
    with Image.open(temp / f"folia-modes-{label}-{width}" / f"{mode}.png") as im:
        data = io.BytesIO()
        im.convert("RGB").save(data, "JPEG", quality=93, subsampling=0)
        return "data:image/jpeg;base64," + base64.b64encode(data.getvalue()).decode()

html = """<!doctype html><html lang="zh-Hant"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Folia · 15 種沉浸模式實測</title>
<style>
body{background:#121117;color:#fff7e6;font:16px system-ui;margin:3vh auto;width:min(96%,1500px)}
header,nav,main{display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap}
header{justify-content:space-between}h1{font-size:clamp(18px,3vw,26px)}
button{font:inherit;color:inherit;background:#292630;border:0;padding:.52em .82em;border-radius:6px;cursor:pointer}
[aria-pressed=true]{background:#f6d3a1;color:#2c1722}
nav{margin:14px 0}figure{margin:0;width:calc(50% - 4px)}img{width:100%;display:block}
.mobile figure{max-width:min(390px,31vh)}
figcaption,p{text-align:center;color:#cec3c9;font-size:14px;padding:8px}
@media(max-width:740px){main:not(.mobile) figure{width:100%}button{font-size:14px}}
</style><header><h1>Folia　歌詞排版對照</h1><div><button aria-pressed="true">桌面</button> <button aria-pressed="false">手機</button></div></header>
<nav aria-label="歌詞模式"></nav><main>
<figure><figcaption>改版前</figcaption><img alt="改版前"></figure>
<figure><figcaption>改版後</figcaption><img alt="改版後"></figure></main>
<p>繪光沿用原版　／　同一組模擬音訊與逐字歌詞　／　潛影　／　00:23.1　／　← → 切換模式</p>
<script>
const data=DATASET;
let mode=0,screen=0;
const names=Object.keys(data);
names.forEach((name,i)=>{
 const b=document.createElement('button');b.textContent=name;
 b.onclick=()=>{mode=i;render()};document.querySelector('nav').append(b);
});
document.querySelectorAll('header button').forEach((b,i)=>b.onclick=()=>{screen=i;render()});
function render(){
 document.querySelector('main').classList.toggle('mobile',!!screen);
 document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',mode===i));
 document.querySelectorAll('header button').forEach((b,i)=>b.setAttribute('aria-pressed',screen===i));
 document.querySelectorAll('img').forEach((img,i)=>img.src=data[names[mode]][screen][i]);
}
document.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){mode=(mode+(e.key==='ArrowRight'?1:-1)+names.length)%names.length;render()}};
render();
</script></html>"""
if __name__ == "__main__":
    import json
    # Contact sheet of the actual browser captures, with mode names outside the frames.
    sheet = Image.new("RGB", (1600, 5*390+32), "#100f14")
    pen = ImageDraw.Draw(sheet)
    font = ImageFont.truetype(str(Path(os.environ["WINDIR"])/"Fonts/msjh.ttc"), 24)
    for i,(name,mode) in enumerate(zip(names,ids)):
        x,y = 24+(i%3)*524, 22+(i//3)*390
        with Image.open(temp / "folia-modes-after-1200" / f"{mode}.png") as capture:
            sheet.paste(capture.resize((504,319), Image.Resampling.LANCZOS),(x,y))
        pen.text((x+4,y+329),f"{i+1:02}    {name}",font=font,fill="#f4d6ac")
    sheet.save(root/"docs/lyric-overview.jpg",quality=94,subsampling=0)
    data = {name: [[image(label, width, mode) for label in ("before", "after")]
                   for width in (1200, 390)] for name, mode in zip(names, ids)}
    (root / "docs/modes-comparison.html").write_text(html.replace("DATASET", json.dumps(data)), encoding="utf-8")
