'use strict';
const $=s=>document.querySelector(s),root=$('#app'),H=3600000,off=!!window.PACK;
const tabs={sea:['waves','海况预报'],window:['calendar-days','作业窗口'],typhoon:['radar','台风复盘'],remote:['satellite','卫星遥感'],replay:['activity','历史回放'],metrics:['chart-no-axes-combined','模型检验']};
const S={page:Object.hasOwn(tabs,location.hash.slice(1))?location.hash.slice(1):'sea',kind:'grid',id:0,hr:5,playing:false,win:1.5,duration:4,wind:12,windOn:false,strict:false,chosen:[0],rs:'opt',tile:0,pass:0,pt:5,band:'all',eval:'storm',event:'2630',slice:'ty600',zone:'bj',tyLead:'12',farmHour:82,period:'test',measure:'highMae',scene:'0',radius:'10',risk:'overall',rkind:'buoy',rsite:0,ri:null,refreshing:false}
let L,G,B,P,O,C,R,T,binary={},timer,nt
const ic=(n,w=17)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[n]||'')+'</svg>'
const fmt=(v,n=2)=>v==null?'—':Number(v).toFixed(n),pct=v=>fmt(100*v,1)+'%',cnt=n=>Number(n).toLocaleString('en-US'),sum=a=>a.reduce((s,b)=>s+b,0),avg=a=>sum(a)/a.length,mae=(a,b)=>avg(a.map((n,i)=>Math.abs(n-b[i]))),range=n=>Array.from({length:n},(_,i)=>i),leads=[0,5,11,23]
const bj=ms=>new Date(ms+8*H).toISOString().slice(0,16).replace('T',' '),short=t=>bj(t).slice(5),hm=t=>bj(t).slice(-5),stamp=i=>L.issued+H*(i+1),brg=d=>['北','东北','东','东南','南','西南','西','西北'][Math.round(d/45)%8]
const btn=(act,text,icon='',cls='')=>'<button class="btn '+cls+'" data-do="'+act+'">'+(icon?ic(icon,15):'')+text+'</button>'
const pills=(field,options,value=S[field])=>'<div class="pillset">'+Object.entries(options).map(([k,v])=>'<button data-set="'+field+'" data-v="'+k+'" aria-pressed="'+(k==value)+'" class="'+(k==value?'on':'')+'">'+v+'</button>').join('')+'</div>'
const sel=(k,items,v=S[k])=>'<select data-change="'+k+'" aria-label="'+({verifyAt:'已核对报次',ri:'起报时间',rsite:'回放地点',duration:'连续时长',pass:'卫星过境',risk:'预报时效',band:'分组',id:'地点',changeLead:'逐场核对提前量',tyLead:'预报提前量',omit:'剔除一场台风'}[k]||'选择')+'">'+items.map((o,i)=>{let [key,name]=Array.isArray(o)?o:[i,o];return '<option value="'+key+'" '+(key==v?'selected':'')+'>'+name+'</option>'}).join('')+'</select>'
const tag=(s,w=false)=>'<span class="badge '+(w?'warm':'')+'">'+s+'</span>',table=(headers,rows,hi=-1)=>'<div class="table"><table><thead><tr>'+headers.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr class="'+(i===hi?'strong':'')+'">'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const card=(label,v,unit,note,teal=false)=>'<div class="card"><small>'+label+'</small><div class="figure '+(teal?'accent':'')+'">'+v+'<em>'+unit+'</em></div><small>'+note+'</small></div>'
const intro=(h,sub,tools='')=>'<div class="intro"><div><h1>'+h+'</h1><span class="dim">'+sub+'</span></div><div class="row">'+tools+'</div></div>'
const blue='#3777ba',green='#008876',gold='#d67e34',gray='#8599ac',purple='#9569bc'
function notice(m){clearTimeout(nt);$('#notice').textContent=m;$('#notice').style.display='block';nt=setTimeout(()=>$('#notice').style.display='none',3900)}
function dialog(title,body){$('#inner').innerHTML='<div class="modalhead"><h2>'+title+'</h2><button aria-label="关闭" data-do="close">'+ic('x',20)+'</button></div>'+body;$('#dialog').showModal();$('#dialog').scrollTop=0}
function csv(name,rows){
 const q=v=>'"'+String(v??'').replaceAll('"','""')+'"'
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'}));a.download='澜图-'+name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2500)
}
async function get(k){
 if(off){
  const bytes=Uint8Array.from(atob(window.PACK[k]),c=>c.charCodeAt(0))
  const o=new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')))
  return k.endsWith('.bin')?new Uint16Array(await o.arrayBuffer()):o.json()
 }
 const r=await fetch(k,{cache:'no-store'});if(!r.ok)throw Error('无法读取 '+k)
 return k.endsWith('.bin')?new Uint16Array(await r.arrayBuffer()):r.json()
}
const img=k=>off?window.IMAGES[k]:k
const lg=lines=>'<div class="legend">'+lines.map(([n,c,d])=>'<span><i class="'+(d||'')+'" style="--c:'+c+'"></i>'+n+'</span>').join('')+'</div>'
function chart(lines,opt={}){
 const small=innerWidth<590,W=small?365:(opt.w||555),height=small?183:(opt.h||176),l=32,r=W-14,b=height-23,top=13,N=lines[0][2].length
 let all=lines.flatMap(a=>a[2]);if(opt.pi)all.push(...opt.pi.map((v,i)=>lines[0][2][i]+v),...opt.pi.map((v,i)=>Math.max(0,lines[0][2][i]-v)))
 if(opt.bounds)all.push(...opt.bounds.flat())
 let lo=Math.max(0,Math.min(...all)*.87),hi=Math.max(...all)*1.06,span=hi-lo
 const step=([.02,.05,.1,.2,.25,.5,1,2,2.5,3,4,5,10].find(n=>n>=span/4.7)||10)
 lo=Math.floor(lo/step)*step;hi=Math.max(lo+step,Math.ceil(hi/step)*step)
 const x=i=>l+(r-l)*i/(N-1),y=v=>top+(b-top)*(hi-v)/(hi-lo),points=a=>a.map((v,i)=>fmt(x(i),1)+','+fmt(y(v),1))
 let z='<svg viewBox="0 0 '+W+' '+height+'" role="img" aria-label="'+lines.map(v=>v[0]).join('、')+'趋势图" style="font-size:'+(small?11.5:11)+'px;fill:#617b89">'
 for(let i=0;i<=Math.round((hi-lo)/step);i++){let v=lo+i*step;z+='<path d="M'+l+' '+y(v)+' H'+r+'" stroke="#dce7eb" stroke-dasharray="3 3"/><text text-anchor="end" x="'+(l-6)+'" y="'+(y(v)+3.5)+'">'+Number(fmt(v,2))+'</text>'}
 for(const j of (opt.ticks||[0,5,11,17,23]))z+='<text x="'+x(j)+'" text-anchor="'+(j===N-1?'end':j===0?'start':'middle')+'" y="'+(height-4)+'">'+(opt.labels?.[j]||'+'+(j+1)+'h')+'</text>'
 if(opt.bounds)z+='<polygon points="'+points(opt.bounds[1]).concat(points(opt.bounds[0]).reverse()).join(' ')+'" fill="#37c8ab" opacity=".22"/>'
 if(opt.pi){let p=opt.pi,a=lines[0][2];z+='<polygon points="'+points(a.map((v,i)=>v+p[i])).concat(points(a.map((v,i)=>Math.max(0,v-p[i]))).reverse()).join(' ')+'" fill="#37c8ab" opacity=".17"/>'}
 for(const [n,c,a,d]of [...lines].reverse()){
  z+='<polyline fill="none" stroke="'+c+'" stroke-width="'+(n===lines[0][0]?2.7:1.9)+'" stroke-linejoin="round" stroke-linecap="round" '+(d?'stroke-dasharray="5 5"':'')+' points="'+points(a).join(' ')+'"/>'
 }
 if(opt.cur!=null){
  let j=opt.cur
  z+='<path d="M'+x(j)+' '+top+' V'+b+'" stroke="#668994" stroke-dasharray="3 3"/>'
  for(let [,c,a]of lines)z+='<circle cx="'+x(j)+'" cy="'+y(a[j])+'" r="4.4" fill="'+c+'" stroke="#fff" stroke-width="2"/>'
 }
 return '<div class="chart '+(opt.action?'interactive':'')+'" '+(opt.action?'data-chart="'+opt.action+'" data-left="'+(l/W)+'" data-right="'+(r/W)+'"':'')+'>'+z+'</svg></div>'
}
function spark(a){let v=Math.min(...a),d=Math.max(.08,Math.max(...a)-v),p=a.map((w,i)=>(i*100/23).toFixed(1)+','+(25-20*(w-v)/d).toFixed(1)).join(' ');return '<svg class="spark" viewBox="0 0 100 29" preserveAspectRatio="none"><polygon points="0,29 '+p+' 100,29" fill="#d9f2ed"/><polyline fill="none" points="'+p+'" stroke="#0a998b" stroke-linejoin="round" stroke-width="1.7"/></svg>'}
function sites(){
 if(S.kind==='grid')return L.sites.map((q,i)=>({...q,idx:i,pi:G.pi}))
 return L.buoys.filter(v=>v.joint).map(b=>({...L.sites[b.site],...b,h:b.v4||b.ty||b.storm||b.joint,idx:b.site,pi:b.v4?b.v4pi:b.ty?TY.pi:b.storm?ST.pi:B.pi,name:b.name+'浮标'}))
}
function mapBase(dots=''){
 const places=[['福州',119.29,26.08],['莆田',119,25.46],['泉州',118.6,24.91],['厦门',118.1,24.46],['汕头',116.67,23.36],['台北',121.53,25.04],['台中',120.67,24.15],['高雄',120.30,22.64]]
 return '<svg viewBox="0 0 810 450" preserveAspectRatio="none" aria-label="台湾海峡局部地形示意"><image width="810" height="450" href="'+img('strait.png')+'" preserveAspectRatio="none"/><g fill="none" stroke="#b8eafb" opacity=".10" stroke-dasharray="3 6">'+range(8).map(i=>'<path d="M'+(90+100*i)+' 0v450 M0 '+(95+100*i)+'h810"/>').join('')+'</g>'+places.filter(([n])=>n!=='台北'&&(dots||S.kind==='buoy'||!['泉州','厦门','莆田'].includes(n))).map(([n,x,y])=>'<g transform="translate('+((x-115.1)*100)+' '+((26.95-y)*100)+')"><circle r="2.7" fill="#d6e8ef"/><text x="-7" y="5" text-anchor="end" fill="#e0eff5" font-size="14">'+n+'</text></g>').join('')+'<g fill="#b5cfdf" font-size="16" letter-spacing="10"><text x="129" y="127">福建</text><text x="600" y="258" transform="rotate(-60,600,258)">台湾岛</text></g>'+dots+'</svg>'
}
function mapView(list){
 const b=S.kind==='buoy'
 return '<div class="map">'+mapBase()+'<div class="mapTop">'+switchKind()+'</div><div class="north">N<svg width="18" height="23" viewBox="0 0 18 23"><path d="M9 0L1 22 9 17 17 22Z" fill="white"/><path d="M9 0V17L17 22Z" fill="#8eb5c4"/></svg></div>'+list.map((s,i)=>{
  const val=s.h[S.hr],left=b?i==1:[1,2,4,5,6,7].includes(i),col=val<1.5?'#75edd5':val<2.5?'#ffd68f':'#ff9a7e'
  return '<button data-site="'+i+'" title="'+s.name+'　'+fmt(val)+' 米" aria-label="'+s.name+'预报" class="mark '+(left?'left ':'')+(b?'bu ':'')+(i===S.id?'active':'')+'" style="left:'+((s.lon-115.1)/8.1*100)+'%;top:'+((26.95-s.lat)/4.5*100)+'%;--dot:'+col+'"><i class="dot"></i><span class="tag"><span>'+s.name.replace(/东侧|外海|东南|南侧|西侧|浮标/,'')+'</span><b>'+fmt(val)+'</b></span></button>'
 }).join('')+'<div class="mapCaption">'+[['#75edd5','< 1.5'],['#ffd68f','1.5–<2.5'],['#ff9a7e','≥ 2.5 m']].map(([c,n])=>'<span><i style="background:'+c+'"></i>'+n+'</span>').join('')+'</div><span class="mapnote">GEBCO · ESA　局部示意</span></div>'
}
const switchKind=()=>pills('kind',{grid:'外海网格',buoy:'近岸浮标'})

