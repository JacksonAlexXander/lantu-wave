'use strict';
let TY,TRACK,AUD,FARM,V4
const tyName='风浪融合', tySlices={ty600:'台风 · 600 km',ts800:'热带风暴及以上 · 800 km',test:'1–11 月全部',dec:'12 月 1–28 日'}
const changePair=(d,k,n=false)=>[d.v3[k],d.v4[k]].map(x=>n?rawnum(x):cnt(x)).join(' → ')
function tyMap(e,p){
 const track=e.track,site=L.buoys.find(b=>b.name===p.name)||[{lat:26.3525,lon:120.5086},{lat:24.3724,lon:118.4235},{lat:23.7267,lon:119.5519},{lat:23.1944,lon:119.6647}][p.site]
 const x=n=>+(30*(n-112)).toFixed(2),y=n=>+(33*(32-n)).toFixed(2)
 const q=e.code===TRACK.peak.code?[p.at,TRACK.peak.lat,TRACK.peak.lon]:track.reduce((a,b)=>Math.abs(a[0]-p.at)<Math.abs(b[0]-p.at)?a:b)
 let route=track.map(t=>x(t[2])+','+y(t[1])).join(' '),sx=x(site.lon),sy=y(site.lat)
 let svg=`<svg role="img" aria-label="${e.name}历史路径与${p.name}浮标" viewBox="0 0 600 495" class="tymap">
 <image href="${img('ty_terrain.png')}" width="600" height="495"/><g fill="#d7e5ed" font-size="12" opacity=".65">
 ${[115,120,125,130].map(l=>`<path d="M${x(l)} 0v495" stroke="#d2ebff" stroke-opacity=".18" stroke-dasharray="3 6"/><text x="${x(l)}" y="478" text-anchor="middle">${l}°E</text>`).join('')}
 ${[20,25,30].map(l=>`<path d="M0 ${y(l)}h600" stroke="#d2ebff" stroke-opacity=".18" stroke-dasharray="3 6"/><text x="551" y="${y(l)-5}">${l}°N</text>`).join('')}</g>
 <g fill="#cfe1ec" opacity=".76" text-anchor="middle" font-size="15" letter-spacing="3"><text x="151" y="153">福建</text><text x="267" y="302">台湾</text><text x="426" y="118">东海</text><text x="129" y="390">南海</text></g>
 <polyline points="${route}" stroke="#102737" stroke-width="6" fill="none"/><polyline points="${route}" stroke="#ffbe68" stroke-width="2.8" fill="none"/>
 ${track.map(([t,b,l,w,g])=>`<circle cx="${x(l)}" cy="${y(b)}" r="${g===5?4.6:3.1}" stroke="#2b2921" fill="${g===5?'#ffb557':'#fff1ce'}"><title>${short(t)} · ${w?w+' kt':'低压'}</title></circle>`).join('')}
 <path d="M${sx} ${sy} L${x(q[2])} ${y(q[1])}" stroke="white" stroke-dasharray="4 4" opacity=".7"/>
 <circle cx="${x(q[2])}" cy="${y(q[1])}" r="12" fill="#ff8941" stroke="white" stroke-width="2.6"/><circle cx="${x(q[2])}" cy="${y(q[1])}" r="4" fill="#924014"/>
 <circle cx="${sx}" cy="${sy}" r="15" fill="#48edd1" opacity=".28"/><circle cx="${sx}" cy="${sy}" r="6" fill="#47efd9" stroke="white" stroke-width="2"/>
 <text x="${sx-15}" y="${sy+5}" text-anchor="end" fill="white" font-size="17" font-weight="600" style="paint-order:stroke;stroke:#122e3e;stroke-width:4">${p.name}浮标</text>
 <text x="26" y="39" fill="#7ee4da" font-size="15" letter-spacing="2">${e.code}　/　${e.storm}</text>
 <text x="26" y="72" fill="white" font-size="26" font-weight="600">${e.name}</text>
 <text x="26" y="99" fill="#d6e7ed" font-size="14">${short(track[0][0]).slice(0,5)} 至 ${short(track.at(-1)[0]).slice(0,5)} 路径节选</text>
 </svg>`
 return `<div class="tycanvas">${svg}<div><span><i></i>${short(q[0])} 台风中心</span><span>${e.status==='final'?'JMA 最佳路径':'JMA 暂定路径'} · GEBCO</span></div></div>`
}
function stability(){
 const rows=TRACK.events.map(e=>{const d=V4[e.code];return [e,d]})
 const group=S.compareMetric||'mae4', vals=rows.filter(([e,d])=>d.v4[group]!=null)
 const limit=Math.ceil(Math.max(...vals.flatMap(([e,d])=>[d.v4[group],d.v3[group]]))*10)/10
 const bars=vals.map(([e,d])=>`<div class="stable-row"><button class="plain" data-set="event" data-v="${e.code}">${e.name}</button><div>${['v3','v4'].map(key=>`<div class="stable-line"><i class="${key}" style="width:${fmt(100*d[key][group]/limit,1)}%"></i><b>${rawnum(d[key][group])}</b></div>`).join('')}</div><strong class="${d.v4[group]<d.v3[group]?'accent':'st-warm'}">${d.v4[group]<d.v3[group]?'−':'+'}${fmt(Math.abs(d.v4[group]/d.v3[group]-1)*100,1)}%</strong></div>`).join('')
 const agg=vals.reduce((s,[e,d])=>s+d.v4[group],0)/vals.length
 const ref=vals.reduce((s,[e,d])=>s+d.v3[group],0)/vals.length
 const without=V4.exclude.find(x=>x.code===String(S.omit||'2613'))
 const names=Object.fromEntries(TRACK.events.map(e=>[e.code,'剔除 '+e.name]))
 return `<div class="flow mt">
 <section class="card pad"><div class="between"><h2>各场平均绝对误差　<span class="dim">m</span></h2>${pills('compareMetric',{highMae:'≥ 3 m',mae4:'≥ 4 m',mae6:'≥ 6 m'},group)}</div>
 <div class="mt">${lg([['V3 风浪融合',gold],['V4 试验版',green]])}</div>
 ${bars}
 <p class="tip mt">每场权重相同，平均误差从 ${rawnum(ref)} 降至 ${rawnum(agg)} 米。只统计有对应实测的 ${vals.length} 场，和上方按配对数加权的结果口径不同。</p>
 </section>
 <section class="card pad"><div class="between"><h2>去掉一场，结论还成立吗？</h2>${sel('omit',Object.entries(names),without.code)}</div>
 <p class="sub mt">仅剔除所选台风的配对后重新计分，模型参数保持不变。</p>
 ${table(['其余五场合计','V3','V4 试验版'],[['≥ 4 m 误差（m）','mae4'],['≥ 6 m 误差（m）','mae6'],['3 m 漏报（对）','miss'],['3 m 误报（对）','false']].map(([label,k])=>[label,...['v3','v4'].map(key=>k.startsWith('mae')?rawnum(without[key][k]):cnt(without[key][k]))]),0)}
 <p class="tip warn mt">六种剔除方式下，4 米以上误差都降低了。但去掉“白海豚”后，漏报仍从 78 对升到 82 对。</p></section></div>`
}
function tyPage(){
 const g=V4.ty600,m=g.v4,o=g.v3,e=TRACK.events.find(t=>t.code==S.event),d=V4[e.code],p=d.peak,z=d.trace
 const tr=[['浮标实测',blue,z.obs],['V4 试验版',green,z.v4],['风浪融合 V3',gold,z.ty,true]]
 const err=z.v4[11]-p.obs
 let h=intro('台风复盘','V4 试验版　·　2026 年六场台风　·　四站距台风中心不超过 600 km 的回算',`<button class="btn" data-panel="storm">漏报与误报 ${ic('arrow-right',15)}</button>`+btn('tyCSV','导出逐场数据','download','primary'))
 h+=`<div class="quad metricCards">
 ${card('实测 ≥ 4 m　·　平均绝对误差',rawnum(m.mae4),'m','V3 为 '+rawnum(o.mae4)+' m　降低 '+pct(1-m.mae4/o.mae4),true)}
 ${card('实测 ≥ 6 m　·　平均绝对误差',rawnum(m.mae6),'m','仍平均低估 '+fmt(-m.bias6,2)+' m　·　'+m.n6+' 对')}
 ${card('3 m 高浪漏报率',fmt(100*m.missRate,2),'%','漏报 '+changePair(g,'miss')+' 对　·　实测高浪 '+cnt(m.high)+' 对',true)}
 ${card('3 m 高浪误报占比',fmt(100*m.far,2),'%','误报 '+changePair(g,'false')+' 对　·　预报高浪 '+cnt(m.hits+m.false)+' 对',true)}</div>
 <div class="between tybar"><h2>逐场查看　<span class="dim">北京时间</span></h2>${pills('event',Object.fromEntries(TRACK.events.map(v=>[v.code,v.code+' '+v.name])))}</div>
 <div class="tygrid">${tyMap(e,p)}<section class="card pad"><div class="between"><h2>${p.name}浮标　·　峰值 ${fmt(p.obs)} m</h2>${tag(short(p.at)+' 实测')}</div>
 <p class="sub tight">在峰值前 12 小时起报，V4 对该时刻${Math.abs(err)<.005?'预测与实测相符':(err<0?'低估':'高估')+' '+fmt(Math.abs(err))+' m'}。纵轴为有效波高（m）。</p>
 <div class="mt">${lg(tr.map(([k,c,,dash])=>[k,c,dash?'dash':'']))}</div>
 ${chart(tr,{cur:11,w:660,h:196,labels:range(24).map(i=>hm(z.issued+(i+1)*H))})}
 <h3 class="tight">不同起报时间对同一峰值的预报　<span class="dim">m</span></h3>
 ${table(['提前量','V3','V4','V4 偏差'],leads.map(j=>{const r=p.rows.find(q=>q.lead===j+1);return ['+'+(j+1)+' h',fmt(r?.ty),fmt(r?.v4),r?fmt(r.v4-p.obs):'—']}),2)}</section></div>
 ${stability()}<section class="card pad mt"><div class="between"><h2>六场逐一核对</h2><span class="dim">风浪融合 V3 → V4 试验版　·　相同起报和实测</span></div>
 ${table(['台风','最高实测 m','≥ 3 m 站时','漏报对数','误报对数','≥ 4 m 平均绝对误差 m'],TRACK.events.map(v=>{const a=V4[v.code];return [`<button class="plain" data-set="event" data-v="${v.code}">${v.name}</button>`,a.peak.name+' '+fmt(a.peak.obs),a.unique3,changePair(a,'miss'),changePair(a,'false'),a.v4.n4?changePair(a,'mae4',true):'—']}),TRACK.events.indexOf(e))}
 <p class="tip warn mt">“沙德尔”两个高浪站时的 48 对预报仍全部漏报。“蔷琵”漏报从 6 对增加至 10 对。V4 的 80% 经验区间在台风期实际只覆盖 ${ratio(g.coverage)} 的实测值。</p>
 <p class="sub mt">同一站同一小时可对应多个提前量。${cnt(m.n)} 对预报只覆盖 ${g.unique} 个站时，其中 ${g.unique3} 个达到 3 m。主表要求此后 24 小时观测完整。允许观测中断、仅配对有实测的小时后，高浪增至 ${AUD.available.unique3} 个站时，漏报 ${changePair(V4.available,'miss')} 对，误报 ${changePair(V4.available,'false')} 对。</p>
 <p class="sub tight">V4 的气压加权与涨浪修正是在查看 2026 年误差后设计的，属于探索性回算。路径只用于事后分组，峰值为各场纳入时段内的最大实测。橙圈取最接近峰值时刻的定位，“蔷琵”路径补入逐小时公报位置，地图节选不表示台风影响范围。${ext(TRACK.sourceFinal,'JMA 最佳路径')}　${ext(TRACK.peak.source,'蔷琵暂定资料')}　${ext('https://registry.opendata.aws/noaa-gfs-bdp-pds/','NOAA 预报档案')}</p></section>`
 return h
}
function tyCSV(){
 const rows=[['台风编号','台风名称','路径状态','站点','实测峰值时刻 北京时间','实测峰值 m','提前 h','V3 m','V4 m','GFS参考 m','全场有效配对','全场V3漏报','全场V4漏报','全场V3误报','全场V4误报']]
 for(const e of TRACK.events){const d=V4[e.code],p=d.peak;for(const r of p.rows)rows.push([e.code,e.name,e.status,p.name,bj(p.at),fmt(p.obs),r.lead,r.ty,r.v4,r.raw,d.v4.n,d.v3.miss,d.v4.miss,d.v3.false,d.v4.false])}
 csv('台风逐场峰值回算',rows)
}

