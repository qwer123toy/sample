const $=s=>document.querySelector(s),original=JSON.parse($('#data').textContent),cats=['','주방·그릇','문구','소품'],chosen=new Set(),historyStack=[]
original.forEach((v,i)=>v.push(i,null))
let pendingImage,items=structuredClone(original),mode=0,current,visible,timer
const safe=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const money=p=>p.toLocaleString('ko-KR')+'원'
const sprite=i=>'<span class="photo" style="--pos:'+ [0.4,50,99.6][i%3]+'% '+(document.body.className==='pop'?[1,49.1,97]:[.4,50,99.6])[Math.floor(i/3)]+'%"></span>'
function picture(id,url){return url?'<img class="photo uploadPic" alt="" src="'+url+'">':id<0?'<span class="photo blank">＋</span>':sprite(id)}
const photo=i=>picture(items[i][5],items[i][6])
function note(s){clearTimeout(timer);$('#note').textContent=s;timer=setTimeout(()=>$('#note').textContent='',2100)}
function remember(){if(historyStack.length>=25)historyStack.shift();historyStack.push(structuredClone(items))}
const paths=['M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 5l9 5','M4 13l5 5L21 5','M4 12h16M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0']
function render(){
 const sold=items.filter(a=>a[4]).length
 $('.metrics').innerHTML=['전체 상품','판매 중','품절'].map((n,i)=>`<button aria-pressed="${mode===i}" onclick="filterBy(${i})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7"><path d="${paths[i]}"/></svg>${n}<b>${[items.length,items.length-sold,sold][i]}</b></button>`).join('')
 const q=$('#search').value.trim().toLowerCase(),k=+$('#category').value
 const changed=i=>Number(JSON.stringify(items[i])!==JSON.stringify(original[items[i][5]]))
 visible=items.map((a,i)=>i).filter(i=>{
 const [name,p,c,d,s]=items[i]
 return (!mode||s===mode-1)&&(!k||k===c)&&(name+d).toLowerCase().includes(q)
 })
 visible.sort((a,b)=>[a-b,items[a][1]-items[b][1],items[b][1]-items[a][1],items[a][0].localeCompare(items[b][0],'ko'),changed(b)-changed(a)][$('#order').selectedIndex])
 $('#count').textContent=visible.length
 $('#undo').disabled=!historyStack.length
 $('#list').innerHTML=visible.map(i=>{
 const [n,p,c,d,s]=items[i]
 return `<div class="row"><input type="checkbox" aria-label="${i+1}번 상품 선택" data-i="${i}" onchange="selectItem(${i},this.checked)"><button class="name" onclick="editItem(${i})">${photo(i)}<span>${safe(n)}${changed(i)?' · 수정됨':''}</span></button><span class="cat">${cats[c]}</span><span class="price">${money(p)}</span><button class="status ${s?'sold':''}" title="판매 상태 전환" onclick="toggleItem(${i})">${s?'품절':'판매 중'} ⇄</button><button class="edit" onclick="editItem(${i})">편집</button></div>`
 }).join('')||'<div class="empty">조건에 맞는 상품이 없습니다.<button onclick="clearFilters()">검색 조건 초기화</button></div>'
 chosen.clear();sync()
}
function sync(){
 $('#all').checked=chosen.size>0&&chosen.size===visible.length
 $('#all').disabled=!visible.length
 $('#all').indeterminate=chosen.size>0&&chosen.size<visible.length
 $('#bulk').hidden=!chosen.size
 $('#bulk b').textContent=chosen.size+'개 선택'
 document.querySelectorAll('[data-i]').forEach(el=>el.checked=chosen.has(+el.dataset.i))
}
function selectItem(i,on){if(on)chosen.add(i);else chosen.delete(i);sync()}
function clearSelection(){chosen.clear();sync()}
$('#all').onchange=e=>{chosen.clear();if(e.target.checked)visible.forEach(i=>chosen.add(i));sync()}
function batch(s){remember();chosen.forEach(i=>items[i][4]=s);note(chosen.size+'개 상품 상태 변경');render()}
function toggleItem(i){remember();items[i][4]=1-items[i][4];render();note('판매 상태를 변경했습니다.')}
function filterBy(i){mode=i;render()}
function clearFilters(){$('#search').value='';$('#category').value='0';$('#order').selectedIndex=0;filterBy(0)}
$('#search').oninput=render;$('#category').onchange=render;$('#order').onchange=render
$('#undo').onclick=()=>{items=historyStack.pop();render();note('최근 변경을 취소했습니다.')}
$('#reset').onclick=()=>$('#confirm').showModal()
$('#yes').onclick=()=>{historyStack.length=0;items=structuredClone(original);clearFilters();$('#confirm').close();note('처음 상태로 돌아왔습니다.')}
const form=$('form')
function editItem(i){
 current=i
 const adding=i===items.length
 const record=items[i]||['','',3,'',0,-1,null]
 pendingImage=record[6]
 $('#file').value=''
 $('#edit h2').textContent=adding?'상품 추가':'상품 편집'
 $('#delOne').hidden=adding
 $('#restore').textContent=adding?'이미지 제거':'원본 복원'
 showPhoto()

 
 ;['title','price','kind','desc','state'].forEach((key,j)=>form.elements[key].value=record[j])
 $('#edit').showModal()
}
form.onsubmit=e=>{
 e.preventDefault()
 const {title,price,kind,desc,state}=Object.fromEntries(new FormData(form))
 for(const key of ['title','desc'])if(!form.elements[key].value.trim()){form.elements[key].value='';form.reportValidity();return}
 remember();const adding=current===items.length;items[current]=[title.trim(),+price,+kind,desc.trim(),+state,items[current]?.[5]??-1,pendingImage];if(adding)clearFilters();else render();$('#edit').close();note('체험 화면에 적용했습니다.')
}
$('#preview').onclick=()=>{
 $('#cards').innerHTML=!items.length?'등록된 상품이 없습니다.':items.map(([n,p,k,d,s],i)=>`<div>${photo(i)}<b>${s?'[품절] ':''}${safe(n)}</b><br>${money(p)}<p>${safe(d)}</p></div>`).join('')
 $('#view').showModal();$('#view').scrollTop=0
}
render()
function showPhoto(){
 $('#photo').innerHTML=picture(items[current]?.[5]??-1,pendingImage)
 $('#hint').textContent='JPG · PNG · WebP / 최대 10MB'
}
$('#restore').onclick=()=>{pendingImage=null;showPhoto()}
$('#file').onchange=async e=>{
 const f=e.target.files[0]
 if(!f)return
 e.target.value=''
 if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>10485760){$('#hint').textContent='10MB 이하의 JPG, PNG, WebP 파일만 가능합니다.';return}
 const url=URL.createObjectURL(f),img=new Image()
 img.src=url
 try{await img.decode();if($('#edit').open){pendingImage=url;showPhoto()}}
 catch{URL.revokeObjectURL(url);$('#hint').textContent='이미지를 읽을 수 없습니다.'}
}
function askDelete(ids){
 $('#remove p').textContent=ids.length===1?items[ids[0]][0]+' 상품을 삭제할까요?':ids.length+'개 상품을 삭제할까요?'
 $('#delete').onclick=()=>{
 remember();items=items.filter((v,i)=>!ids.includes(i));$('#remove').close();$('#edit').close();clearFilters();note('삭제 완료 · 실행 취소로 복원 가능')
 }
 $('#remove').showModal()
}
const stages=['결제 완료','배송 준비','배송 중','배송 완료','주문 취소','환불 완료']
const fmt=day=>{const date=new Date();date.setDate(date.getDate()-day);return (date.getMonth()+1)+'/'+date.getDate()}
const seed=Array.from({length:60},(_,i)=>{
 const id=(i*7+Math.floor(i/7))%9,q=i%5===0?2:1
 return {code:'M'+(1060-i),day:Math.floor(i/2),buyer:['김*영','박*진','정*호','윤*서','최*민'][i%5],id,q,sum:original[id][1]*q,state:i<6?Math.floor(i/2):i%11===0?4:i%13===0?5:3}
})
let sales=structuredClone(seed)
const options=stages.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')
$('#stage').innerHTML='<option value="">전체 상태</option>'+options
function orders(){
 const q=$('#query').value.trim().toLowerCase(),filter=$('#stage').value
 const rows=sales.filter(o=>(filter===''||o.state===+filter)&&(o.code+o.buyer+original[o.id][0]).toLowerCase().includes(q))
 $('#total').textContent=rows.length+'건'
 $('#records').innerHTML=rows.map(o=>`<button class="record" onclick="ticket('${o.code}')"><span>${o.code} · ${fmt(o.day)}</span>${sprite(o.id)}<b>${original[o.id][0]} × ${o.q}</b><span>${o.buyer}</span><strong>${money(o.sum)}</strong><span class="status ${o.state>3?'sold':''}">${stages[o.state]}</span><span>상세 ›</span></button>`).join('')||'<div class="empty">일치하는 주문이 없습니다.</div>'
}
$('#query').oninput=orders;$('#stage').onchange=orders
function ticket(code){
 const o=sales.find(v=>v.code===code)
 $('#info').innerHTML=`<p>${code} · ${fmt(o.day)} · ${o.buyer}</p>${sprite(o.id)}<h3>${original[o.id][0]} × ${o.q}</h3><p>주문 금액　${money(o.sum)}</p><label>처리 상태 <select id="nextState">${options}</select></label><p>주문 취소와 환불 완료는 매출에서 제외됩니다.</p><button class="primary" id="apply">상태 적용</button>`
 $('#nextState').value=o.state
 $('#apply').onclick=()=>{o.state=+$('#nextState').value;$('#ticket').close();orders();stats();note(code+' · '+stages[o.state])}
 $('#ticket').showModal()
}
function resetOrders(){
 if(!confirm('모든 주문 상태와 매출 통계를 처음 상태로 되돌릴까요?'))return
 sales=structuredClone(seed);$('#query').value='';$('#stage').value='';orders();stats()
}
function stats(){
 const days=+$('#period').value,range=sales.filter(o=>o.day<days),paid=range.filter(o=>o.state<4)
 const sum=paid.reduce((a,o)=>a+o.sum,0),values=Array(days).fill(0),ranking=original.map(([name],id)=>({name,id,amount:0,count:0}))
 paid.forEach(o=>{values[days-1-o.day]+=o.sum;ranking[o.id].amount+=o.sum;ranking[o.id].count+=o.q})
 const max=Math.max(1,...values)
 $('#stats').innerHTML=`<div class="summary">${['매출액','유효 주문','평균 주문액','취소·환불'].map((s,i)=>'<div>'+s+'<strong>'+[money(sum),paid.length+'건',money(Math.round(sum/(paid.length||1))),range.length-paid.length+'건'][i]+'</strong></div>').join('')}</div>
 <div class="charts"><div class="panel"><h2>일별 매출</h2><p id="day"></p><div class="bars">${values.map((v,i)=>`<button aria-label="${fmt(days-i-1)} 매출 ${money(v)}" style="--height:${100*v/max}%" data-index="${i}"><i></i></button>`).join('')}</div><div class="dates"><span>${fmt(days-1)}</span><span>오늘</span></div><p>가상 주문 기준 · 취소 및 환불 제외</p></div>
 <div class="panel"><h2>상품별 매출 순위</h2>${ranking.sort((a,b)=>b.amount-a.amount).filter(v=>v.amount).slice(0,5).map((v,i)=>`<div class="rank">${i+1}${sprite(v.id)}<span>${v.name}<br>${v.count}개</span><b>${money(v.amount)}</b></div>`).join('')||'집계할 주문이 없습니다.'}</div></div>`
 const bars=document.querySelectorAll('.bars button')
 bars.forEach((b,i)=>b.onfocus=b.onmouseenter=b.onclick=()=>{bars.forEach(a=>a.classList.toggle('on',a===b));$('#day').textContent=b.getAttribute('aria-label')})
 bars[days-1].onclick()
}
$('#period').onchange=stats
const tabs=document.querySelectorAll('#tabs button')
tabs.forEach((b,i)=>b.onclick=()=>{
 tabs.forEach((a,j)=>{a.setAttribute('aria-pressed',i===j);$('#'+['products','orders','sales'][j]).hidden=i!==j})
 $('h1').textContent=b.textContent;document.title=b.textContent+' · 마도잡화점'
 if(i===1)orders();if(i===2)stats()
})