// Cloud generation is independent of the browser. Fetch only the published file.
let cloudReadFailed=false,lastRead=0
const cloudMinute=60000
const cloudRecord='<a href="https://github.com/JacksonAlexXander/lantu-wave/actions/workflows/forecast.yml" target="_blank" rel="noopener noreferrer">运行记录</a>'
const cloudInterval=now=>now>=L.issued+H?cloudMinute:5*cloudMinute
const cloudComplete=d=>Number.isFinite(d.cloud?.completed)?d.cloud.completed:0
const cloudFreshness=()=>{
 const age=Date.now()-L.issued
 if(age>=24*H)return ['预报已过期','24 小时预报已结束，仅供回看。']
 if(age>=H+15*cloudMinute)return ['云端更新延迟','本小时预报尚未发布，仍显示 '+short(L.issued)+' 起报的数据。']
 if(!cloudComplete(L))return ['预报快照','等待首次云端更新。']
 if(cloudReadFailed)return ['未能同步','本次未能读取新版，继续显示已有预报。']
 return ['云端预报','']
}
function cloudStatus(){
 const [label,warning]=cloudFreshness()
 const ready=L.buoys.filter(b=>b.joint)
 const n=L.cloud?.counts?.v4??ready.filter(b=>b.v4).length
 return '<span class="status '+(warning||n<4?'warm':'')+'">'+label+'</span>'
}
function cloudDetails(){
 const completed=cloudComplete(L),[,warning]=cloudFreshness()
 const available=L.buoys.filter(b=>b.joint),n=L.cloud?.counts?.v4??available.filter(b=>b.v4).length
 const downgraded=available.filter(b=>!b.v4)
 const missing=['马祖','金门','澎湖','七美'].filter(name=>!available.some(b=>b.name===name))
 const counts=['V4 '+n+'/4 站']
 if(downgraded.length)counts.push('降级 '+downgraded.map(b=>b.name+' '+(b.ty?'V3':b.storm?'V2':'原联合')).join('、'))
 if(missing.length)counts.push(missing.join('、')+' 缺报')
 const when=completed?'云端生成 '+short(completed):'快照采集 '+short(L.fetched)
 const warn=warning+(cloudReadFailed&&warning&&!warning.includes('读取')?' 重新读取失败。':'')
 return '<div class="cloudLine" role="status">'+
  '<span>'+ic('refresh-cw',13)+when+'</span>'+
  '<span class="'+(n<4?'degraded':'')+'">'+counts.join(' · ')+'</span>'+
  '<span>按小时起报 · 预约发布与定时补查</span>'+cloudRecord+
  (warn?'<strong>'+warn+'</strong>':'')+'</div>'
}
const liveTools=()=>cloudStatus()+'<button class="btn" title="重新读取云端已发布的预报" data-do="refresh" '+(S.refreshing?'disabled':'')+'>'+ic('refresh-cw',15)+(S.refreshing?'检查中…':'检查更新')+'</button>'+btn('download','导出预报','download','primary')
function sea(){
 let list=sites(),j=S.hr
 let html=intro('台湾海峡近海',bj(L.issued)+' 起报　·　北京时间',liveTools())+cloudDetails()
 if(!list.length)return html+switchKind()+'<p class="card pad mt">当前浮标数据不足，请查看外海网格或稍后更新。</p>'
 if(S.id>=list.length)S.id=0
 const a=list[S.id],b=S.kind==='buoy',h=a.h[j],hi=Math.max(...a.h),mx=a.h.indexOf(hi)
 const lines=[[b?(a.v4?'V4 试验版':a.ty?'风浪融合 V3':a.storm?'风场增强 V2':'原联合模型'):'卫星订正预报',green,a.h],['GFS 格点预报',blue,a.gfs,true]]
 if(b&&a.v4)lines.push(['V3 风浪融合',gold,a.ty,true])
 else if(b&&a.ty)lines.push(['风场增强 V2',gold,a.storm,true])
 else if(b&&a.storm)lines.push(['原联合',gold,a.joint,true])
 html+='<div class="cols"><div class="card mainMap">'+mapView(list)+'<div class="timeline"><button class="play" data-do="play" aria-label="'+(S.playing?'暂停':'播放')+'">'+ic(S.playing?'pause':'play',17)+'</button><div class="track"><input aria-label="预报时效" type="range" id="time" min="0" max="23" value="'+j+'"><div><span>+1h</span><span>+6h</span><span>+12h</span><span>+18h</span><span>+24h</span></div></div><div class="timeText">'+short(stamp(j))+'<small>提前 '+(j+1)+' 小时</small></div></div></div>'
 html+='<article class="card pad hero"><div class="between"><div><div class="place">'+ic('map-pin',20)+'<h2>'+a.name+'</h2></div><small class="tight">'+fmt(a.lat,b?4:2)+'°N　'+fmt(a.lon,b?4:2)+'°E　·　'+(b?a.id+'　上小时实测 '+fmt(a.lastInput)+' m':'0.25° 海浪网格')+'</small></div>'+tag('+'+(j+1)+' h　'+hm(stamp(j)))+'</div>'
 html+='<div class="bigline"><div class="feature"><small>预报有效波高</small><strong class="big">'+fmt(h)+'<em>m</em></strong></div><div class="heroAside"><small>标称 80% 经验区间</small><strong>'+fmt(Math.max(0,h-a.pi[j]))+' – '+fmt(h+a.pi[j])+' m</strong></div></div>'
 html+='<div class="metrics">'+[['平均周期',fmt(a.period[j],1),'s'],['波浪来向',Math.round(a.direction[j])+'°',brg(a.direction[j])],['10 m 风速',fmt(a.wind[j],1),'m/s']].map(([t,v,u])=>'<div><small>'+t+'</small><strong>'+v+' <small>'+u+'</small></strong></div>').join('')+'</div>'
 html+=lg([...lines.map(([n,c,,d])=>[n,c,d?'dash':'']),['逐时区间',green,'area']])+chart(lines,{cur:j,pi:a.pi,action:'time',labels:range(24).map(i=>hm(stamp(i))),h:155})
 html+='<div class="heroEnd"><small>24 小时峰值 <b>'+fmt(hi)+' m</b> · '+short(stamp(mx))+'</small><button class="plain" data-do="toWindow">筛选窗口 '+ic('arrow-right',15)+'</button></div></article></div>'
 html+='<div class="between sectionHead"><h2>'+(b?'四站浮标预报':'十点波高对比')+'　<span class="dim">'+short(stamp(j))+'</span></h2><span class="dim">各点未来 24 小时趋势</span></div><div class="strip '+(b?'four':'')+'">'+list.map((v,i)=>'<button class="station '+(S.id===i?'on':'')+'" data-site="'+i+'"><span class="label">'+ic(b?'radio':'locate-fixed',14)+v.name+'<small>'+(b?v.id:'+'+(j+1)+'h')+'</small></span><strong>'+fmt(v.h[j])+' <span class="dim">m</span></strong>'+spark(v.h)+'</button>').join('')+'</div>'
 html+='<p class="sub mt">'+(b?'浮标使用 V4 试验版，补充风浪资料缺失时回退到 V3。早期波浪场缺失时使用风场增强 V2，早期风场也缺失时退回原联合模型。风速、波向和周期取相邻 GFS 网格，格点与浮标位置不同。':'波高使用历史卫星过境资料订正，卫星不逐小时过境。周期、波向、风速与蓝色虚线来自 GFS 模式。')+' 区间按各时效误差估计，不保证覆盖整段过程。颜色用于区分波高。</p>'
 if(b&&a.ty)html+='<p class="tip warn tight">六场台风回测中，'+(a.v4?'V4':'V3')+' 的标称 80% 区间只覆盖 '+pct(a.v4?V4.ty600.coverage:TY.ty600.coverage)+' 的实测值，区间上界不能当作最高可能波高。</p>'
 if(b)html+='<div class="card pad mt"><h2>最近 48 小时的浮标记录</h2><p class="sub tight">仅显示有观测的时次。若起报前 1 小时缺报，或此前 12 小时少于 8 条记录，暂停对应站点预报。</p>'+table(['测站','有效时次','最近观测时间','实测波高','距参考格点','波高模型','波浪场起报'],L.buoys.map(r=>[r.name+' '+r.id,r.rows.length,r.rows.length?short(r.rows.at(-1)[0]):'—',r.rows.length?fmt(r.rows.at(-1)[1])+' m':'—',r.km+' km',r.v4?'V4 试验版':r.ty?'风浪融合 V3':r.storm?'风场增强 V2':r.joint?'原联合':'缺报',r.ty?short(r.tyCycle):'—']))+'</div>'
 if(b){
  let peaks=list.map(v=>({s:v.name,hi:Math.max(...v.h),from:v.h.findIndex(h=>h>=3),check:v.ty?v.h.findIndex((h,i)=>tyFlag(v,i)):null,near:v.h.findIndex((h,i)=>h+v.pi[i]>=3)}))
  html+='<section class="card pad mt"><div class="between"><h2>未来 24 小时　·　3 米高浪筛查</h2><button class="plain" data-panel="storm">查看漏报与误报 '+ic('arrow-right',14)+'</button></div>'+table(['浮标','预测峰值','点值首次达到','V3 联合判别首次触发','区间上界首次达到'],peaks.map(p=>[p.s,fmt(p.hi)+' m',p.from<0?'未达到':short(stamp(p.from)),p.check==null?'—':p.check<0?'未达到':short(stamp(p.check)),p.near<0?'未达到':short(stamp(p.near))]))+'<p class="sub tight">V3 联合判别按 V2 和 V3 的加权结果试验性筛查，未触发仍可能漏报。区间上界用于扩大筛查范围，不能替代预警。</p></section>'
 }
 return html+researchLinks()
}

