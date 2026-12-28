"""Offline, self-contained comparison. Only benchmark data enters the document."""
import base64
import json
from datetime import datetime
from html import escape
from pathlib import Path

NAMES={'main':'正式版','cold':'平行生成','visibility':'視野剔除','binary':'二進位快取'}
STAGES={'launch':'啟動與資源','geometry':'場景建立','setup':'場景設定','mainSubmission':'主畫面指令',
        'postSubmission':'後製指令','firstWaitAndRead':'等待與讀回'}
CSS="""
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 90% 0%,#2e2554,transparent 48%),#0b1020;color:#f3f6ff;font:16px/1.65 "Segoe UI","Microsoft JhengHei",sans-serif;font-variant-numeric:tabular-nums}
main{max-width:1160px;margin:auto;padding:48px 5%}header,section{margin-bottom:30px}h1{font-size:clamp(29px,5vw,50px);margin:10px 0;letter-spacing:.02em}h2{font-size:22px;margin:0 0 16px}
small,p,th,footer{color:#bac4dd}small{display:block;font-size:13px}b{color:#90f0de}.brand{color:#baa6ff;letter-spacing:.18em;font-weight:700;font-size:13px}
section,.card{border:1px solid #ffffff20;border-radius:20px;background:#161e34da;padding:24px}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:24px 0}.card strong{display:block;font-size:26px}.warn{color:#ffcc91}
.scroll{overflow:auto}table{width:100%;border-collapse:collapse;text-align:right;white-space:nowrap}td,th{border-bottom:1px solid #ffffff16;padding:13px 9px}th{font-size:14px;font-weight:500}td:first-child,th:first-child{text-align:left}
.track{display:flex;height:16px;border-radius:6px;overflow:hidden;background:#ffffff0c;margin:6px 0 16px}.track i{display:block}.labels{display:flex;gap:14px;flex-wrap:wrap;margin:20px 0;font-size:13px;color:#d9e2fb}
.labels span:before{content:'';display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--c);margin-right:6px}
select{background:#252c49;color:white;border:1px solid #807ba9;padding:7px;border-radius:8px;font:inherit}
figure{position:relative;aspect-ratio:1.6;margin:16px 0;overflow:hidden;border-radius:12px}
img{display:block;width:100%;position:absolute;inset:0}#split{position:absolute;top:0;height:100%;width:2px;background:white;box-shadow:0 0 7px #000}
input{width:100%;accent-color:#ac94ff}.line{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}footer,small,p{overflow-wrap:anywhere}
@media(max-width:680px){.cards{grid-template-columns:1fr}section,.card{padding:16px}main{padding:26px 4%}}
@media print{body{print-color-adjust:exact}section{break-inside:avoid}.scroll{overflow:visible}table{font-size:10px}td,th{padding:4px}}
"""


def shell(body):
    return f'''<!doctype html><html lang="zh-Hant"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>Vibe Wallpaper · GPU 效能報告</title><style>{CSS}</style><main>
<div class="brand">✦ VIBE WALLPAPER　 /　 GPU LAB</div>{body}
<footer>本機報告　·　{datetime.now().astimezone().isoformat(timespec="seconds")}　·　1440 × 900　·　拉拉與飛行城</footer></main></html>'''


