const $=s=>document.querySelector(s),cloud=$('#cloud'),modal=$('dialog'),panel=$('section')
let active=0
let groups=datasets.tc
let simplified=false
const toggle=$('#script-toggle')
toggle.onclick=()=>{
 simplified=!simplified
 updateSearchLanguage()
 groups=simplified?datasets.sc:datasets.tc
 document.documentElement.lang=simplified?'zh-CN':'zh-HK'
 $('#work-title').textContent=simplified?'黄梁一梦':'黃梁一夢'
 document.title=simplified?'词港 · 香港流行歌词云':'詞港 · 香港流行歌詞雲'
 $('main').setAttribute('aria-label',simplified?'香港流行歌词云':'香港流行歌詞雲')
 $('nav').setAttribute('aria-label',simplified?'词云控制':'詞雲控制')
 $('dialog button').setAttribute('aria-label',simplified?'关闭':'關閉')
 toggle.textContent=simplified?'简繁':'簡繁'
 toggle.setAttribute('aria-label',simplified?'切换至繁体中文':'切換至簡體中文')
 tabs.forEach((button,i)=>button.textContent=groups[i].name)
 select(active)
}
function add(tag,value,parent=panel){
 const el=document.createElement(tag)
 el.textContent=value
 parent.append(el)
 return el
}
function show(item){
 panel.replaceChildren()
 add('h2',item.w)
 add('small',groups[active].name+' · '+(simplified?'词频 ':'詞頻 ')+item.n+' · 共 '+item.s+' 首 · '+(simplified?'显示':'顯示')+' '+item.examples.length+' 首')
 const list=add('div','')
 list.className='song-list'
 for(const [title,artist,lines,author] of item.examples){
  const row=add('article','',list)
  add('strong','《'+title+'》 '+artist,row)
  add('small',(simplified?'词／':'詞／')+author,row)
  for(const line of lines){
   const excerpt=add('p','',row)
   line.split(item.w).forEach((part,index)=>{
    if(index>0)add('mark',item.w,excerpt)
    excerpt.append(part)
   })
  }
 }
 modal.showModal()
}
modal.onclick=e=>{if(e.target===modal)modal.close()}
function draw(){
 const {words,total}=groups[active],W=cloud.clientWidth,H=cloud.clientHeight
 cloud.setAttribute('aria-label',groups[active].name+' · '+total+' 首歌')
 cloud.replaceChildren()
 const colors=['#183e40','#37706a','#976839','#204c51','#b6412b','#537872']
 const available=Math.max(1,W*H)
 const unit=Math.sqrt(available/words.length)
 const specs=words.map((item,i)=>({
  item,vertical:i>2&&Math.random()<.22&&item.w.length<4,
  weight:.14+1.35*Math.pow(item.n/words[0].n,1.7)
 }))
 // Keep all remaining empty rectangles, including overlapping alternatives.
 function pack(scale){
  let free=[{l:0,t:0,r:W,b:H}]
  const result=[]
  function reserve(x,y,right,bottom){
   const next=[]
   for(const box of free){
    const {l,t,r,b}=box
    if(right<=l||bottom<=t||x>=r||y>=b){next.push(box);continue}
    if(x>l)next.push({...box,r:x})
    if(right<r)next.push({...box,l:right})
    if(y>t)next.push({...box,b:y})
    if(bottom<b)next.push({...box,t:bottom})
   }
   free=next.filter((v,i)=>v.r-v.l>=10&&v.b-v.t>=10&&!next.some((u,j)=>
    i!==j&&u.l<=v.l&&u.t<=v.t&&u.r>=v.r&&u.b>=v.b&&
    (j<i||u.l<v.l||u.t<v.t||u.r>v.r||u.b>v.b)))
  }
  for(const {item,weight,vertical} of specs){
   const size=Math.max(11,Math.round(unit*scale*weight))
   const w=(vertical?1:item.w.length)*size+4,h=(vertical?item.w.length:1)*size+6
   const options=free.filter(v=>v.r-v.l>=w&&v.b-v.t>=h)
   if(!options.length)return null
   const box=options[Math.floor(Math.random()*options.length)]
   const x=box.l+Math.floor((box.r-box.l-w)*(result.length?Math.random():.5))
   const y=box.t+Math.floor((box.b-box.t-h)*(result.length?Math.random():.5))
   reserve(x,y,x+w,y+h)
   result.push({item,size,vertical,x:x+2,y:y+3})
  }
  return result
 }
 let layout
 for(let scale=1.55;!layout&&scale>.5;scale-=.12)layout=pack(scale)
 // Very short screens keep a readable minimum size and scroll above the harbour.
 cloud.style.overflowY=layout?'hidden':'auto'
 cloud.scrollTop=0
 ;(layout||specs.map(v=>({...v,size:11+Math.round(24*v.weight),vertical:false}))).forEach(({item,size,vertical,x,y},i)=>{
 const el=add('button',item.w,cloud)
 Object.assign(el.style,{...(layout?{left:x+'px',top:y+'px'}:{position:'relative',margin:'5px'}),fontSize:size+'px',writingMode:vertical?'vertical-rl':'horizontal-tb',color:i===0?'#b73521':i<3?colors[0]:colors[Math.floor(Math.random()*colors.length)],animationDelay:Math.random()*.35+'s, -'+Math.random()*6+'s'})
 el.onclick=()=>show(item)
 el.title='第 '+(i+1)+' 名 · '+item.n+' 次'
 })
}
const tabs=[...document.querySelectorAll('.cloud-controls button:not(#shuffle):not(#script-toggle)')]
function select(i){
 active=i
 tabs.forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
 draw()
}
tabs.forEach((el,i)=>el.onclick=()=>select(i))
$('#shuffle').onclick=draw
let timer
const layoutObserver=new ResizeObserver(()=>{
 clearTimeout(timer)
 timer=setTimeout(draw,100)
})
layoutObserver.observe(cloud)
document.fonts.ready.then(()=>select(active))