function windowsData(){
 const places=sites(),rows=places.map(s=>s.h.map((v,j)=>v+(S.strict?s.pi[j]:0))),pick=S.chosen.filter(i=>i<places.length)
 const pass=rows.map((row,i)=>row.map((v,j)=>v<=S.win&&(!S.windOn||places[i].wind[j]<=S.wind)))
 const together=range(24).map(j=>pick.length>0&&pick.every(i=>pass[i][j]))
 const runs=[];for(let j=0;j<24;){if(!together[j]){j++;continue}let k=j;while(k<24&&together[k])k++;if(k-j>=S.duration)runs.push([j,k-1]);j=k}
 return {places,rows,pick,pass,together,runs,qualified:j=>runs.some(([x,y])=>j>=x&&j<=y)}
}
function windowsView(){
 const {places,rows,pick,pass,together,runs,qualified}=windowsData()
 let html=intro('作业窗口预筛','风电运维排班演示　·　'+bj(L.issued)+' 起报　·　北京时间',switchKind()+btn('windowCSV','导出筛选','download','primary'))+cloudDetails()
 html+='<div class="card pad"><div class="controls"><label>波高上限 <input id="height" type="number" min="0.2" max="10" step="0.1" value="'+S.win+'"> m</label><label>连续整点 '+sel('duration',range(24).map(i=>[i+1,(i+1)+' 个']))+'</label><label><input id="windOn" type="checkbox" '+(S.windOn?'checked':'')+'>10 m 风速上限 <input id="wind" type="number" min="1" max="55" step="1" value="'+S.wind+'" '+(S.windOn?'':'disabled')+'> m/s</label><div class="spacer"></div>'+pills('strict',{no:'预报值',yes:'区间上界'},S.strict?'yes':'no')+'</div><p class="sub mt">输入示例阈值，勾选要同时满足的地点。每格代表北京时间的一个整点。'+(S.strict?'上界为预报值加该时效的历史绝对误差 80% 分位数。':'勾选风速后，按附近 GFS 格点的风速同时筛选。')+'</p></div>'
 html+='<div class="card pad mt"><div class="between"><div><h2>共同候选时段　<span class="accent">'+runs.length+' 段</span></h2><p class="sub tight">已选 '+pick.length+' 处　·　'+(S.strict?'波高上界':'预报波高')+' ≤ '+S.win+' m'+(S.windOn?'　·　风速 ≤ '+S.wind+' m/s':'')+'</p></div><div class="row">'+btn('selectAll','全选','','sm')+btn('selectOne','只选当前点','','sm')+'</div></div>'
 html+='<div class="ranges mt">'+(runs.length?runs.map(([j,k])=>'<div><b>'+short(stamp(j))+' — '+(bj(stamp(k)).slice(0,10)===bj(stamp(j)).slice(0,10)?hm(stamp(k)):short(stamp(k)))+'</b><small>连续 '+(k-j+1)+' 个整点　·　峰值 '+fmt(Math.max(...pick.flatMap(i=>rows[i].slice(j,k+1))))+' m</small></div>').join(''):'<span class="sub">'+(pick.length?'当前条件下没有满足连续时长的共同窗口。':'请至少勾选一个地点。')+'</span>')+'</div><div class="bands"><div class="heat"><b>地点 / 时</b>'+range(24).map(j=>'<span class="time" title="'+bj(stamp(j))+'">'+hm(stamp(j)).slice(0,2)+'</span>').join('')
 html+=rows.map((r,i)=>'<label class="siteToggle"><input data-check="'+i+'" type="checkbox" '+(pick.includes(i)?'checked':'')+'>'+places[i].name+'</label>'+r.map((v,j)=>'<button data-point="'+i+','+j+'" class="cell '+(pass[i][j]?'good ':'')+(pick.includes(i)?'':'off')+'" title="'+short(stamp(j))+'　'+fmt(v,3)+' m　风速 '+fmt(places[i].wind[j],1)+' m/s">'+fmt(v,1)+'</button>').join('')).join('')
 html+='<b>共同筛选</b>'+range(24).map(j=>'<b class="cell '+(qualified(j)?'run':together[j]?'good':'miss')+'">'+(qualified(j)?'✓':together[j]?'·':'–')+'</b>').join('')+'</div></div><p class="sub mt">浅绿代表该整点满足条件，深绿代表满足连续时长，米色代表超限。数值显示至一位小数，按未简写值筛选。点击格子查看预报。</p></div>'
 const f={joint:V4.window[0],upper:V4.window[1]}
 html+='<div class="flow mt"><div class="card pad"><h2>收紧条件会漏掉多少窗口？</h2><p class="sub tight">V4 试验版回测，四站实测波高 ≤ 1.5 m、连续 4 个整点，不含风速。</p>'+table(['筛选依据','候选中符合','找回的符合窗口'],[['预报值',pct(f.joint.precision),pct(f.joint.recall)],['区间上界',pct(f.upper.precision),pct(f.upper.recall)]])+'</div><div class="card pad"><h2>窗口的使用边界</h2><p class="sub tight">该功能供排班初筛。整点间仍可能出现突变，候选窗口不等同于连续可作业时间。尚未考虑阵风、流、能见度、船型与靠泊限制。网格值无法代表某台风机或某条航线，不能用作出海许可。</p></div></div>'
 return html
}
function remote(){
 if(S.rs==='hs')return opticalHeight()
 let html=intro('卫星遥感','历史过境样本　·　可见光纹理与测高仪分开解读',remoteSwitch())
 if(S.rs==='opt'){
 const d=O[S.tile]
 html+='<div class="card pad"><div class="between"><div><h2>'+d.name+'</h2><small class="tight">'+bj(Date.parse(d.utc))+' 北京时间　·　'+fmt(d.lat,4)+'°N　'+fmt(d.lon,4)+'°E</small></div>'+pills('tile',{0:'平潭',1:'厦门',2:'东山',3:'南澳'})+'</div>'
 html+='<div class="triple mt">'+[['rgb','真彩色影像','Sentinel-2 L2A','10 m 像元，截取 '+fmt(d.window_m/1000)+' km 见方的海面。'],['texture','海面纹理','去趋势与增强','对可见光波段去除缓变背景，增强局地亮暗起伏。'],['spectrum','二维频谱','主峰与镜像峰','对称谱峰间的轴线给出波纹法线，不能判定传播正反。']].map(([k,n,label,p],i)=>'<div><div class="optic"><img src="'+img('optical/'+d[k])+'" alt="'+d.name+n+'"><span class="num">0'+(i+1)+'　'+n+'</span><button aria-label="放大'+n+'" data-zoom="'+d[k]+'">'+ic('expand',16)+'</button></div><div class="opticText"><h3>'+label+'</h3><p>'+p+'</p></div></div>').join('')+'</div></div>'
 html+='<div class="quad metricCards mt">'+card('主纹理波长',fmt(d.wavelength_m,1),'m','空间频率的倒数',true)+card('波纹法线轴向',fmt(d.axis_deg,1),'°','从真北顺时针，模 180°')+card('峰值 / 同频环中位数',fmt(d.peak_ratio,1),'倍','反映谱峰突出程度')+card('分区一致性',d.agreement+' / 4','','子区结果与全窗一致的数量')+'</div>'
 html+='<div class="flow mt"><div class="card pad"><h3>可见光能告诉我们什么？</h3><p class="sub tight">这四景为人工精选的历史例子。亮暗还受太阳耀斑、云、纹理与水色影响。频谱只给出候选波长和轴向，没有把亮度换算成米级波高。波高订正使用测高仪产品。</p><p class="sub tight"><a href="'+d.source+'" target="_blank" rel="noopener">查看源影像记录 ↗</a>　'+d.attribution+'</p></div><div class="card pad noteRow"><button data-zoom="'+C.rgb+'"><img src="'+img('optical/'+C.rgb)+'" alt="平潭云覆盖"></button><div><h3>拒识示例　·　平潭云覆盖 '+fmt(C.cloud_pct,1)+'%</h3><p class="sub tight">'+bj(Date.parse(C.utc)).slice(0,10)+' 的 10.24 km 窗口大部分被云遮挡，跳过频谱估计。<a href="'+C.source+'" target="_blank" rel="noopener">原始记录 ↗</a></p></div></div></div>'
 }else{
 const f=P[S.pass],r=G.sat.all,j=S.pt
 let dots=P.map((p,i)=>'<circle data-pass="'+i+'" cx="'+(p.lon-115.1)*100+'" cy="'+(26.95-p.lat)*100+'" r="4.5" fill="'+(p.band==='near'?'#67ead1':'#f7bc66')+'" opacity=".68"><title>'+p.sat+' '+short(p.stamp)+'</title></circle>').join('')+'<circle cx="'+(f.lon-115.1)*100+'" cy="'+(26.95-f.lat)*100+'" r="11" fill="none" stroke="white" pointer-events="none" stroke-width="3"/>'
 html+='<div class="quad metricCards">'+card('配对记录',r.n,'组',r.passes+' 趟过境 · '+r.sat+' 颗卫星')+card('订正前 MAE',fmt(r.multi.mae,3),'m','同批卫星波高')+card('订正后 MAE',fmt(r.adjust.mae,3),'m','1–24 小时平均',true)+card('匹配距离中位数',fmt(r.km,1),'km','时间差中位数 '+fmt(r.gap,1)+' 分钟')+'</div>'
 html+='<div class="flow mt"><div class="card pad"><div class="between"><h2>测高仪过境位置</h2>'+tag('2026 年 1–6 月')+'</div><div class="map passMap mt">'+mapBase(dots)+'</div><p class="sub tight">青色为组内最近岸距 10–50 km，橙色为全组均超过 50 km。选择点位可对照历次预报。</p></div>'
 const lines=[['过境波高',gold,Array(24).fill(f.swh)],['订正后',green,f.adjust],['订正前',blue,f.multi,true]]
 html+='<div class="card pad"><div class="between"><h2>'+f.sat+'</h2>'+tag(L.sites[f.site].name)+'</div><div class="controls mt">'+btn('prevPass','','chevron-left','sm')+sel('pass',P.map((a,i)=>[i,short(a.stamp)+' · '+L.sites[a.site].name]))+btn('nextPass','','chevron-right','sm')+'</div><p class="sub tight">同一次过境 '+f.points+' 个采样点　·　中位波高 <b>'+fmt(f.swh)+' m</b>　·　距网格 '+fmt(f.km,1)+' km</p><div class="mt">'+lg(lines.map(([n,c,,d])=>[n,c,d?'dash':'']))+'</div>'+chart(lines,{cur:j,action:'pt'})+'<p class="tip">固定过境时刻，比较不同提前量。提前 '+(j+1)+' 小时，订正前 '+fmt(f.multi[j])+' m，订正后 '+fmt(f.adjust[j])+' m，绝对误差 '+fmt(Math.abs(f.swh-f.adjust[j]))+' m。</p></div></div>'
 html+='<div class="card pad mt between"><p class="sub">仅采用 QC=1、距岸大于 10 km 的 IMOS 沿轨记录，按 25 km 内最近网格和同次过境取中位数。<br>与最近整点对齐，组内采样时刻的中位数距整点不超过 30 分钟。配对数据只用于外部观测对照。</p>'+btn('passCSV','导出配对','download')+'</div>'
 }
 return html
}
function followRows(){
 const f=L.forward||{issues:[],rows:[]},issue=f.issues.includes(+S.verifyAt)?+S.verifyAt:f.issues.at(-1)
 return {f,issue,rows:f.rows.filter(r=>r.issue===issue)}
}
function followPage(){
 const {f,issue,rows}=followRows()
 let html=intro('模型检验','按实际留存文件核对　·　北京时间',evalSwitch())
 if(!rows.length)return html+'<div class="card pad"><h2>等待后续实测</h2><p class="sub mt">下一次发布预报时，将用新到的实测核对先前保存的预报。回算结果不计入本页。</p></div>'
 const label=rows.every(v=>v.method==='v4')?'V4 试验版':rows.every(v=>v.method==='ty')?'风浪融合 V3':rows.every(v=>v.method==='storm')?'风场增强 V2':rows.some(v=>['v4','ty','storm'].includes(v.method))?'首次保存':'原联合'
 const prof=rows=>[rows.length,mae(rows.map(d=>d.obs),rows.map(d=>d.pred)),mae(rows.map(d=>d.obs),rows.map(d=>d.base))]
 const summary=prof(rows),names=[...new Set(rows.map(d=>d.name))]
 const selected=names.includes(S.verifySite)?S.verifySite:names[0],group=rows.filter(d=>d.name===selected).sort((a,b)=>a.valid-b.valid)
 const ahead=d=>(d.valid-d.completed)/60000
 html+='<div class="controls card pad"><label>已核对报次 '+sel('verifyAt',f.issues.slice().reverse().map(d=>[d,bj(d)]),issue)+'</label>'+tag('已有 '+f.issues.length+' 个报次可核对')+'<span class="spacer"></span>'+btn('followCSV','导出本站与其他站明细','download','primary')+'</div>'
 html+='<div class="quad metricCards mt">'+card('后到的实测',summary[0],'对',names.length+' 站 · '+new Set(rows.map(d=>d.valid)).size+' 个有效时刻')+card(label+' MAE',fmt(summary[1],3),'m','仅统计当前报次',true)+card('持续性 MAE',fmt(summary[2],3),'m','延用起报前 1 小时观测')+card('最早保存时间',hm(Math.min(...rows.map(q=>q.completed))),'','以首次保存完成为准')+'</div>'
 const lines=[['后到实测',blue,group.map(d=>d.obs)],[label,green,group.map(d=>d.pred)],['持续性',gold,group.map(d=>d.base),true]]
 const ticks=range(group.length).filter(i=>i===0||i===group.length-1||i%Math.ceil(group.length/5)===0&&i<group.length-1)
 html+='<div class="flow mt"><div class="card pad"><div class="between"><h2>同报次对照　<span class="dim">m</span></h2>'+pills('verifySite',Object.fromEntries(names.map(n=>[n,n])),selected)+'</div><div class="mt">'+lg(lines.map(([n,c,,d])=>[n,c,d?'dash':'']))+'</div>'+(group.length>1?chart(lines,{labels:group.map(d=>hm(d.valid)),ticks,h:196}):'<p class="tip mt">仅到达一个时刻的观测，详见下表。</p>')+'<p class="sub tight">实测来自 '+bj(group[0].seen)+' 起保存的观测文件。横轴只列有观测的时次。</p></div>'
 html+='<div class="card pad"><h2>逐站核对　<span class="dim">MAE / m</span></h2><div class="mt">'+table(['浮标','样本',label,'持续性','本批较小'],names.map(n=>{const [count,a,b]=prof(rows.filter(q=>q.name===n));return [n,count,fmt(a,3),fmt(b,3),a===b?'相同':a<b?label:'持续性']}))+'</div><p class="tip warn tight">仅核对此前已保存的预报。单次结果受海况影响，不能据此推断长期精度或安全性。</p></div></div>'
 html+='<div class="card pad mt"><div class="between"><h2>'+selected+'浮标　·　逐时明细</h2><span class="dim">同一站、同一报次只用首次保存的预报</span></div><p class="sub tight">实际提前量从预报保存完成算起。保存前已经发生的时次不计入。</p>'+table(['有效时刻','标称时效','实际提前',label+' m','持续性 m','实测 m','预报偏差 m'],group.map(d=>[short(d.valid),'+'+d.lead+' h',fmt(ahead(d),1)+' 分钟',fmt(d.pred,3),fmt(d.base),fmt(d.obs),fmt(d.pred-d.obs,3)]))+'</div>'
 return html
}
function followCSV(){
 const {rows}=followRows()
 csv('预报实测核对',[['测站','站号','起报 北京时间','保存 北京时间','有效 北京时间','后到实测保存时间','标称时效 h','实际提前 min','版本','首次预报 m','持续性 m','实测 m','预报档案 UTC','观测档案 UTC'],...rows.map(d=>[d.name,d.id,bj(d.issue),bj(d.completed),bj(d.valid),bj(d.seen),d.lead,fmt((d.valid-d.completed)/60000,1),d.method,d.pred,d.base,d.obs,d.file,d.obsfile])])
}
function evalSwitch(){return pills('eval',{storm:'高浪检验',farm:'平潭风场',reading:'读图核对',pingtan:'平潭实测',follow:'预报跟踪',sat:'卫星测高',grid:'模式网格',prior:'V2 高浪',buoy:'V2 四站'})}