def render(out, result, profiles):
    results=result['results']
    ref=results['main']['median']
    timed={k:v['median'] for k,v in results.items() if v['median'] is not None}
    fastest=min(timed,key=timed.get) if timed else None
    passed=[NAMES[k] for k,v in results.items() if k!='main' and v['eligibleForReview']]
    status='僅供診斷' if result['diagnosticOnly'] else '、'.join(passed)+' 可送審' if passed else '沒有候選版通過'
    gpu=escape(profiles['main']['renderer'])
    drivers='、'.join(escape(str(c['name'])+' · '+str(c['driver'])) for c in result['adapters'])
    count=sum(len(v['samples']) for v in results.values())
    overall=sum(not v['quality'] for v in results.values())
    body=f'''<header><h1>冷啟動與畫質比較</h1><b>{status}</b>　·　目標為每次低於 3 秒，且兩幀與正式版逐像素相同。
    <small>{gpu} · Chromium {escape(profiles['main']['browser'])}</small><small>{drivers}</small></header>
    <div class="cards"><div class="card"><small>最低中位數</small><strong>{NAMES[fastest] if fastest else '無測速資料'}</strong></div>
    <div class="card"><small>共 {count} 次冷啟動</small><strong>{f'{timed[fastest]/1000:.3f} 秒' if fastest else '—'}</strong></div>
    <div class="card"><small>畫質檢查</small><strong>{'全部一致' if not overall else f'{overall} 版待確認'}</strong></div></div>
    <section><h2>各版實測</h2><div class="scroll"><table><thead><tr><th>版本</th><th>每輪秒數</th><th>中位數</th><th>相較正式版</th><th>差異像素<br>首幀 / 次幀</th><th>驗收</th></tr></thead><tbody>'''
    for key,r in results.items():
        m=r['median']
        delta='—' if key=='main' or not ref or m is None else f'{(m/ref-1)*100:+.1f}%'
        marks=' / '.join(f'{t/1000:.3f}' for t in r['samples'])
        pixels=' / '.join(f"{r['diff'][frame]['pixels']:,}" for frame in ('first','next'))
        issues=[]
        if not r['hardware']: issues.append('硬體未驗證')
        if not result['sameDevice']: issues.append('裝置或瀏覽器不同')
        if not r['cacheOK']: issues.append('快取未命中')
        if not r['quality']: issues.append('畫質待確認')
        if not profiles[key]['profile']['first']['shadow']: issues.append('首幀無陰影貼圖')
        if any(t>=3000 for t in r['samples']): issues.append('超過時限')
        verdict='僅供診斷' if result['diagnosticOnly'] else '通過' if r['eligibleForReview'] else '未通過'
        body+=f"""<tr><td>{NAMES[key]}<small>{escape(profiles[key]['commit'][:7])}</small></td>
        <td>{marks}</td><td><b>{f'{m/1000:.3f} s' if m is not None else '—'}</b></td><td>{delta}</td>
        <td>{pixels}</td><td>{verdict}<small>{'、'.join(issues)}</small></td></tr>"""
    body+='''</tbody></table></div><small>時間從按下播放到畫布可見後的兩次動畫回呼。負百分比代表較快。每輪使用新的瀏覽器設定檔，停用場景預載。作業系統和驅動快取可能保留。</small></section>
    <section><h2>時間花在哪裡？</h2><div class="labels">'''
    colors=dict(zip(STAGES,['#77adff','#ae91f8','#fa98bd','#62ddc3','#e6df98','#ffb373']))
    for stage,label in STAGES.items():
        body+=f'<span style="--c:{colors[stage]}">{label}</span>'
    scale=max(r['stages']['firstComplete'] for r in results.values())
    body+='</div>'
    for key,r in results.items():
        times=r['stages']
        slow=max(STAGES,key=lambda s:times[s])
        body+=f'''<div class="line">{NAMES[key]}<small>最久為{STAGES[slow]} {times[slow]:.0f} ms　·　首幀合計 {times['firstComplete']:.0f} ms</small></div><div class="track">'''
        for stage,c in colors.items():
            body+=f'<i title="{STAGES[stage]} {times[stage]:.1f} ms" style="width:{max(0,times[stage]/scale*100):.4f}%;background:{c}"></i>'
        body+='</div>'
    body+='''<small>各版另外執行一次同步讀回診斷，未計入測速。等待與讀回包含佇列、繪製完成等待及像素複製，無法單獨推算 GPU 運算時間。</small></section>
    <section><div class="line"><h2>逐幀畫質比對</h2><div><select aria-label="比較版本" id="variant">'''
    for key in results:
        if key!='main':
            body+=f'<option value="{key}">{NAMES[key]}</option>'
    body+='''</select> <select id="frame" aria-label="選擇畫面"><option value="first">首幀</option><option value="next">下一幀</option></select></div></div>
    <div class="line"><small>左側 · 正式版</small><small id="detail"></small></div>
    <figure><img id="base" alt="正式版"><img id="candidate" alt="候選版"><div id="split"></div></figure>
    <input type="range" aria-label="左右拖曳比對畫質" value="50" id="divider">
    <small>拖曳分隔線下方的滑桿。比較的是兩個相同渲染階段的 RGB 像素，無法涵蓋全部動畫。這份報告測量瀏覽器預覽，不涵蓋桌面程式開機時間。</small></section>'''
    images,lookup={},{}
    for key,r in results.items():
        lookup[key]={}
        for frame in ('first','next'):
            data=(out/f'{key}-profile-{frame}.png').read_bytes()
            idx=images.setdefault(data,len(images))
            lookup[key][frame]=[idx,NAMES[key],r['diff'][frame]['pixels']]
    encoded=['data:image/png;base64,'+base64.b64encode(d).decode() for d in images]
    body+='<script>const images='+json.dumps(encoded)+',lookup='+json.dumps(lookup)+''';
    const el=id=>document.getElementById(id);
    function refresh(){
      const f=el('frame').value,[index,label,diff]=lookup[el('variant').value][f];
      el('base').src=images[lookup.main[f][0]];el('candidate').src=images[index];
      el('detail').textContent='右側 · '+label+' · 差異 '+diff.toLocaleString()+' 像素';
    }
    function split(){const x=el('divider').value+'%';el('split').style.left=x;el('candidate').style.clipPath='inset(0 0 0 '+x+')'}
    el('frame').onchange=el('variant').onchange=refresh;el('divider').oninput=split;refresh();split();</script>'''
    (out/'report.html').write_text(shell(body),encoding='utf-8')


def failed(out,reason):
    text=escape(str(reason))
    (out/'report.html').write_text(shell(f'''<h1>測試未完成</h1><section><h2>本次沒有驗收結果</h2>
    <p>{text}</p><p>請確認使用 Windows x64、Microsoft Edge 穩定版和實體顯示卡，啟用瀏覽器圖形加速，並保持測試視窗在前景。請將整個 ZIP 解壓至可寫入的本機目錄，再重新執行。</p></section>'''),encoding='utf-8')
