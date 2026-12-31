'use strict';
let ST,VS,PT,TK
function jumpPanel(key){
 stop()
 if(key==='visible'){S.rs='hs';return page('remote')}
 S.eval=key;page('metrics')
}
function researchLinks(){
 const items=[['storm','waves','3 米高浪检验','四站高浪误差降低 '+pct(1-V4.test.v4.highMae/V4.test.v3.highMae)],['visible','scan-line','可见光估高','逐景对照 '+VS.test+' 组影像与浮标实测']]
 if(PT)items.push(['pingtan','map-pin','平潭实测','查看 3 号浮标及 '+TK[0].n+' 次卫星过境'])
 items.push(['farm','anchor','风场附近','11 个机位与 96 条漂流浮标实测'])
 return '<div class="quad mt">'+items.map(([key,icon,t,s])=>'<button class="card shortcut" data-panel="'+key+'"><span class="chipicon">'+ic(icon,20)+'</span><span><b>'+t+'</b><small>'+s+'</small></span>'+ic('arrow-right',16)+'</button>').join('')+'</div>'
}
const rawnum=(v,n=3)=>v==null?'—':fmt(v,n)
const ratio=v=>v==null?'—':pct(v)
const newName='风场增强'
function highPage(){
 const d=ST[S.period],full=d.all,all=S.risk==='overall',ix=all?null:+S.risk-1
 const g=all?full:d.leads[ix],now=g.storm,old=g.joint,q=g.screen
 let html=intro('高浪检验 · 风场增强 V2','四站实测 ≥ 3 m　·　历史回测',evalSwitch())
 html+='<div class="between evidenceBar"><div class="row">'+pills('period',{test:'2026 年 1–11 月',dec:'12 月 1–28 日'})+sel('risk',[['overall','全部时效'],...range(24).map(i=>[i+1,'+'+(i+1)+' h'])])+'</div><span class="dim">'+cnt(d.n)+' 次起报　·　'+cnt(now.high)+' 对高浪样本　·　UTC 分期</span>'+btn('stormCSV','导出比较','download')+'</div>'
 html+='<div class="quad metricCards mt">'+card('高浪平均绝对误差',fmt(now.highMae,3),'m','原模型 '+fmt(old.highMae,3)+' m · 降低 '+pct(1-now.highMae/old.highMae),true)+card('高浪召回率',pct(now.recall),'','原模型 '+pct(old.recall)+' · 命中 '+cnt(now.hits)+' 对')+card('误报占比',pct(now.far),'','原模型 '+pct(old.far)+' · 误报 '+cnt(now.false)+' 对')+card('全部海况 MAE',fmt(now.mae,4),'m','原模型 '+fmt(old.mae,4)+' m')+'</div>'
 const measure=S.measure==='recall'?'recall':'highMae'
 const lines=[['storm',newName,green],['joint','原联合模型',blue],['persist','持续性',gold,true]].map(([k,n,c,dash])=>[n,c,d.leads.map(v=>v[k][measure]*(measure==='recall'?100:1)),dash])
 html+='<div class="flow mt"><div class="card pad"><div class="between"><h2>提前量的影响</h2>'+pills('measure',{highMae:'高浪 MAE / m',recall:'召回率 / %'})+'</div><div class="mt">'+lg(lines.map(([n,c,,v])=>[n,c,v?'dash':'']))+'</div>'+chart(lines,{cur:ix,action:'highLead',h:218})+'<small>点选曲线可核对各时效。统计共 '+cnt(full.uniqueHigh)+' 个不同高浪站时，同一次天气过程可对应多次起报。</small></div>'
 html+='<div class="card pad"><div class="between"><h2>命中、漏报与误报</h2>'+tag(all?'全部时效':'+'+(ix+1)+' h')+'</div><div class="mt">'+table(['判据','命中','漏报','误报','召回率','误报占比','CSI'],[['storm','增强点值'],['joint','原联合'],['ablate','移除风预报'],['persist','持续性'],['screen','增强上界']].map(([k,n])=>[n,...['hits','miss','false'].map(f=>cnt(g[k][f])),pct(g[k].recall),pct(g[k].far),fmt(g[k].csi,3)]),0)+'</div><p class="sub tight">上界用于扩大筛查范围。它能找回 '+pct(q.recall)+' 的高浪，同时 '+pct(q.far)+' 的筛出结果为误报。CSI 为命中数除以命中、漏报和误报之和。</p></div></div>'
 html+='<div class="flow mt"><div class="card pad"><div class="between"><h2>各站高浪误差　<span class="dim">m</span></h2>'+tag('1–24 h 合计')+'</div><div class="mt">'+table(['浮标','高浪站时','原模型','风场增强','召回率','误报占比'],d.sites.map((s,i)=>[B.name[i],s.uniqueHigh,fmt(s.joint.highMae,3),fmt(s.storm.highMae,3),ratio(s.storm.recall),ratio(s.storm.far)]))+'</div><p class="sub tight">上次实测低于 3 米、随后达到 3 米的 '+cnt(d.rising.storm.high)+' 对中，增强模型召回 '+pct(d.rising.storm.recall)+'，原模型为 '+pct(d.rising.joint.recall)+'。</p></div>'
 html+='<div class="card pad"><div class="between"><h2>马祖峰值复盘</h2>'+tag(bj(d.maxCase[0].at)+' 北京时间',true)+'</div><div class="mt">'+table(['提前量','浮标实测','原模型','风场增强','增强偏差'],d.maxCase[0].rows.filter(a=>[1,6,12,24].includes(a.lead)).map(a=>['+'+a.lead+' h',fmt(a.obs),fmt(a.joint),fmt(a.storm),fmt(a.storm-a.obs)]))+'</div><p class="tip warn tight">'+(S.period==='test'?'在最高浪出现前 12 小时，模型依然明显低估。':'本月整体误报占比较前一阶段高。')+' 3 米为研究阈值，不能据此放行或发布预警。</p></div></div>'
 html+='<div class="card pad mt"><div class="between"><h2>为什么要加入早先发布的风预报</h2>'+btn('showBuoy','查看四站预报','arrow-right')+'</div><p class="sub tight">原模型主要从过去的海况推断增浪。新版还读取名义提前 24 和 48 小时生成的 GFS 风速、风向与气压预报。输入的预报起算时刻最晚为本次起报前 8 小时。移除这组信息并重训后，高浪 MAE 为 '+fmt(g.ablate.highMae,3)+' 米。实际资料到达时间无法从拼接档案完全还原。</p><p class="sub tight">按 2026 年 1–11 月的有效时间分成 7 天区块重采样，增强模型减原模型的高浪误差差值 95% 区间为 '+ST.blocks.highMae.map(x=>fmt(x,3)).join(' 至 ')+' 米。12 月另用气象署原始 XML 检验，误报占比从 '+pct(ST.dec.all.joint.far)+' 升至 '+pct(ST.dec.all.storm.far)+'。</p></div>'
 return html
}
function stormCSV(){
 const rows=[['时段 UTC','分组','模型','高浪实际','命中','漏报','误报','召回率','误报占比','CSI','高浪MAE m','总体MAE m']]
 for(const key of ['test','dec']){
  const d=ST[key]
  for(const [n,g]of [['全部时效',d.all],['起报前低于3米',d.rising],...d.leads.map((g,i)=>['+'+(i+1)+'h',g]),...d.sites.map((g,i)=>[B.name[i],g])])
   for(const [k,label] of Object.entries({storm:newName,joint:'原联合',persist:'持续性',ablate:'移除早期风场',screen:'区间上界'})){
    const v=g[k];rows.push([key==='test'?'2026年1–11月':'2026年12月1–28日',n,label,v.high,v.hits,v.miss,v.false,v.recall,v.far,v.csi,v.highMae,v.mae])
   }
 }
 csv('3米高浪检验',rows)
}
function remoteSwitch(){return pills('rs',{hs:'可见光估高',opt:'可见光频谱',sat:'测高过境'})}
const ext=(url,label)=>'<a href="'+encodeURI(url)+'" target="_blank" rel="noopener">'+label+' ↗</a>'
function scatter(h){
 const max=3.25,x=v=>40+v/max*378,y=v=>217-v/max*204
 return '<svg viewBox="0 0 441 250" class="scatter" role="img" aria-label="可见光估高和同期实测对照，横轴为实测，纵轴为估计"><g fill="#5e7581" font-size="11">'+[0,1,2,3].map(v=>'<path d="M40 '+y(v)+' H418 M'+x(v)+' 13 V217" stroke="#dce7eb" stroke-dasharray="3 3"/><text x="27" y="'+(y(v)+4)+'" text-anchor="end">'+v+'</text><text x="'+x(v)+'" y="233" text-anchor="middle">'+v+'</text>').join('')+'<text x="38" y="12">估计 / m</text><text x="405" y="247" text-anchor="end">实测 / m</text></g><path d="M40 217 L418 13" stroke="#8299a9" stroke-dasharray="4 4"/>'+VS.rows.map(z=>'<circle cx="'+x(z.obs)+'" cy="'+y(z.pred)+'" r="3.5" fill="'+(z.id===h.id?green:'#7196b7')+'" opacity="'+(z.id===h.id?.85:.36)+'"><title>'+z.name+'　'+z.date+'　实测 '+fmt(z.obs)+' m　估计 '+fmt(z.pred)+' m</title></circle>').join('')+'<circle cx="'+x(h.obs)+'" cy="'+y(h.pred)+'" r="6" stroke="#bc651c" stroke-width="2" fill="#ffc780"/></svg>'
}
function opticalHeight(){
 const v=VS,q=v.cases[+S.scene],err=q.pred-q.obs
 let html=intro('可见光估高','Sentinel-2　·　过境时刻有效波高估计',remoteSwitch())
 html+='<div class="quad metricCards">'+card('影像与浮标配对',v.test,'组','2026 年 · '+v.dates+' 个过境日')+card('估高 MAE',fmt(v.mae,3),'m','去掉像元信息 '+fmt(v.base,3)+' m',true)+card('仅用可见光像元',fmt(v.pixels,3),'m','不加入季节与站点信息')+card('≥ 3 m 通过质控',v.high+' / '+v.flow.heights[1].high,'组','强浪成像样本很少')+'</div>'
 html+='<div class="flow mt"><section class="card pad"><div class="between"><h2>浮标附近影像</h2>'+pills('scene',Object.fromEntries(v.cases.map((c,i)=>[i,c.name])))+'</div><p class="sub tight">'+bj(Date.parse(q.utc))+' 北京时间　·　'+ext(q.url,'卫星原景')+'</p><div class="imagerow">'+[[q.rgb,'真彩色增强'],[q.texture,'海面纹理']].map(([m,n])=>'<button data-visible="'+m+'"><img src="'+img(m)+'" alt="'+q.name+n+'"><span>'+n+'　'+ic('expand',12)+'</span></button>').join('')+'</div><div class="reading">'+[['浮标实测',q.obs],['可见光估计',q.pred],['估计偏差',err]].map(([a,b])=>'<div><small>'+a+'</small><b>'+fmt(b)+' m</b></div>').join('')+'</div><small class="tight">每站取通过质控的最高实测样本。'+q.name+'浮标记录与过境相差 '+fmt(q.minutes,1)+' 分钟。方窗宽 1.28 km，原始分辨率 10 m。</small></section>'
 html+='<section class="card pad"><div class="between"><h2>估计和实测的差距</h2>'+btn('visibleCSV','逐景明细','download')+'</div><div class="mt">'+lg([[q.name+'浮标',green],['其他站','#90adc8'],['所选样本',gold]])+'</div>'+scatter(q)+'<p class="tip warn tight">虚线表示估计与实测相等。唯一达到 3 米的七美样本只估到 1.23 米。云、太阳反光和非波浪纹理都可能影响结果，不能据此判断高浪。</p></section></div>'
 html+='<div class="flow mt"><section class="card pad"><h2>分站留验　<span class="dim">平均绝对误差 / m</span></h2><div class="mt">'+table(['站点','训练','留验','含影像','去掉像元'],v.sites.map(s=>[s.name,s.train,s.test,fmt(s.mae,3),fmt(s.base,3)]),v.sites.findIndex(s=>s.id===q.id))+'</div><p class="sub tight">按周重采样的 MAE 差值 95% 区间为 '+v.ci.map(a=>fmt(a,3)).join(' 至 ')+' 米，包含零。还不能确定影像在新时段能稳定降低误差。</p></section>'
 html+='<section class="card pad"><h2>影像何时有参考价值</h2><p class="sub mt">从 '+cnt(v.flow.entries)+' 条影像记录中按浮标位置、过境时刻、水体和云层质量筛选。用 2025 年的 '+v.train+' 组样本训练极端随机树，输入红绿蓝波段的亮度、纹理以及站点、季节和观测几何。参数选择不使用 2026 年实测。</p><p class="tip mt">在能取得较早浮标数据的 '+v.previous.test+' 组中，沿用过境前约 100–112 分钟的实测，误差为 '+fmt(v.previous.mae,3)+' 米。影像估高同批误差为 '+fmt(v.previous.matchedMae,3)+' 米。因此优先使用近期浮标，影像只研究缺测补充，不参与 24 小时预报。</p></section></div>'
 return html
}
function visibleCSV(){
 csv('影像实测配对',[['浮标','场景','卫星过境 UTC','实测 UTC','差值 分钟','实测 m','估高 m','去像元 m','仅像元 m','较早实测 UTC','较早实测 m'],...VS.rows.map(r=>[r.name,r.scene,r.utc,r.obsUtc,r.minutes,r.obs,r.pred,r.base,r.pixels,r.prevUtc,r.prev])])
}
function radiusMap(d){
 const x=a=>185+(a-120.25)*100.37*4.1,y=a=>122-(a-25.50)*111.2*4.1
 return '<svg viewBox="0 0 370 246" role="img" aria-label="平潭东侧格点与过境观测中位位置的平面相对距离" class="radiusMap"><rect width="370" height="246" rx="12" fill="#0a3545"/><g fill="none" stroke="#588291" stroke-width=".65"><path d="M0 122H370M185 0V246" stroke-dasharray="3 3"/>'+[5,10,15,25].map(k=>'<circle cx="185" cy="122" r="'+k*4.1+'" '+(k===d.radius?'stroke="#44e0bb" stroke-width="1.5" fill="#1db4af" fill-opacity=".12"':'')+'/>').join('')+'</g><text x="18" y="23" fill="#a6c9d3" font-size="11">北 ↑</text><text x="350" y="23" text-anchor="end" fill="#b1f1e5" font-size="11">半径 '+d.radius+' km</text>'+d.rows.map(r=>'<circle cx="'+x(r.lon)+'" cy="'+y(r.lat)+'" r="3.7" fill="'+(r.y>=3?'#ffb566':'#7ddbdc')+'" stroke="#0d4453" stroke-width=".8"><title>'+r.sat+'　'+bj(r.ms)+'　'+fmt(r.y)+' m</title></circle>').join('')+'<path d="M178 122H192M185 115V129" stroke="white" stroke-width="2"/><text x="185" y="238" fill="#b9e4e4" text-anchor="middle" font-size="11">中心 25.50°N　120.25°E</text></svg>'
}
function pingtanPage(){
 const e=PT.event,c=PT.coast,w=PT.climate,r=TK.find(a=>a.radius===+S.radius)
 let html=intro('平潭实测','东侧格点　·　区域资料对照',evalSwitch())
 html+='<div class="flow"><section class="card pad"><div class="between"><h2>福建省海洋预报台 3 号浮标</h2>'+tag('单次实测',true)+'</div><p class="sub tight">'+bj(Date.parse(e.utc))+' 北京时间　·　'+ext(e.source,'福建省海洋与渔业局原文')+'</p><div class="reading field"><div><small>实测有效波高</small><b>'+fmt(e.hs)+' m</b></div><div><small>最大波高</small><b>'+fmt(e.hmax)+' m</b></div><div><small>平均风速</small><b>'+fmt(e.wind,1)+' m/s</b></div></div><p class="sub mt">浮标位于报告所述事发海域东南约 32 海里，公开材料未给出精确站位。采用平潭东侧格点 13 时的波高作区域对照，比实测晚 20 分钟。</p><p class="tip warn tight">四个起报时效共用同一次观测。此处回算采用未订正的网格网络，不能推断风场机位精度或四站浮标模型表现。</p></section>'
 html+='<section class="card pad"><div class="between"><h2>同一次观测的历史回算　<span class="dim">m</span></h2>'+btn('caseCSV','导出','download')+'</div><div class="mt">'+table(['标称时效','距实测','网格回算','GFS 原报','回算偏差'],e.performance.map(p=>['+'+p.nominalLead+' h',p.minutesToObs+' 分',fmt(p.pred,3),fmt(p.reference,2),(p.pred>=e.hs?'+':'')+fmt(p.pred-e.hs,3)]))+'</div><p class="sub tight">使用 '+ext(e.refSource,'NOAA 归档')+' 恢复各起报时刻可用的模式场。模型在事件发生后训练，此表用于检查历史案例，未计入留验。</p></section></div>'
 html+='<div class="card pad mt"><div class="between"><h2>卫星测高仪离格点有多近？</h2>'+pills('radius',{5:'5 km',10:'10 km',15:'15 km',25:'25 km'})+'</div><div class="flow mt"><div class="rangePlot">'+radiusMap(r)+'<small>每个点代表一次过境的中位位置。橙色表示有效波高达到 3 米。图中不标注位置不详的浮标。</small></div><div><div class="between"><h3>2026 年上半年　·　'+r.n+' 趟过境</h3>'+btn('trackCSV','导出过境','download')+'</div><div class="mt">'+table(['半径','原始点','过境','≥ 3 m','订正前','订正后'],TK.map(a=>[a.radius+' km',a.points,a.n,a.hi,fmt(a.raw,3),fmt(a.mae,3)]),TK.indexOf(r))+'</div><p class="sub tight">在 '+r.radius+' km 内，过境点与格点的距离中位数为 '+fmt(r.dist,1)+' km。订正后与订正前的 MAE 差值 95% 区间为 '+r.ci.map(x=>fmt(x,3)).join(' 至 ')+' 米，包含零。半径会改变样本组成，表中误差均为 1–24 小时汇总。</p></div></div></div>'
 html+='<div class="flow mt"><div class="card pad"><h2>平潭专用波浪站　<span class="dim">历史月统计 / m</span></h2><div class="mt">'+lg([['月平均有效波高',green],['月最大有效波高',gold]])+'</div>'+chart([['平均',green,w.mean],['最大',gold,w.max]],{ticks:[0,2,4,6,8,11],labels:range(12).map(i=>i+1+'月')})+'<p class="sub tight">《平潭外海风电一期项目海洋环境影响报告书》表 4.1.2-2 的一年历史统计反映季节差异，无法与逐时预测直接配对。</p></div>'
 html+='<div class="card pad"><h2>岸站风压对照　<span class="dim">平潭 58944</span></h2><p class="sub tight">'+ext(c.source,'NOAA 气象站')+' 距气象格点 '+fmt(c.km)+' km。取 '+c.start.slice(0,10)+' 至 '+c.end.slice(0,10)+' 同时记录。</p>'+table(['气象量','配对','MAE','平均偏差','相关系数'],[['风速 m/s',c.wind],['海平面气压 hPa',c.pressure]].map(([s,g])=>[s,cnt(g.n),fmt(g.mae,3),fmt(g.bias,3),fmt(g.r,3)]))+'<p class="tip tight">外海风速与岸站有明显差异。气象实测只能检验风压输入，不能代替现场波高观测。</p></div></div>'
 return html+'<div class="card pad mt between"><h3>2023 年 7 月的连续读图对照</h3><button class="btn" data-panel="reading">查看浮标与机位分布 '+ic('arrow-right',14)+'</button></div>'+ptBox()
}
function caseCSV(){
 const e=PT.event
 csv('平潭区域案例',[['浮标时刻 UTC','实测 Hs m','网格起报 UTC','网格有效 UTC','距实测 分','未订正格点 m','GFS原报 m','持续性 m','归档报次 UTC','资料'],...e.performance.map(a=>[e.utc,e.hs,a.issue,a.valid,a.minutesToObs,a.pred,a.reference,a.persistence,a.cycle,e.source])])
}
function trackCSV(){
 const d=TK.find(a=>a.radius===+S.radius)
 csv('平潭'+d.radius+'km过境',[['卫星','过境','北京时间','纬度','经度','中位距离 km','整点差 分','点数','实测 m','订正6h m','订正24h m','原MAE m','订正MAE m'],...d.rows.map(r=>[r.sat,r.pass_id,bj(r.ms),r.lat,r.lon,r.dist,r.deltaMin,r.n,r.y,r.h6,r.h24,r.raw,r.mae])])
}

