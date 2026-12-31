'use strict';
let FIELD
const f4Products={CMEMS_1Hz:'1 Hz',CMEMS_1km:'1 km',holdout:'IMOS 2026',historic:'IMOS 2025',cfosat:'CFOSAT'}
const f4Select=(a,fn)=>a.reduce((q,v,i)=>fn(v)<fn(a[q])?i:q,0)
function fieldData(){
 const id=S.fBuoy||'22688',key=S.fSat||'CMEMS_1Hz'
 const data=FIELD.drift[id],p=FIELD.sat[key]
 const peak=f4Select(data,v=>-v.hs),near=f4Select(data,v=>v.farm)
 const j=+(S['fTime'+id]??peak)
 const far=f4Select(p.rows,v=>v.km),k=+(S['fPoint'+key]??far)
 return {id,key,data,p,j,k,peak,near,far,v:data[j],a:p.rows[k]}
}
function fieldMap({id,v,p,a}){
 const W=640,Ht=436,X=320,Y=355
 const x=l=>(l-119.06)*X,y=b=>(26.17-b)*Y
 const xy=r=>fmt(x(r.lon),2)+' '+fmt(y(r.lat),2)
 const m=FIELD.turbines[v.turbine-1]
 const loc=(r,x,y)=>`translate(${fmt(x(r.lon))} ${fmt(y(r.lat))})`
 const u=l=>111+(l-119.978)*1440,w=b=>335+(25.729-b)*1595
 const path=rows=>rows.map((a,i)=>(!i||a.elapsed!==1?'M':'L')+xy(a)).join(' ')
 const tracks=Object.keys(FIELD.drift).sort((l,r)=>Number(l===id)-Number(r===id)).map(n=>{
  const rows=FIELD.drift[n],active=n===id,col=active?'#56f2cf':'#a3bfeb'
  return `<g opacity="${active?1:.55}"><path d="${path(rows)}" fill="none" stroke="#082337" stroke-width="6"/>
   <path d="${path(rows)}" fill="none" stroke="${col}" stroke-width="${active?2.6:1.5}"/>
   ${rows.map((a,i)=>`<circle transform="${loc(a,x,y)}" r="${active?3.3:1.9}" fill="${col}" stroke="#0f3541"><title>${n} · ${bj(a.at)} · ${fmt(a.hs)} m</title></circle>`).join('')}
   <text x="${x(rows[0].lon)+11}" y="${y(rows[0].lat)+4}" font-size="16" font-weight="600" fill="${col}">${n}</text></g>`
 }).join('')
 return `<div class="f4map">
 <svg viewBox="0 0 ${W} ${Ht}" role="img" aria-label="平潭外海风机用海圆心、两条漂流浮标轨迹和卫星过境点">
 <image x="${x(115.1)}" y="${y(26.95)}" width="${8.1*X}" height="${4.5*Y}" preserveAspectRatio="none" href="${img('strait.png')}"/>
 <g stroke="#bfd5f1" stroke-width=".7" stroke-opacity=".19" stroke-dasharray="3 5">
 ${[119.5,120,120.5,121].map(l=>`<path d="M${x(l)} 0v436"/>`).join('')}
 ${[25,25.5,26].map(l=>`<path d="M0 ${y(l)}h640"/>`).join('')}</g>
 <g stroke="#0e2a43" stroke-width="3" style="paint-order:stroke" font-size="13" fill="#cbdbe9">
 <text x="20" y="30">北 ↑</text><text x="619" y="52" text-anchor="end">26°N</text>
 <text x="217" y="219" fill="#fff" font-size="16">平潭岛</text><text x="478" y="400" letter-spacing="6" font-size="17">台湾海峡</text>
 <text x="100" y="91" letter-spacing="8" opacity=".8" font-size="17">福建</text></g>
 <path d="M${xy(v)} L${xy(m)}" stroke="#f9ce84" stroke-width="1.6" stroke-dasharray="5 4"/>
 ${tracks}
 <circle cx="${x(119.978)}" cy="${y(25.729)}" r="25" fill="none" stroke="#e3efff" stroke-opacity=".75" stroke-dasharray="4 3"/>
 <path d="M276 171 L180 246" fill="none" stroke="#d5e9f9" stroke-width="1.2" stroke-dasharray="3 4"/>
 <text x="265" y="151" text-anchor="end" fill="#ffdc91" font-size="15" font-weight="600" style="paint-order:stroke;stroke:#0e2a43;stroke-width:3">平潭外海风场</text>
 ${FIELD.turbines.map(t=>`<circle transform="${loc(t,x,y)}" r="2.9" fill="#ffbe5f" stroke="#43291c"/>`).join('')}
 <g transform="${loc(v,x,y)}"><circle r="14" fill="#50f3d6" opacity=".22"/><circle r="7" fill="#46fada" stroke="white" stroke-width="2.6"/>
 <rect x="13" y="-15" width="78" height="28" rx="7" fill="#eefffa"/><text x="52" y="4.5" text-anchor="middle" fill="#0d514c" font-weight="700" font-size="15">${fmt(v.hs)} m</text></g>
 <rect x="14" y="244" width="194" height="178" rx="11" fill="#082537" stroke="#61849a"/>
 <text x="27" y="266" fill="#d6f1fc" font-size="14">局部放大 · 11 个机位</text>
 <path d="M24 335H198M111 277V396" stroke="#aacbe3" stroke-opacity=".2" stroke-dasharray="3 5"/>
 ${p.rows.map(s=>`<circle transform="${loc(s,u,w)}" fill="#c7b3fa" r="3.2" opacity=".78"><title>${s.sat} · ${fmt(s.km,3)} km</title></circle>`).join('')}
 ${FIELD.turbines.map(t=>`<circle transform="${loc(t,u,w)}" r="4.1" fill="#ffbd59" stroke="#352e23"><title>圆心 ${t.id}</title></circle>`).join('')}
 <circle transform="${loc(a,u,w)}" r="8" fill="none" stroke="#eadfff" stroke-width="2.8"/>
 <text x="111" y="409" fill="#e5d6ff" font-size="13" text-anchor="middle">卫星点距 ${a.id} 号圆心 ${fmt(a.km*1000,0)} m</text>
 <g transform="translate(525 354)" fill="#d1ebf1" text-anchor="middle" font-size="13"><path d="M-32 -6v6h64v-6" fill="none" stroke="#e5f7fc" stroke-width="2"/><text y="18">约 20 km</text></g></svg>
 <div><span><i></i>${id} 轨迹</span><span><i></i>风机圆心</span><span><i></i>卫星点</span><small>GEBCO · ESA</small></div></div>`
}
function fieldCurve({data,v,id,j}){
 const tm=data[0].at,n=(data.at(-1).at-tm)/H
 const x=r=>36+(r.at-tm)/H/n*534,end=Math.ceil(Math.max(...data.map(q=>Math.max(q.gfs,q.hs)))/3)*3
 const y=a=>178-a/end*161
 const line=(k,c,dash='')=>`<path d="${data.map(q=>(q.elapsed===1?'L':'M')+fmt(x(q))+' '+fmt(y(q[k]))).join(' ')}" stroke="${c}" stroke-width="2.7" stroke-linejoin="round" fill="none" stroke-dasharray="${dash}"/><circle cx="${x(v)}" cy="${y(v[k])}" r="5" fill="${c}" stroke="white" stroke-width="2"/>`
 return `<svg class="f4chart" viewBox="0 0 590 212" aria-label="选择整点查看漂流实测与同位置 GFS 预报，单位米">
 ${range(end/3+1).map(i=>`<path d="M36 ${y(i*3)}h534" stroke="${i===1?'#d8ad72':'#d6e1e6'}" stroke-dasharray="4 4"/><text x="23" y="${y(i*3)+4}" text-anchor="end">${3*i}</text>`).join('')}
 ${[0,Math.round(n/3),Math.round(n*2/3),n].map(i=>`<text text-anchor="${!i?'start':i===n?'end':'middle'}" x="${36+i/n*534}" y="202">${short(tm+H*i).slice(0,8)} 时</text>`).join('')}
 <path d="M${x(v)} 12v166" stroke="#618796" stroke-dasharray="4 3"/>
 ${line('gfs',blue,'6 3')+line('hs',green)}
 ${data.map((q,i)=>`<rect x="${x(q)-255/n}" y="0" height="181" width="${528/n}" fill="transparent" data-f4seek="${i}"><title>${bj(q.at)} · 实测 ${fmt(q.hs)} m</title></rect>`).join('')}
 </svg><input type="range" min="0" max="${data.length-1}" step="1" value="${j}" data-f4range="${id}" aria-label="选取漂流观测时刻">`
}