function tyFlag(a,i){
 const cfg=TY.classifier,w=cfg.coefficients
 const v=[a.ty[i],a.storm[i],a.tyRaw[i],a.lastInput]
 return v.reduce((sum,x,k)=>sum+w[k]*(x-3)/TY.pi[i],w[4])>=cfg.logit_cut
}
const tyMethods={v3:'V3 点值',v4:'V4 点值 · 试验',initial:'V4 修正前',joint:'V3 联合判别'}
const changesCols=['台风','提前量 h','配对数','不同站时','实测≥3 m 配对','实测≥3 m 站时','实测≥4 m 配对','实测≥4 m 站时','V3 ≥4 m MAE','V4 ≥4 m MAE','纠正漏报','新增漏报','两版均漏报','纠正误报','新增误报','两版均误报']
function changesCSV(){csv('台风漏报与误报变化',[changesCols,...V4.changes])}
function pairedFlags(){
 const lead=S.changeLead||0,list=V4.changes.filter(r=>r[1]===(lead||'全部')),total=list[0]
 const accent=(v,k)=>v?`<b class="${k===2?'':' '+(k?'st-warm':'accent')}">${v}</b>`:'0'
 const lines=list.map(r=>[r[0],cnt(r[4]),...r.slice(10).map((x,i)=>accent(x,i%3))])
 const words=a=>a>0?'减少 '+a:a<0?'增加 '+(-a):'不变'
 return `<section class="card pad mt" id="pairedFlags"><div class="between"><h2>漏报和误报在哪场台风发生了变化？</h2><div class="row">${sel('changeLead',[[0,'全部提前量'],...range(24).map(i=>[i+1,'提前 '+(i+1)+' h'])],lead)}${btn('changesCSV','导出逐场变化','download')}</div></div>
 ${table(['台风','实测高浪',...changesCols.slice(10)],lines,0)}
 <p class="tip">${lead?'提前 '+lead+' 小时':'全部提前量'}，漏报${words(total[10]-total[11])}${total[10]===total[11]?'':' 对'}，误报${words(total[13]-total[14])}${total[13]===total[14]?'':' 对'}。${lead?'同一站点同一时刻只计一次。':'纠正的漏报全部来自“白海豚”，纠正的误报全部来自“巴威”。'}</p>
 <p class="sub tight">逐对核对相同站点、起报时间和提前量。纠正指 V3 判错而 V4 判对，新增指 V3 判对而 V4 判错。两个版本均按 3 米阈值筛查。</p></section>`
}
function tyComparePage(){
 const d=V4[S.slice],m=d.v4,o=d.v3,j=+S.tyLead-1,u=d.leads[j]
 const compare=a=>Object.entries(tyMethods).map(([k,label])=>{let q=a[k];return [label,cnt(q.hits),cnt(q.miss),ratio(q.missRate),cnt(q.false),ratio(q.far),rawnum(q.csi)]})
 const focus={ty600:'按 3 米点值，漏报少了 55 对，误报少了 21 对。漏报改善集中在白海豚，其他台风仍有失误。',test:'全部时段直接按 3 米筛查，漏报少 67 对，误报少 347 对。V3 联合判别更保守，也会漏掉更多高浪。',dec:'12 月误报减少 129 对，漏报增加 72 对，3 米以上平均绝对误差也上升。',ts800:'范围扩大到热带风暴及以上，漏报减少 199 对，误报增加 122 对。与 600 km 样本有重叠。'}[S.slice]
 const curve=[['V3',gold,d.leads.map(a=>a.v3.highMae)],['V4',green,d.leads.map(a=>a.v4.highMae)]]
 const compareRows=g=>table(['方法','命中','漏报','漏报率','误报','误报占比','CSI'],compare(g),1)
 return intro('高浪检验','四站逐时回算 · V4 试验　·　2026 年　·　高浪阈值 ≥ 3 m',evalSwitch())+`
 <div class="card pad"><div class="between">${pills('slice',tySlices)}${btn('screenCSV','导出检验表','download')}</div>
 <div class="between mt"><h2>实测高浪 ${cnt(m.high)} 对　<span class="dim">覆盖 ${cnt(d.unique3)} 个站时</span></h2><small>共 ${cnt(m.n)} 对　·　同一小时可匹配多个提前量</small></div>
 ${compareRows(d)}
 <p class="tip warn mt">${focus}</p>
 <p class="sub tight">漏报率按实测高浪数计算，误报占比按预报高浪数计算。V4 修正前的参数只用 2025 年数据选定。V4 试验版在查看 2026 年误差后增加气压加权和涨浪修正，仍需新台风检验。V3 联合判别单独列出。</p></div>
 <div class="flow mt"><div class="card pad"><div class="between"><h2>高浪平均绝对误差　<span class="dim">m</span></h2>${sel('tyLead',range(24).map(i=>[i+1,'提前 '+(i+1)+' h']))}</div>
 ${lg(curve)}${chart(curve,{cur:j,action:'tyLead',w:555,h:166})}
 <p class="tip">提前 ${j+1} 小时，V3 与 V4 的高浪误差为 ${changePair(u,'highMae',true)} m，漏报 ${changePair(u,'miss')} 对，误报 ${changePair(u,'false')} 对。联合判别漏报 ${u.joint.miss} 对，误报 ${u.joint.false} 对。</p></div>
 <div class="card pad"><h2>实测越高，误差有多大？　<span class="dim">全部时效 · m</span></h2>
 ${table(['范围','对数','V3 误差','V4 误差','V4 平均偏差'],[['全部','n','mae',null],['≥ 3 m','high','highMae','highBias'],...[4,5,6].map(v=>['≥ '+v+' m','n'+v,'mae'+v,'bias'+v])].map(([l,n,k,b])=>[l,cnt(m[n]),rawnum(o[k]),rawnum(m[k]),b?rawnum(m[b]):'—']),2)}
 <p class="sub tight">误差取绝对值后平均。偏差为预报减实测，负值表示整体偏低。各档相互包含。V4 的 80% 经验区间在本组实际覆盖 <b>${ratio(d.coverage)}</b>。</p></div></div>
 <section class="card pad mt"><div class="between"><h2>分站表现　<span class="dim">V3 → V4 点值</span></h2><button class="plain" data-page="typhoon">逐场复盘 ${ic('arrow-right',14)}</button></div>
 ${table(['浮标','配对','实测高浪','高浪误差 m','漏报','误报'],d.sites.map((a,i)=>[B.name[i],cnt(a.v4.n),cnt(a.v4.high),a.v4.high?changePair(a,'highMae',true):'—',changePair(a,'miss'),changePair(a,'false')]))}
 <p class="sub tight">V4 使用 GFS、IFS、ICON 三套早期风压预报和 GFS Wave 波浪场，新增起算后第 6 小时的波高。台风路径只用于事后分组。${ext('https://registry.opendata.aws/noaa-gfs-bdp-pds/','NOAA GFS')}　${ext(TRACK.sourceFinal,'JMA 最佳路径')}</p></section>${S.slice==='ty600'?pairedFlags():''}`
}
function screenCSV(){
 const a=[['时段','分组','判定','总对数','实测高浪','命中','漏报','漏报率','误报','误报占比','CSI','高浪MAE m','4米以上MAE m','6米以上MAE m']]
 for(let [k,n]of Object.entries(tySlices)){
  let d=V4[k]
  for(let [q,g]of [['全部',d],...d.sites.map((v,i)=>[B.name[i],v]),...d.leads.map((v,i)=>[i+1+' h',v])]){
   for(let [id,tag]of Object.entries(tyMethods)){
    let m=g[id];a.push([n,q,tag,m.n,m.high,m.hits,m.miss,m.missRate,m.false,m.far,m.csi,m.highMae,m.mae4,m.mae6])
   }
  }
 }
 csv('高浪筛查与波高误差',a)
}