const ptCols=['station','lat','lon','time','hs_m','qc'],ptLeads=[1,6,12,24]
let ptCheck=null,ptLoading=false
function ptBox(){
 let h='<section class="card pad mt"><div class="between"><h2>用自己的测点核验平潭东侧格点</h2><div class="row">'+btn('ptTemplate','空白模板','download')+btn('ptChoose',ptLoading?'读取中…':'导入实测 CSV','database','primary')+'<input hidden id="ptFile" type="file" accept=".csv,text/csv"></div></div><p class="sub tight">文件仅在当前浏览器内处理，刷新页面后清除。使用未订正的网格回算，统计与测点的差异。请将时间写为带时区的 ISO 8601 格式，波高单位为米，质量合格标记为 1。</p><details class="ptHow"><summary>查看字段、配对条件与限制</summary><p class="sub">按模板填入站名或编号、纬度、经度、时间、有效波高、质量标记。示例时间为 2026-04-02T00:10:00+08:00。经纬度使用十进制度，站名支持中英文、数字、点、短横线与下划线。仅接受 UTF-8 编码、逗号分隔的 CSV，每条记录一行，文件最大 5 MB。</p><p class="sub">限定 2026 年 1–11 月（UTC），距 25.50°N、120.25°E 不超过 25 km。按最近整点配对，恰好半小时归到下一整点。同一站同一时刻的波高有冲突则剔除，同站同一整点取时间差最小者。临近留验段边界时可能缺少部分时效。</p></details>'
 if(ptCheck){
  const r=ptCheck
  h+='<div class="between mt"><h3 aria-live="polite">'+(r.err?r.err:'导入 '+cnt(r.total)+' 行　·　匹配 '+cnt(r.used)+' 个站时　·　剔除 '+cnt(r.total-r.used)+' 行')+'</h3><div class="row">'+(r.pairs?.length?btn('ptExport','导出配对','download'):'')+btn('ptClear','清空','x')+'</div></div>'
  if(r.pairs?.length)h+='<div class="mt">'+table(['测站','时效','配对','MAE / m','持续性 MAE','高浪对数','高浪 MAE','召回率','误报占比'],r.groups.map(a=>[a.site,'+'+a.lead+' h',a.n,fmt(a.mae,3),fmt(a.pers,3),a.high,rawnum(a.hmae),ratio(a.recall),ratio(a.far)]))+'</div>'
  if(r.reasons)h+='<p class="sub tight">'+(Object.entries(r.reasons).map(([k,v])=>k+' '+cnt(v)+' 行').join('　·　')||'全部通过配对')+'</p>'
 }
 return h+'</section>'
}
function ptParse(text,series){
 const lines=text.replace(/^\ufeff/,'').split(/\r\n|\r|\n/).filter(a=>a.trim())
 const split=line=>line.split(',').map(v=>v.trim().replace(/^"([^"]*)"$/,'$1').trim())
 const head=split(lines.shift()||''),idx=ptCols.map(k=>head.indexOf(k))
 if(idx.some(i=>i<0)||head.length!==6||!lines.length)throw new Error('请按空白模板填写六列和至少一条记录')
 const byTime=new Map(),byHour=new Map(),reasons={},reject=(k,n=1)=>{reasons[k]=(reasons[k]||0)+n}
 for(const line of lines){
  const fields=split(line),[site,lat,lon,time,hs,qc]=idx.map(i=>fields[i])
  if(fields.length!==6||!/^[\p{L}\p{N}_][\p{L}\p{N}._-]{0,63}$/u.test(site)){reject('站号或列数无效');continue}
  if(qc!=='1'){reject('质量未通过');continue}
  if(![lat,lon,hs].every(x=>/^-?\d+(?:\.\d+)?$/.test(x))||Math.abs(+lat)>90||Math.abs(+lon)>180||+hs<0||+hs>30){reject('坐标或波高无效');continue}
  const ms=Date.parse(time)
  if(!/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)$/.test(time)||!Number.isFinite(ms)||new Date(time.slice(0,10)).toISOString().slice(0,10)!==time.slice(0,10)){reject('时间或时区无效');continue}
  if(ms<gridStart||ms>=Date.UTC(2026,11,1)){reject('超出留验期');continue}
  const rad=Math.PI/180
  const km=12742*Math.asin(Math.sqrt(Math.sin((+lat-25.5)*rad/2)**2+Math.cos(+lat*rad)*Math.cos(25.5*rad)*Math.sin((+lon-120.25)*rad/2)**2))
  if(km>25){reject('超过 25 km');continue}
  const valid=Math.floor(ms/H+.5)*H,delta=(ms-valid)/60000,id=site+'|'+ms
  if(!byTime.has(id))byTime.set(id,[])
  byTime.get(id).push({site,lat,lon,ms,valid,km,delta,hs:+hs})
 }
 for(const arr of byTime.values()){
  let r=arr[0]
  if(arr.some(v=>v.hs!==r.hs)){reject('冲突值',arr.length);continue}
  const id=r.site+'|'+r.valid,old=byHour.get(id)
  if(arr.length>1)reject('重复',arr.length-1)
  if(old){reject('同站同小时');if(Math.abs(old.delta)<Math.abs(r.delta)||Math.abs(old.delta)===Math.abs(r.delta)&&old.ms<=r.ms)continue}
  byHour.set(id,r)
 }
 const pairs=[],d=new Map();let used=0
 for(const r of byHour.values()){
  let found=false
  ptLeads.forEach((lead,i)=>{
   const hour=(r.valid-gridStart)/H-lead
   if(hour<0||hour>=series.length/5)return
   const pred=series[hour*5+i],pers=series[hour*5+4]
   pairs.push({...r,lead,pred,pers});found=true
   const key=r.site+'|'+lead
   if(!d.has(key))d.set(key,{site:r.site,lead,n:0,high:0,hit:0,alarm:0,err:0,pe:0,he:0})
   const a=d.get(key),err=Math.abs(r.hs-pred)
   a.err+=err;a.pe+=Math.abs(r.hs-pers);a.n++
   if(pred>=3)a.alarm++
   if(r.hs>=3){a.high++;a.he+=err;if(pred>=3)a.hit++}
  })
  if(found)used++;else reject('没有对应起报')
 }
 const groups=[...d.values()].sort((a,b)=>a.site.localeCompare(b.site)||a.lead-b.lead).map(a=>({...a,mae:a.err/a.n,pers:a.pe/a.n,hmae:a.high?a.he/a.high:null,recall:a.high?a.hit/a.high:null,far:a.alarm?1-a.hit/a.alarm:null}))
 return {pairs,used,groups,total:lines.length,reasons}
}
async function ptLoad(f){
 if(!f||ptLoading)return
 ptLoading=true;ptCheck=null
 try{
  if(f.size>5242880)throw new Error('请将文件分成 5 MB 以内的 CSV')
  const data=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())
  const bytes=await get('pt_pairs.bin')
  if(bytes.byteLength!==7992*5*4)throw new Error('格点文件长度不符')
  ptCheck=ptParse(data,new Float32Array(bytes.buffer))
 }catch(e){ptCheck={err:e.message.startsWith('请')?e.message:'核对失败，请检查文件编码和部署文件是否完整'}}
 finally{ptLoading=false;if(S.page==='metrics'&&S.eval==='pingtan'){render();document.querySelector('#ptFile')?.closest('section').scrollIntoView({block:'end'})}}
}
function ptExport(){
 if(!ptCheck?.pairs?.length)return
 csv('平潭测点核验',[['站点','纬度','经度','观测 UTC','整点 UTC','时间差 min','距离 km','起报 UTC','时效 h','实测 m','网格 m','持续性 m'],...ptCheck.pairs.map(r=>[r.site,r.lat,r.lon,new Date(r.ms).toISOString(),new Date(r.valid).toISOString(),r.delta,r.km,new Date(r.valid-H*r.lead).toISOString(),r.lead,r.hs,r.pred,r.pers])])
}