function metrics(){
 if(S.eval==='storm')return tyComparePage()
 if(S.eval==='farm')return fieldPage()
 if(S.eval==='reading')return farmPage()
 if(S.eval==='prior')return highPage()
 if(S.eval==='pingtan')return pingtanPage()
 if(S.eval==='follow')return followPage()
 let html=intro('模型检验','按时间留出　·　所有方法使用相同目标',evalSwitch())
 const b=S.eval==='buoy',sat=S.eval==='sat',r=b?{...B.all,coverage:ST.test.coverage,storm:{...ST.test.all.storm,lead:ST.test.leads.map(d=>d.storm.mae)}}:sat?G.sat[S.band]:G.test
 const specs=b?[['storm',newName,green],['joint','原联合模型',purple],['ridge','岭回归',blue],['persist','持续性',gold]]:sat?[['adjust','卫星订正',green],['multi','订正前',blue],['persist','持续性',gold]]:[['multi','十点联合模型',green],['local','单点模型',purple],['ridge','岭回归',blue],['persist','持续性',gold]]
 const m=r[specs[0][0]],lead=v=>v.lead||v.byLead
 let times=b?'2026 年 1–11 月，四站未来 24 小时实测完整的起报窗口。网格历史输入按有效时刻拼接，回放与在线报次可能有差异。':sat?'2026 年 1 月 2 日至 6 月 30 日。以每组卫星过境波高为参照，向前查找 24 个不同起报时刻。':'2026 年 1–11 月，检验对象为 GFS 拼接波高场，衡量模型预测该场的能力。'
 html+='<div class="between"><p class="sub">'+times+'</p>'+(sat?sel('band',[['all','全部过境'],['near','含 10–50 km 近岸点'],['offshore','全组距岸 > 50 km']]):'')+'</div>'
 html+='<div class="quad metricCards mt">'+card(b?'站点起报窗口':sat?'卫星配对':'区域起报窗口',cnt(b?B.split[3]:sat?r.n:G.split[3]),b?'个':sat?'组':'个',b?'四站合计，窗口有重叠':sat?r.passes+' 趟过境，按组比较':'每次 10 个网格点')+card('平均绝对误差',fmt(m.mae,4),'m','提前 1–24 小时的平均值',true)+card('较持续性误差降低',pct(1-m.mae/r.persist.mae),'','基线 '+fmt(r.persist.mae,4)+' m')+card('80% 区间实际覆盖',pct(b?r.coverage:sat?r.coverage:G.gridCoverage),'','逐时统计，非整段覆盖')+'</div>'
 html+='<div class="flow mt"><div class="card pad"><h2>误差随提前量变化　<span class="dim">MAE / m</span></h2><div class="mt">'+lg(specs.map(([,n,c])=>[n,c]))+'</div>'+chart(specs.map(([k,n,c])=>[n,c,lead(r[k])]),{h:215})+'</div><div class="card pad"><h2>同批样本表现　<span class="dim">单位为米</span></h2><div class="mt">'+table(['模型','MAE','RMSE','平均偏差','+24h MAE'],specs.map(([k,n])=>[n,...[r[k].mae,r[k].rmse,r[k].bias,lead(r[k])[23]].map(v=>fmt(v,4))]),0)+'</div><p class="sub tight">平均偏差为预报减参考值。'+(b?'持续性使用起报前 1 小时的浮标波高。':sat?'订正系数只由 2025 年 7 月前的配对拟合。':'持续性保持起报时刻的网格值。')+'</p></div></div>'
 if(b){
 const g=S.risk==='overall'?ST.test.all:ST.test.leads[+S.risk-1]
 html+='<div class="flow mt"><div class="card pad"><h2>分站误差</h2><div class="mt">'+table(['浮标','起报数','风场增强','原联合','持续性'],B.sites.map((s,i)=>[B.name[i],cnt(s.n),fmt(ST.test.sites[i].storm.mae,3),fmt(s.joint.mae,3),fmt(s.persist.mae,3)]))+'</div><p class="sub tight">按有效时刻分成 7 天区块重采样，增强减原联合的 MAE 差的 95% 区间为 '+ST.blocks.mae.map(v=>fmt(v,3)).join(' 至 ')+' 米。</p></div>'
 html+='<div class="card pad"><div class="between"><h2>实测 ≥ 3 m 时能否识别？</h2>'+sel('risk',[['overall','全部时效'],...range(24).map(i=>[i+1,'+'+(i+1)+' h'])])+'</div><div class="mt">'+table(['筛查依据','召回率','误报占比','CSI'],[['storm',newName],['joint','原联合'],['screen','增强上界'],['persist','持续性']].map(([k,n])=>[n,pct(g[k].recall),pct(g[k].far),fmt(g[k].csi,3)]))+'</div><p class="tip warn tight">全部时效中，高浪 MAE 为 '+fmt(m.highMae,3)+' 米。高浪共 '+R.uniqueHigh+' 个不同站时，模型容易低估。3 米仅为研究阈值，无法用于预警。</p></div></div>'
 }else if(sat)html+='<div class="card pad mt"><h2>距岸分组与跨星补充检验</h2><div class="mt">'+table(['分组','配对 / 组','订正前 MAE','订正后 MAE','误差差值 95% 区间'],[['含近岸点',G.sat.near],['全组超过 50 km',G.sat.offshore],['CFOSAT 单独检验',G.cf.all]].map(([n,a])=>[n,a.n,fmt(a.multi.mae,4),fmt(a.adjust.mae,4),a.deltaCI.map(v=>fmt(v,4)).join(' 至 ')]))+'</div><p class="sub tight">以过境段为单位配对重采样。CFOSAT 的区间跨零，尚不能确定订正改善能否稳定迁移。季节、海岸距离及同化资料重叠均会影响比较。</p></div>'
 else html+='<div class="card pad mt"><h2>十点平均绝对误差　<span class="dim">m</span></h2><div class="mt">'+table(['地点','十点联合','单点','岭回归','持续性'],L.sites.map((s,i)=>[s.name,...specs.map(([k])=>fmt(r[k].bySite[i],3))]))+'</div></div>'
 return html
}