function fieldPage(){
 const st=fieldData(),{id,key,data,p,j,k,peak,near,far,v,a}=st,g=p.summary,cm=key.startsWith('CMEMS')
 const both=Object.values(FIELD.drift).flat()
 const selIndex=(field,i,label)=>`<button type="button" data-set="${field}" data-v="${i}" class="btn">${label}</button>`
 const period=cm?'2026 年 7–11 月':key==='historic'?'2025 年':'2026 年 1 月至 7 月初'
 const error=rows=>avg(rows.map(r=>Math.abs(r.hs-r.gfs)))
 const nHi=rows=>rows.filter(q=>q.hs>=3).length
 const mi=Math.min(...FIELD.turbines.map(t=>t.km_grid))
 const bar=p.rows.map((r,i)=>`<option value="${i}" ${i===k?'selected':''}>${bj(Date.parse(r.utc)).slice(5)} · ${r.sat}</option>`).join('')
 const stats=[both,...[25,5].map(rad=>both.filter(q=>q.farm<=rad))].map((rows,i)=>[['两段轨迹','距机位 ≤ 25 km','距机位 ≤ 5 km'][i],rows.length,nHi(rows),rows.length?fmt(error(rows),3):'—',rows.length?rows.filter(r=>r.hs>=3&&r.gfs<3).length:'—',rows.length?rows.filter(r=>r.hs<3&&r.gfs>=3).length:'—'])
 return intro('平潭外海风电场','11 个风机用海圆心　·　漂流浮标与卫星观测　·　北京时间',evalSwitch())+`
 <div class="quad metricCards f4top">
 ${card('两支漂流浮标 · 有效记录',both.length,'条','2023 年 23 条　·　2024 年 73 条')}
 ${card('实测达到 3 米',nHi(both),'条','按实测时刻和位置核对 GFS Wave')}
 ${card('漂流浮标最近距离',fmt(Math.min(...both.map(q=>q.farm)),1),'km','22685 号　·　距最近机位圆心',true)}
 ${card('卫星点中心最近距离',fmt(Math.min(...FIELD.sat.CMEMS_1Hz.rows.map(q=>q.km))*1000,0),'m','CryoSat-2　·　单次过境',true)}</div>
 <div class="between f4head"><h2>漂流浮标经过时，浪有多高？</h2>
 ${pills('fBuoy',{'22685':'22685 · 小犬','22688':'22688 · 康芮'},id)}</div>
 <div class="f4grid">${fieldMap(st)}
 <section class="card pad f4panel"><div class="between"><h2>${id} 号浮标　<span class="dim">有效波高 / m</span></h2>${tag(data.length+' 个实测整点')}</div>
 <p class="sub tight">${bj(data[0].at)} 至 ${short(data.at(-1).at)}　·　${data.some(r=>r.elapsed===2)?'缺 2 个整点，曲线断开':'逐小时连续'}</p>
 <div class="f4legend">${lg([['浮标实测',green],['GFS Wave 插值',blue,'dash'],['3 m 阈值','#d8ad72','dash']])}</div>
 ${fieldCurve(st)}
 <div class="f4read"><div class="between"><strong>${bj(v.at)}</strong><small>距 ${v.turbine} 号圆心 ${fmt(v.farm,1)} km</small></div>
 <div class="f4values">${[['实测',v.hs],['提前 '+v.lead+' h',v.gfs],['预报偏差',v.gfs-v.hs]].map(([l,val])=>`<div><small>${l}</small><strong>${fmt(val)} <em>m</em></strong></div>`).join('')}</div></div>
 <div class="between f4opts"><div>${selIndex('fTime'+id,peak,'实测峰值')+selIndex('fTime'+id,near,'最靠近风场')}</div>${btn('fieldDriftCSV','导出两条轨迹','download')}</div>
 </section></div>
 <p class="tip warn mt"><b>仍缺固定机位的连续实测。</b> 这两支浮标随海流移动。每条记录使用当时的浮标坐标，不能将峰值当作风机处的浪高。小图中的卫星点为另一时段的观测。</p>
 <section class="card pad mt f4box">
 <div class="between"><h2>漂流实测与模式对照　<span class="dim">两支浮标合计</span></h2>${tag('时间、位置、波高质控均为 1')}</div>
 ${table(['核对范围','实测条数','≥ 3 m','平均绝对误差 m','漏报','误报'],stats)}
 <p class="sub tight">每个实测时刻仅核对一次。浮标采用 Copernicus Marine 实时有效波高 VGHS，不填补缺测。NOAA GFS Wave 取提前 6–11 小时起算的场，从四个海洋格点插值。下两行是全体样本的子集，距离按最近圆心计算。破折号表示无有效样本。以上结果不能代表本站四站浮标模型的精度。</p>
 </section>
 <section class="card pad mt f4box">
 <div class="between"><h2>机位 5 公里内的卫星过境</h2>${pills('fSat',f4Products,key)}</div>
 <div class="between f4pass"><div><strong>${cm?'Copernicus Marine':'IMOS'}　·　${period}</strong><small>${g.points} 个测高点　·　每段只取最近点　·　共 ${g.n} 段</small></div>
 <div><select aria-label="选择卫星过境段" data-f4pass="${key}">${bar}</select>${selIndex('fPoint'+key,far,'距机位最近')}</div></div>
 <div class="f4sat"><div><small>${a.sat}　·　距 ${a.id} 号圆心</small><strong>${fmt(a.km,3)} km</strong></div><div><small>卫星有效波高</small><strong>${fmt(a.hs,3)} m</strong></div><div><small>GFS 海点插值</small><strong>${fmt(a.ocean_weights,3)} m</strong></div><div><small>当前产品 ${g.n} 段平均绝对差</small><strong>${fmt(g.ocean_weights.mae,3)} m</strong></div></div>
 <p class="sub tight">${bj(Date.parse(a.utc))}　·　${fmt(a.lat,5)}°N　${fmt(a.lon,5)}°E　·　提前 ${fmt(a.lead,1)} 小时起算，使用 ${a.cells} 个海洋格点。所选产品最近点达到 3 米的有 ${g.high} 段。</p>
 <p class="sub tight">${cm?'1 Hz 和 1 km 产品可能覆盖同一轨道，分别展示，不合计。原始 VAVH 的 value_qc 为 0，与 IMOS 质量等级定义不同。':'IMOS 筛选质量码 1 且距岸大于 10 km 的点。近岸回波仍可能受陆地影响。'}GFS 档案提前 12 至不足 24 小时起算，按卫星点的时间和位置插值，陆地角点剔除后重算权重。测高足迹覆盖周边海域，即使中心相距约 83 米，也无法当作机位连续读数。</p>
 <div class="between f4foot"><small>同星同产品相隔超过 15 分钟另分一段。卫星与模式对照仅供区域核查。</small>${btn('fieldSatCSV','导出所选卫星产品','download')}</div></section>
 <section class="card pad mt f4box"><div class="between"><h2>固定测点还缺哪些资料？</h2><div class="f4actions"><button class="btn" data-panel="reading">六天读图对照</button><button class="btn" data-panel="pingtan">平潭格点与实测导入</button></div></div>
 <p class="sub mt">平潭东侧格点距最近机位约 ${fmt(mi,1)} km。福建 FT3 数据表有 ${FIELD.ft3.observed} 条实测，缺 ${FIELD.ft3.missing} 条，最长连续 ${FIELD.ft3.longest} 个整点，未注明站位、时区或质量码。需取得现场固定仪器坐标、数据授权和逐时有效波高后，再单独检验机位精度。</p>
 <p class="sub tight f4links">${ext(FIELD.source,'11 个机位批复')}　${ext('https://data.marine.copernicus.eu/product/INSITU_GLO_PHYBGCWAV_DISCRETE_MYNRT_013_030/description','漂流浮标档案')}　${ext('https://registry.opendata.aws/noaa-gfs-bdp-pds/','NOAA')}　${ext('https://doi.org/10.48670/moi-00179','卫星测高')}　${ext('https://portal.aodn.org.au/details/91ae1b2f-39e4-4d30-a853-5deb774614ca','IMOS')}　${ext(FIELD.ft3url,'Zhu 等 · FT3 表')}　${ext('https://hyyyj.fujian.gov.cn/xxgk/jgzn/jgsz/sydw/200912/t20091203_1864373.htm','福建省海洋预报台')}</p></section>`
}
function f4Seek(n){
 const {id}=fieldData()
 S['fTime'+id]=+n
 render()
}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-f4seek],[data-do="fieldDriftCSV"],[data-do="fieldSatCSV"]')
 if(!t||!FIELD)return
 if(t.dataset.f4seek!=null)return f4Seek(t.dataset.f4seek)
 const {key,p}=fieldData()
 if(t.dataset.do==='fieldDriftCSV')return csv('平潭附近漂流实测与模式',[['漂流浮标','有效时间 UTC','纬度','经度','实测有效波高 m','GFS Wave m','起算 UTC','时效 h','最近圆心编号','距圆心 km','时间QC','位置QC','波高QC'],...Object.values(FIELD.drift).flat().map(q=>[q.station,q.utc,q.lat,q.lon,q.hs,q.gfs,q.cycle,q.lead,q.turbine,q.farm,...q.qc])])
 csv('机位附近测高过境-'+key,[['产品','过境段','卫星','时间 UTC','纬度','经度','圆心编号','距圆心 km','测高 m','GFS 海点加权 m','参与海点数','最近格点 m','模式起算 UTC','时效 h'],...p.rows.map(q=>[key,q.pass_id,q.sat,q.utc,q.lat,q.lon,q.id,q.km,q.hs,q.ocean_weights,q.cells,q.nearest_grid,q.cycle_utc,q.lead])])
})
document.addEventListener('change',e=>{
 const el=e.target
 if(!el.dataset.f4range&&!el.dataset.f4pass)return
 e.stopPropagation()
 if(el.dataset.f4range)f4Seek(el.value)
 else{S['fPoint'+el.dataset.f4pass]=+el.value;render()}
 if(el.dataset.f4range)document.querySelector('[data-f4range]')?.focus({preventScroll:true})
},true)