function farmPage(){
 const f=FARM,rs=f.rows,j=+S.farmHour,r=rs[j],isBJ=S.zone==='bj',mode=isBJ?'北京时间':'UTC'
 const lines=[['观测点读图中位值',green,rs.map(v=>v.read)],['GFS Wave 插值',blue,rs.map(v=>v[S.zone]),true]]
 const opts={cur:j,action:'farmHour',bounds:[rs.map(v=>v.low),rs.map(v=>v.high)],ticks:[0,24,48,72,96,120],labels:rs.map(v=>v.label.slice(0,5).replace('-','/')),w:780,h:261}
 const dx=(119+58/60+11/3600-115.1)*100,dy=(26.95-25-44/60-28.806/3600)*100
 return intro('平潭风场附近的波高','2023 年 7 月 24–29 日　·　台风“杜苏芮”期间',evalSwitch())+`
 <div class="quad metricCards">
 ${card('福建 3 号浮标　·　距平潭东侧格点',fmt(f.km,1),'km','格点中心为 25.50°N　120.25°E')}
 ${card('距公开机位 L46',fmt(f.l46,1),'km','不同地点　·　仅作区域对照')}
 ${card('连续读图区间',f.n,'个','每格 1 小时　·　未取得原始序列')}
 ${card('模式与读图平均绝对差',rawnum(isBJ?f.maeBJ:f.maeUTC),'m','假设图轴使用'+mode,true)}</div>
 <div class="farmgrid mt">
 <section class="card pad"><div class="between"><h2>六天的波高变化　<span class="dim">m</span></h2>${pills('zone',{bj:'假定北京时间',utc:'假定 UTC'})}</div>
 <div class="mt">${lg([['读图中位值',green],['可见点范围',green,'area'],['GFS Wave',blue,'dash']])}</div>
 ${chart(lines,opts)}
 <div class="tip"><b>${r.label} 时起一小时</b>　读图 ${fmt(r.read,1)} m（${fmt(r.low,1)}–${fmt(r.high,1)} m）　模式 ${fmt(r[S.zone])} m</div>
 <p class="sub tight">选取曲线可查看每小时的读数。阴影为原图黑色观测点的可见高度范围。最高可见点约 4.3 m，小时中位值最高约 3.9 m。</p></section>
 <section class="card pad"><div class="between"><h2>测点与机位</h2>${tag('尚缺同址实测',true)}</div>
 <svg viewBox="408 82 170 96" class="farmmap mt" role="img" aria-label="平潭东侧网格、L46 风机与福建 3 号浮标位置关系">
 <image width="810" height="450" href="${img('strait.png')}" preserveAspectRatio="none"/>
 <path d="M${dx} ${dy}L522 141" stroke="#ffdfab" stroke-width=".45" stroke-dasharray="1.3 1.5"/>
 <g fill="white" font-size="4.6" style="paint-order:stroke;stroke:#102938;stroke-width:1">
 <circle cx="${dx}" cy="${dy}" r="1.9" fill="#ffbb59"/><text x="${dx}" y="${dy-4}" text-anchor="middle">L46 风机</text>
 <circle cx="522" cy="141" r="4.5" fill="#72fff3" opacity=".22"/><circle cx="522" cy="141" r="1.8" fill="#64ffcf"/><text x="526" y="140">福建 3 号浮标</text>
 <path d="M513 146h4m-2-2v4" stroke="white" stroke-width=".8"/><text x="515" y="154" text-anchor="middle">平潭东侧格点</text>
 <text x="468" y="138" fill="#e4eaf1">平潭岛</text><text x="415" y="92">北 ↑</text><text x="570" y="173" text-anchor="end" font-size="3.6" fill="#c3dce5">GEBCO · ESA  局部示意</text></g></svg>
 <p class="sub mt">浮标位置为 25.54°N、120.32°E，水深约 54.46 m。模式取周边四个海洋格点，插值到论文中的浮标坐标。图示距离只对应所列机位。</p>
 <p class="sub tight">${ext(f.l46source,'福建省海洋与渔业局机位资料')}　${ext('https://castjournals.cast.org.cn/joweb/aos/EN/1198943945205056482','平潭近岸逐小时观测研究')}</p></section></div>
 <section class="card pad mt"><div class="between"><h2>这组数据能验证什么？</h2><div class="row"><button class="btn" data-panel="pingtan">导入原始观测表</button>${btn('farmCSV','导出两种时区对照','download','primary')}</div></div>
 <p class="tip warn mt">可用于检查风浪变化的大致时间和量级。论文的波高图未明确标出时区和有效波高定义。尚未取得风机同址、带质控的连续有效波高记录，本页不计入四站检验。</p>
 <p class="sub mt">图轴若为北京时间，平均绝对差为 ${rawnum(f.maeBJ)} m，若为 UTC 则为 ${rawnum(f.maeUTC)} m。两篇论文同一过程的读数平均相差 ${rawnum(f.readDiff)} m，只反映读图一致性。144 个区间不能当作 144 条原始实测。</p>
 <p class="sub tight">${ext(f.source,'Frontiers 图 7C')}　${ext(f.source2,'Water 图 11C')}　${ext('https://registry.opendata.aws/noaa-gfs-bdp-pds/','NOAA GFS Wave 档案')}</p></section>`
}
function farmCSV(){csv('平潭附近浮标读图与模式对照',[['图轴时区未知 2023年 月日时','图7C下沿 m','图7C中位 m','图7C上沿 m','图11C中位 m','模式假定北京时间 m','模式假定UTC m'],...FARM.rows.map(v=>[v.label,v.low,v.read,v.high,v.check,v.bj,v.utc])])}