const epoch=Date.parse('2024-07-01T00:00Z'),gridStart=Date.parse('2026-01-01T00:00Z')
let replayCache={}
function records(){
 const k=S.rkind,s=S.rsite,key=k+s
 if(replayCache[key])return replayCache[key]
 const a=binary[k];if(!a)return []
 let rows=[]
 if(k==='buoy'){
  for(let i=0;i<a.length;i+=99)if(a[i+1]===s){
   const get=(j)=>Array.from(a.subarray(i+j,i+j+24),v=>v/1000)
   rows.push({t:epoch+a[i]*H,obs:get(2),ml:Array.from(binary.v4.subarray(i/99*24,i/99*24+24),n=>n/1000),old:Array.from(binary.ty.subarray(i/99*24,i/99*24+24),n=>n/1000),ridge:get(50),single:get(74),persist:Array(24).fill(a[i+98]/1000)})
  }
 }else{
  const n=G.split[3],start=(n+48)*10
  for(let i=0;i<n;i++){
   const get=j=>Array.from(a.subarray(start+(j*n*10+i*10+s)*24,start+(j*n*10+i*10+s+1)*24),v=>v/1000)
   rows.push({t:gridStart+i*H,obs:range(24).map(j=>a[(i+25+j)*10+s]/1000),ml:get(0),ridge:get(1),single:get(2),persist:Array(24).fill(a[(i+24)*10+s]/1000)})
  }
 }
 replayCache={[key]:rows};return rows
}
function seek(how){
 const arr=records();if(!arr.length)return
 let best=-100,ix=0
 for(let i=0;i<arr.length;i++){
  const a=arr[i]
  let sc=how==='peak'?Math.max(...a.obs):how==='jump'?a.obs[23]-a.obs[0]:Math.max(...a.obs.map((v,j)=>Math.abs(v-a.ml[j])))
  if(sc>best){best=sc;ix=i}
 }
 S.ri=ix;S.fixed=null
}
function replay(){
 const buoy=S.rkind==='buoy',r=records()
 let html=intro('历史回放','2026 年 1–11 月　·　北京时间',pills('rkind',{buoy:'浮标实测',grid:'网格参考'})+btn('replayCSV','导出本次','download','primary'))
 if(!r.length)return html+'<p class="card load">正在读取逐时回放记录…</p>'
 if(S.ri==null||!r[S.ri])seek('peak')
 const a=r[S.ri],day=bj(a.t).slice(0,10),pick=r.map((v,i)=>[i,bj(v.t)]).filter(([,t])=>t.startsWith(day))
 const opts=buoy?B.name.map(n=>n+'浮标'):G.sites.map(x=>x[0])
 const lines=[[buoy?'浮标实测':'GFS 参考',blue,a.obs],[buoy?'V4 试验版':'联合模型',green,a.ml],[buoy?'风浪融合 V3':'单点模型',purple,buoy?a.old:a.single,true],['岭回归',gold,a.ridge,true],['持续性',gray,a.persist,true]]
 html+='<div class="card pad controls">'+sel('rsite',opts)+'<input type="date" aria-label="起报日期" id="day" value="'+day+'" min="'+bj(r[0].t).slice(0,10)+'" max="'+bj(r.at(-1).t).slice(0,10)+'">'+sel('ri',pick.map(([i,t])=>[i,t.slice(-5)]))+btn('prev','','chevron-left')+btn('next','','chevron-right')+'<span class="spacer"></span>'+btn('peak','最高波高','waves','primary')+btn('jump','最大增幅')+btn('worst','最大误差')+'</div>'
 html+='<div class="flow histview mt"><div class="card pad"><div class="between"><h2>'+opts[S.rsite]+'　<span class="dim">有效波高 / m</span></h2>'+tag(cnt(r.length)+' 个起报窗口')+'</div><div class="mt">'+lg(lines.map(([n,c,,d])=>[n,c,d?'dash':'']))+'</div>'+chart(lines,{h:230,w:710,cur:S.fixed?(S.fixed-a.t)/H-1:null,action:'fix',labels:range(24).map(j=>hm(a.t+(j+1)*H))})+'<p class="sub">选中曲线上任一小时，查看不同起报时间对它的预报。</p></div><div class="card pad"><h2>本次预报误差　<span class="dim">m</span></h2><div class="mt">'+table(['方法','MAE','最大绝对误差'],lines.slice(1).map(([n,c,p])=>[n,fmt(mae(p,a.obs),3),fmt(Math.max(...p.map((v,i)=>Math.abs(v-a.obs[i]))),3)]),0)+'</div><p class="sub mt">'+(buoy?'仅纳入未来 24 小时实测齐全的站点起报。曲线数据取整至毫米，模型检验按未取整波高判定。':'此处比较的是数值参考场，卫星过境检验请见遥感页。')+'</p></div></div>'
 const at=S.fixed||a.t+(a.obs.indexOf(Math.max(...a.obs))+1)*H,j=(at-a.t)/H-1,truth=a.obs[j]
 html+='<div class="card pad mt"><div class="between"><h2>同一时刻的滚动预报</h2><span>'+short(at)+'　'+(buoy?'实测':'参考')+' <b>'+fmt(truth)+' m</b></span></div><div class="eventRow mt">'+[24,18,12,6,3,1].map(h=>{const i=r.findIndex(v=>v.t===at-h*H);return '<button data-roll="'+i+'" data-at="'+at+'" class="'+(i===S.ri?'on':'')+'" '+(i<0?'disabled':'')+'><small>提前 '+h+' 小时</small><strong>'+(i<0?'—':fmt(r[i].ml[h-1])+' m')+'</strong><small>'+(i<0?'无完整窗口':'偏差 '+fmt(r[i].ml[h-1]-truth)+' m')+'</small></button>'}).join('')+'</div><p class="sub mt">极值案例按事后记录挑选，仅用于解释误差。历史输入使用 GFS 拼接档案，不能视为当时报次已发布的业务预报。</p></div>'
 return html
}
function help(){
 dialog('数据来源与方法','<div class="pad method"><p class="tip">澜图 · 台湾海峡近海波浪研究原型。网格与浮标代表不同的空间尺度。除标注的图轴假设外，页面使用北京时间，训练划分使用 UTC。供教学和研究，不能据此决定出航、靠泊或人员转移。</p><br>'+[
 ['网格场与多点预测','<a href="https://open-meteo.com/en/docs/marine-weather-api">Open-Meteo Marine</a> 的 NCEP GFS Wave 0.25° 以及 <a href="https://open-meteo.com/en/docs/historical-forecast-api">GFS 历史风场</a>，CC BY 4.0。使用起报及此前 36 小时的多尺度变化、空间差异和周期特征。2024 年 7 月至 2025 年 6 月训练，7–8 月早停，9–12 月校准。实时报次与拼接档案可能有差异，不代表优于业务预报。'],
 ['浮标早期模型','<a href="https://swell.fyi/research/">Swell.fyi 历史存档</a> 与 <a href="https://opendata.cwa.gov.tw/dataset/all/O-B0075-001">CWA 海况观测</a>，依政府资料开放授权条款。四站自 2025 年 1–9 月训练，10 月验证，11–12 月区间标定。输入前 24 小时可用实测和 GFS 风浪变化，最晚浮标值为起报前 1 小时。实测标签不填补。原联合用三个随机种子。风场增强 V2 采用四个随机种子，增加 <a href="https://open-meteo.com/en/docs/previous-runs-api">GFS 早期风场预报</a>，两版均直接输出 24 小时，缺少早期风场时沿用原联合。'],
 ['跨台风回算 V4 · 试验','以四站前一小时及之前的观测，结合 <a href="https://open-meteo.com/en/docs/previous-runs-api">GFS、ECMWF IFS 和 DWD ICON 早期风压预报</a>及 NOAA GFS Wave +6 至 +42 小时波浪场建立 80 个输入特征。2025 年 1–10 月训练，逐场剔除台风前后 72 小时的相关窗口，11 月辅助选型，12 月按预报高度和时效标定区间。查看 2026 年结果后追加气压加权与涨浪修正，仍需新台风检验。V3 联合判别独立运行。'],
 ['风浪融合 V3','加入 <a href="https://registry.opendata.aws/noaa-gfs-bdp-pds/">NOAA GFS Wave</a> 00、12 UTC 的波浪预报，起算时间早于本次起报至少 6 小时。新网络使用 2025 年 1–10 月训练、11 月选参数、12 月标定逐时区间。融合新网络的 70% 与 V2 的 30%，平滑校正上尾。2026 年按有效时刻匹配 <a href="https://www.jma.go.jp/jma/jma-eng/jma-center/rsmc-hp-pub-eg/besttrack.html">JMA 路径</a>，蔷琵使用经 JMA 资料核对的 Digital Typhoon 暂定定位。未使用未来台风路径作输入。历史归档不能证明当时通信和数据到达情况。'],
 ['卫星测高与订正','<a href="https://portal.aodn.org.au/details/91ae1b2f-39e4-4d30-a853-5deb774614ca">IMOS / AODN 多星沿轨波高</a>（2026 年访问，CC BY 4.0；经裁剪、质控及分组）。选用 QC=1 且距岸大于 10 km 的点，同星同过境按最近格点取中位数。用 '+G.satTrain+' 组早期配对训练 Huber 线性订正，作用于十点联合预测。卫星可能与数值模式同化资料重叠。Data was sourced from the Integrated Marine Observing System (IMOS) - IMOS is a national collaborative research infrastructure, supported by the Australian Government. Data was sourced from Australia’s Integrated Marine Observing System (IMOS) – IMOS is enabled by the National Collaborative Research Infrastructure strategy (NCRIS).'],
 ['可见光与底图','<a href="https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/S2L2A.html">Sentinel-2 L2A</a> 历史真彩与二维频谱。影像估高使用 2025–2026 年真实过境样本，与纹理波长示例和测高仪订正分开。Contains modified Copernicus Sentinel data (2022, 2023, 2025, 2026). <a href="https://doi.org/10.5285/1c44ce99-0a0d-5f4f-e063-7086abc0ea0f">GEBCO Compilation Group (2024), GEBCO 2024 Grid</a> 裁剪着色。岸线取自 <a href="https://doi.org/10.5281/zenodo.7254221">© ESA WorldCover project 2021</a> / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。地形仅作局部示意，不能用于导航。'],
 ['参考与误差解释','参考 <a href="https://proceedings.neurips.cc/paper_files/paper/2025/hash/7691484a7a35d5e2742279c1d926b778-Abstract-Conference.html">NeurIPS 2025 STELLA</a> 及 <a href="https://ojs.aaai.org/index.php/AAAI/article/view/40072">AAAI 2026 多尺度通道建模</a> 的时空特征与通道对照思路。MAE 为平均绝对误差，RMSE 为均方根误差。CSI 为命中数除以命中、漏报和误报数之和。重叠样本不独立。经验区间由标定期各提前量绝对误差 80% 分位数构建。'],

 ['云端生成与发布','按小时起报 · 预约发布与定时补查。GitHub Actions 预约在每个整点后的几分钟内启动，另在每小时第 7、22、37、52 分钟补查。云端发起预约预报时会一并安排 15 分钟后的独立复查。如仍有缺报，将在本小时内继续检查，最多三次。四站 V4 齐全时跳过重复计算，页面缺少已保存的报次时补发。缺少上一整点观测或有效样本不足时，单独标注缺报站名。排队和数据源延迟可能影响发布时间。更新失败时保留上一报。整点后 15 分钟仍未收到本小时预报，页面提示延迟。起报满 24 小时仅供回看。'+cloudRecord+'。'],
 ['浏览器同步','页面在前台时通常每 5 分钟核对一次。跨入新一小时后，未收到当小时预报前每分钟核对。切回页面时若距上次核对已满 1 分钟，会自动检查。点击“检查更新”仅读取已发布的预报。最近一次资料抓取开始于北京时间 '+bj(L.fetched)+'。'],
 ['连续核验','“预报跟踪”只纳入首次保存后才获得的实测。实际提前量从预报保存完成时算起。回放仅提供起报条件齐全的测试窗口。现场 CSV 文件由浏览器在当前页面处理。'],
 ['来源与许可','风浪数据由 <a href="https://open-meteo.com/">Open-Meteo</a> 提供，按 <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> 使用，已进行筛选、插值和模型订正。四站观测来自交通部中央氣象署 / 經濟部水利署，O-B0075-001、O-B0075-002 和站表 O-B0076-001，2024–2026 年。依<a href="https://data.gov.tw/license">政府資料開放授權條款第 1 版</a>使用，历史序列由 Swell.fyi 整理。JMA 台风路径按小时插值并节选，仅用于事后分析。'],
 ['平潭观测与图标','Generated using E.U. Copernicus Marine Service Information. <a href="https://doi.org/10.48670/moi-00036">漂流浮标</a> · <a href="https://doi.org/10.48670/moi-00179">卫星测高</a>。选取区域观测，计算与机位的距离并对照模式结果。<a href="https://zenodo.org/records/20311234">Zhu 等的 FT3 资料</a>（2026，CC BY 4.0）按整点汇总，保留缺测。图标采用 <a href="lucide-LICENSE.txt">Lucide（ISC）</a>。']
 ].map(([n,p])=>'<div class="sourceItem"><h3>'+n+'</h3><p>'+p+'</p></div>').join('')+'</div>')
 $('#inner a')?.focus({preventScroll:true});document.querySelectorAll('#inner a').forEach(a=>{a.target='_blank';a.rel='noopener'})
}
window.addEventListener('hashchange',()=>{
 if(!L)return
 const k=location.hash.slice(1)
 if(['storm','farm','reading','pingtan','visible'].includes(k))return jumpPanel(k)
 if(Object.hasOwn(tabs,k))page(k)
})
function render(){
 const slug=S.page==='metrics'&&['storm','farm','reading','pingtan'].includes(S.eval)?S.eval:S.page==='remote'&&S.rs==='hs'?'visible':S.page
 if(slug!==location.hash.slice(1)&&location.hash)history.replaceState(null,'','#'+slug)
 $('#nav').innerHTML=Object.entries(tabs).map(([k,[i,n]])=>'<button data-page="'+k+'" class="'+(k===S.page?'on':'')+'" '+(k===S.page?'aria-current="page"':'')+'>'+ic(i,17)+n+'</button>').join('')
 root.innerHTML=({sea,window:windowsView,metrics,replay,remote,typhoon:tyPage})[S.page]()
 if(S.page==='replay'&&!binary[S.rkind])loadReplay()
}
async function loadReplay(){
 let k=S.rkind;if(binary[k]||binary[k+'Loading'])return;binary[k+'Loading']=true
 try{if(k==='buoy'){[binary.v4,binary.ty,binary.buoy]=await Promise.all(['v4.bin','ty.bin','buoy.bin'].map(get))}else binary[k]=await get('replay.bin');if(S.page==='replay')render()}catch{notice('回放数据读取失败，请重新打开网页。')}finally{binary[k+'Loading']=false}
}
function stop(){clearInterval(timer);S.playing=false}
function page(k){stop();S.page=k;if(location.hash!=='#'+k)history.replaceState(null,'','#'+k);render();window.scrollTo(0,0)}
function touchTime(v,fromDrag=false){
 S.hr=v
 const track=$('#time')
 if(fromDrag&&track){
   let copy=document.createElement('div');copy.innerHTML=sea()
   for(let s of ['.map','.timeText','.hero','.strip','.sectionHead']){let a=root.querySelector(s),b=copy.querySelector(s);if(a&&b)a.replaceWith(b)}
 }else render()
}

