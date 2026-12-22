const $=s=>document.querySelector(s),original=JSON.parse($('#data').textContent),cats=['','주방·그릇','문구','소품'],chosen=new Set(),historyStack=[]
let items=structuredClone(original),mode=0,current,visible,timer
const safe=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const money=p=>p.toLocaleString('ko-KR')+'원'
const photo=i=>'<span class="photo" style="--pos:'+ [0.4,50,99.6][i%3]+'% '+(document.body.className==='pop'?[1,49.1,97]:[.4,50,99.6])[Math.floor(i/3)]+'%"></span>'
function note(s){clearTimeout(timer);$('#note').textContent=s;timer=setTimeout(()=>$('#note').textContent='',2100)}
function remember(){historyStack.push(structuredClone(items))}
const paths=['M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 5l9 5','M4 13l5 5L21 5','M4 12h16M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0']
function render(){
 const sold=items.filter(a=>a[4]).length
 $('.metrics').innerHTML=['전체 상품','판매 중','품절'].map((n,i)=>`<button aria-pressed="${mode===i}" onclick="filterBy(${i})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7"><path d="${paths[i]}"/></svg>${n}<b>${[9,9-sold,sold][i]}</b></button>`).join('')
 const q=$('#search').value.trim().toLowerCase(),k=+$('#category').value
 const changed=i=>Number(JSON.stringify(items[i])!==JSON.stringify(original[i]))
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
 $('#photo').innerHTML=photo(i)
 const [n,p,k,d,s]=items[i]
 ;['title','price','kind','desc','state'].forEach((key,j)=>form.elements[key].value=items[i][j])
 $('#edit').showModal()
}
form.onsubmit=e=>{
 e.preventDefault()
 const {title,price,kind,desc,state}=Object.fromEntries(new FormData(form))
 for(const key of ['title','desc'])if(!form.elements[key].value.trim()){form.elements[key].value='';form.reportValidity();return}
 remember();items[current]=[title.trim(),+price,+kind,desc.trim(),+state];render();$('#edit').close();note('체험 화면에 적용했습니다.')
}
$('#preview').onclick=()=>{
 $('#cards').innerHTML=items.map(([n,p,k,d,s],i)=>`<div>${photo(i)}<b>${s?'[품절] ':''}${safe(n)}</b><br>${money(p)}<p>${safe(d)}</p></div>`).join('')
 $('#view').showModal();$('#view').scrollTop=0
}
render()