function validateLive(d){
 const series=a=>Array.isArray(a)&&a.length===24&&a.every(Number.isFinite)
 if(!d||!Number.isSafeInteger(d.issued)||!Number.isSafeInteger(d.fetched)||
    !Array.isArray(d.sites)||d.sites.length!==10||!Array.isArray(d.buoys)||
    !d.sites.every(q=>['h','gfs','wind','period','direction'].every(k=>series(q[k])))||
    !d.buoys.every(b=>Array.isArray(b.rows)&&Number.isInteger(b.site)&&!!d.sites[b.site]&&
       ['joint','storm','ty','v4'].every(k=>b[k]==null||series(b[k]))&&
       (!b.v4||(series(b.v4pi)&&series(b.ty)))))throw Error('预报数据不完整')
 return d
}
async function readPublished(manual=false){
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),20000)
 try{
  // A short, shared cache key avoids serving an old Pages response across updates.
  const key=manual?Date.now():Math.floor(Date.now()/cloudMinute)
  const res=await fetch('live.json?issue='+key,{cache:'no-store',signal:abort.signal})
  if(!res.ok)throw Error('读取预报失败')
  return validateLive(await res.json())
 }finally{clearTimeout(timeout)}
}
function useForecast(d){
 // Match by stable station identifier when a buoy enters or leaves service.
 const before=sites(),selected=before[S.id]?.id,chosen=S.chosen.map(i=>before[i]?.id)
 L=d
 if(S.kind!=='buoy')return
 const now=sites()
 S.id=Math.max(0,now.findIndex(s=>s.id===selected))
 S.chosen=chosen.map(id=>now.findIndex(s=>s.id===id)).filter(i=>i>=0)
 if(!now.length){S.id=0;S.chosen=[]}
}
function repaintCloud(){
 // Keep focus on range controls and file fields while checking an unchanged issue.
 const details=root.querySelector('.cloudLine')
 if(details){
  // Do not displace keyboard focus on the workflow link during a background check.
  const next=cloudDetails()
  if(details.outerHTML!==next){
   const focused=details.contains(document.activeElement)
   details.outerHTML=next
   if(focused)root.querySelector('.cloudLine a')?.focus({preventScroll:true})
  }
 }
 const status=root.querySelector('.intro .status')
 if(status)status.outerHTML=cloudStatus()
 const button=root.querySelector('[data-do="refresh"]')
 if(button){button.disabled=S.refreshing;button.innerHTML=ic('refresh-cw',15)+(S.refreshing?'检查中…':'检查更新')}
}
async function refresh(manual=true){
 if(!L||S.refreshing)return
 S.refreshing=true;lastRead=Date.now()
 if(manual)repaintCloud()
 let applied=false
 try{
  const d=await readPublished(manual)
  if(d.issued<L.issued||(d.issued===L.issued&&cloudComplete(d)<cloudComplete(L)))throw Error('旧报次')
  cloudReadFailed=false
  if(d.issued>L.issued||cloudComplete(d)>cloudComplete(L)||d.fetched>L.fetched){
   useForecast(d);applied=true
   if(manual||S.page==='sea'||S.page==='window')notice('已载入北京时间 '+bj(L.issued)+' 的预报')
  }else if(manual)notice('暂无新报次，当前起报时间为 '+bj(L.issued))
 }catch{
  cloudReadFailed=true
  if(manual)notice('云端预报读取失败，已保留当前数据。')
 }finally{
  S.refreshing=false
  if(applied&&(S.page==='sea'||S.page==='window'||(S.page==='metrics'&&S.eval==='follow')))render()
  else repaintCloud()
 }
}
function checkPublished(focus=false){
 if(!L||document.hidden||S.refreshing)return
 repaintCloud()
 const now=Date.now(),elapsed=now-lastRead
 // Compare minute buckets so a timer firing a few milliseconds early never skips a minute.
 const minutes=Math.floor(now/cloudMinute)-Math.floor(lastRead/cloudMinute)
 const due=minutes>=cloudInterval(now)/cloudMinute
 if(elapsed<0||due||(focus&&elapsed>=cloudMinute))return refresh(false)
}
function schedulePublished(){
 // Align ticks with the issue clock even after browser sleep and delayed callbacks.
 setTimeout(()=>{
  schedulePublished()
  checkPublished()
 },cloudMinute-Date.now()%cloudMinute+50)
}
function download(){
 const rows=[['地点','纬度','经度','起报 北京时间','有效 北京时间','时效 h','预报有效波高 m','区间下界 m','区间上界 m','GFS有效波高 m','GFS平均周期 s','GFS波向 °','GFS风速 m/s','波高模型','原联合 m','V2 m','V3 m','波浪场起报 北京时间','V3 联合判别触发（试验）']]
 for(let a of sites())a.h.forEach((h,i)=>rows.push([a.name,a.lat,a.lon,bj(L.issued),bj(stamp(i)),i+1,h,fmt(Math.max(0,h-a.pi[i]),4),fmt(h+a.pi[i],4),a.gfs[i],a.period[i],a.direction[i],a.wind[i],a.v4?'V4 试验版':a.ty?tyName+' V3':a.storm?newName:a.joint?'原联合':'卫星订正',a.joint?.[i],a.storm?.[i],a.ty?.[i],a.ty?bj(a.tyCycle):'',a.ty?(tyFlag(a,i)?'是':'否'):'']))
 csv(S.kind==='grid'?'卫星订正十点预报':'浮标联合预报',rows)
}
function saveWindows(){
 const d=windowsData()
 csv('窗口初筛',[['时间 北京','波高阈值 m','筛选依据','连续整点','风速上限 m/s',...d.pick.flatMap(i=>[d.places[i].name+' m',d.places[i].name+' m/s']),'共同通过','满足连续时长'],...range(24).map(j=>[bj(stamp(j)),S.win,S.strict?'上界':'预报',S.duration,S.windOn?S.wind:'未启用',...d.pick.flatMap(i=>[d.rows[i][j],d.places[i].wind[j]]),+d.together[j],+d.qualified(j)])])
}
function passCSV(){csv('留验卫星过境',[['卫星','过境段','北京时刻','纬度','经度','配对点','中位距离 km','实测 m',...range(24).flatMap(i=>['原 +'+(i+1)+'h','订正 +'+(i+1)+'h'])],...P.map(f=>[f.sat,f.pass_id,bj(f.stamp),f.lat,f.lon,G.sites[f.site][0],f.km,f.swh,...range(24).flatMap(i=>[f.multi[i],f.adjust[i]])])])}
function replayCSV(){const a=records()[S.ri];if(!a)return;csv('历史回放',[['地点','起报 北京时间','时刻 北京时间',S.rkind==='buoy'?'实测':'格点参考',S.rkind==='buoy'?'V4 试验版':'联合','岭回归',S.rkind==='buoy'?'风浪融合 V3':'单点','持续性'],...range(24).map(i=>[S.rkind==='buoy'?B.name[S.rsite]:G.sites[S.rsite][0],bj(a.t),bj(a.t+(i+1)*H),a.obs[i],a.ml[i],a.ridge[i],(a.old||a.single)[i],a.persist[i]])])}
document.addEventListener('click',e=>{
 let t=e.target.closest('button,[data-pass],[data-chart]');if(!t||!L)return
 let d=t.dataset,act=d.do
 if(d.page)return page(d.page)
 if(d.panel)return jumpPanel(d.panel)
 if(d.visible)return dialog('Sentinel-2 局地样本','<img class="bigopt" src="'+img(d.visible)+'" alt="局地可见光图像">')
 if(act==='ptTemplate')return csv('平潭测点空白模板',[ptCols])
 if(act==='ptChoose')return $('#ptFile').click()
 if(act==='ptExport')return ptExport()
 if(act==='ptClear'){ptCheck=null;render();return}
 if(act==='tyCSV')return tyCSV()
 if(act==='farmCSV')return farmCSV()
 if(act==='screenCSV')return screenCSV()
 if(act==='changesCSV')return changesCSV()
 if(act==='stormCSV')return stormCSV()
 if(act==='trackCSV')return trackCSV()
 if(act==='caseCSV')return caseCSV()
 if(act==='visibleCSV')return visibleCSV()
 if(act==='showBuoy'){S.id=0;S.chosen=[0];S.kind='buoy';return page('sea')}
 if(act==='close')return $('#dialog').close()
 if(act==='help'){stop();if(S.page==='sea')render();return help()}
 if(act==='fs'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>notice('当前窗口不支持全屏'));return}
 if(d.zoom)return dialog('Sentinel-2　·　历史样本','<img src="'+img('optical/'+d.zoom)+'" alt="遥感图像放大">')
 if(act==='play'){if(S.playing){stop();render()}else{S.playing=true;render();timer=setInterval(()=>touchTime((S.hr+1)%24),1150)}return}
 stop()
 if(d.chart){
  let box=t.getBoundingClientRect(),pos=((e.clientX-box.left)/box.width-Number(d.left))/(Number(d.right)-Number(d.left))
  const j=Math.round(Math.min(1,Math.max(0,pos))*23)
  if(d.chart==='farmHour')S.farmHour=Math.round(Math.min(1,Math.max(0,pos))*(FARM.n-1))
  if(d.chart==='tyLead')S.tyLead=String(j+1)
  if(d.chart==='time')S.hr=j
  if(d.chart==='pt')S.pt=j
  if(d.chart==='highLead')S.risk=String(j+1)
  if(d.chart==='fix')S.fixed=records()[S.ri].t+(j+1)*H
 }else if(d.site!=null){S.id=+d.site;S.chosen=[S.id]}
 else if(d.pass!=null)S.pass=+d.pass
 else if(d.point){[S.id,S.hr]=d.point.split(',').map(Number);return page('sea')}
 else if(d.roll){S.ri=+d.roll;S.fixed=+d.at}
 else if(d.set){
  S[d.set]=d.set==='tile'?+d.v:d.set==='strict'?d.v==='yes':d.v
  if(d.set==='kind'){S.id=0;S.chosen=[0]}
  if(d.set==='rkind'){S.rsite=0;S.ri=null;S.fixed=null}
  if(d.set==='eval')S.band='all'
 }else if(act==='refresh')return refresh()
 else if(act==='download')return download()
 else if(act==='windowCSV')return saveWindows()
 else if(act==='followCSV')return followCSV()
 else if(act==='passCSV')return passCSV()
 else if(act==='replayCSV')return replayCSV()
 else if(act==='toWindow'){S.chosen=[S.id];return page('window')}
 else if(act==='selectAll')S.chosen=range(sites().length)
 else if(act==='selectOne')S.chosen=[S.id]
 else if(['peak','jump','worst'].includes(act))seek(act)
 else if(act==='prevPass'||act==='nextPass')S.pass=(S.pass+P.length+(act==='prevPass'?-1:1))%P.length
 else if(act==='prev'||act==='next'){S.ri=Math.max(0,Math.min(records().length-1,S.ri+(act==='prev'?-1:1)));S.fixed=null}
 else return
 render()
})
root.addEventListener('input',e=>{if(e.target.id==='time'){stop();touchTime(+e.target.value,true)}})
root.addEventListener('change',e=>{
 const t=e.target,d=t.dataset,k=d.change
 if(t.id==='ptFile')return ptLoad(t.files[0])
 if(k){S[k]=['band','risk'].includes(k)?t.value:+t.value;if(k==='rsite')S.ri=null;if(['rsite','ri'].includes(k))S.fixed=null}
 else if(d.check!=null){S.chosen=t.checked?[...new Set([...S.chosen,+d.check])]:S.chosen.filter(i=>i!=d.check)}
 else if(t.id==='windOn')S.windOn=t.checked
 else if(t.id==='height'||t.id==='wind')S[t.id==='height'?'win':'wind']=Math.min(+t.max,Math.max(+t.min,+t.value))
 else if(t.id==='day'&&t.value){
  const all=records();let j=all.findIndex(r=>bj(r.t).slice(0,10)>=t.value)
  S.ri=j<0?all.length-1:j;S.fixed=null;if(bj(all[S.ri].t).slice(0,10)!==t.value)notice('当天缺少完整样本，已切至可用日期。')
 }else if(t.id==='time'){const play=$('.play');if(play){play.innerHTML=ic('play',17);play.setAttribute('aria-label','播放')}return}
 render()
})
$('#help').innerHTML=ic('book-open')+'<span>数据与方法</span>';$('#fs').innerHTML=ic('maximize',16)
document.addEventListener('fullscreenchange',()=>$('#fs').innerHTML=ic(document.fullscreenElement?'minimize':'maximize',16))
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.playing){stop();render()}})
;(async()=>{try{
 [V4,FIELD]=await Promise.all(['v4.json','field4.json'].map(get))
 ;[TY,TRACK,AUD,FARM]=await Promise.all(['ty_report.json','ty_tracks.json','ty_audit.json','farm_search.json'].map(get))
 ;[ST,VS,TK,PT]=await Promise.all(['storm.json','visible_hs.json','track.json','pingtan_obs.json'].map(get))
 ;[L,G,B,P,O,C,R]=await Promise.all([readPublished(),...['stats.json','buoy.json','passes.json','optical/index.json','optical/rejected.json','risk.json'].map(get)])
 lastRead=Date.now()
 schedulePublished()
 document.addEventListener('visibilitychange',()=>checkPublished(true))
 window.addEventListener('focus',()=>checkPublished(true))
 window.addEventListener('pageshow',()=>checkPublished(true))
 window.addEventListener('online',()=>{lastRead=0;checkPublished()})
 if(['#storm','#farm','#reading','#pingtan','#visible'].includes(location.hash)){const k=location.hash.slice(1);if(k==='visible'){S.page='remote';S.rs='hs'}else{S.page='metrics';S.eval=k}}
 S.pass=Math.max(0,P.findIndex(f=>f.site===0&&f.swh>2.3));render()
}catch(err){console.error(err);root.innerHTML='<div class="card load">未能加载已发布的海况数据，请检查网络后<a href="./">重新打开网页</a>。</div>'}})()

