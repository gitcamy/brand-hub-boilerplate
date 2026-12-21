// The same artwork is used on the cover, chapter openings and navigation.
function artwork(colors, index) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d')
  const w = c.width = index ? 1000 : 1800, h = c.height = index ? 540 : 1400
  const [a,b] = colors
  ctx.fillStyle = '#091221'
  ctx.fillRect(0,0,w,h)
  const glow = ctx.createRadialGradient(w*.63,h*.38,0,w*.63,h*.38,w*.7)
  glow.addColorStop(0,b+'aa'); glow.addColorStop(1,b+'00')
  ctx.fillStyle=glow; ctx.fillRect(0,0,w,h)
  ctx.save()
  ctx.translate(.56*w,.48*h)
  ctx.rotate(-.53+index*1.17)
  ctx.scale(w/1500,w/1500)
  // Layered translucent contours with a halftone edge.
  const grad=ctx.createLinearGradient(-480,-160,410,230)
  grad.addColorStop(0,b); grad.addColorStop(.52,a); grad.addColorStop(1,b)
  ctx.strokeStyle=grad
  for(let i=0;i<420;i++){
    const u=i/420, t=u*4.6+index
    ctx.save()
    ctx.translate(680*(u-.5),170*Math.sin(t*1.55))
    ctx.rotate(t*.83)
    ctx.beginPath()
    ctx.ellipse(0,0,410,145+85*Math.cos(t*2),0,0,Math.PI*2)
    ctx.globalAlpha=.13;ctx.lineWidth=6;ctx.stroke()
    ctx.globalAlpha=.65;ctx.lineWidth=1.5;ctx.setLineDash([1.5,9]);ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
  const pixels=ctx.getImageData(0,0,w,h), data=pixels.data
  for(let i=0;i<data.length;i+=4){
    const n=(Math.random()-.5)*23
    data[i]+=n;data[i+1]+=n;data[i+2]+=n
  }
  ctx.putImageData(pixels,0,0)
  return c.toDataURL('image/jpeg',.91)
}

// Builds the cover, the chapter openings, the side navigation, search and the Quick downloads dialog.
// pages: the section ids app.js kept, in order. extra: generated downloads by group, each { name, file, download() }.
window.mountGuide = function({pages,copy,fit,ready,extra={}}){
  const B=window.BRAND, g=B.guide||{}, by=id=>document.getElementById(id)
  const make=(tag,cls,label)=>{
    const node=document.createElement(tag)
    node.className=cls||''
    if(label) node.textContent=label
    return node
  }
  const link=(target,label,cls)=>{
    const a=make('a',cls,label); a.href='#'+target; return a
  }
  const names={home:'Introduction',messaging:B.messaging?.title||'Messaging',logos:'Logo',colors:'Color',type:'Typography',icons:B.iconSet?.title||'Icons',avatars:'Avatars',assets:B.assets?.title||'Imagery','ai-kit':'Brand kit'}
  const headings={'ai-kit':'Brand for AI tools',logos:'Logo files',colors:'Palette',type:'Typeface',icons:B.iconSet?.heading||(B.iconSet?.title?B.iconSet.title:'Icon library'),avatars:'Profile pictures',assets:'Gallery'}
  const ids=['home',...pages]
  for(const item of g.chapters||[]){
    if(!/^[a-z][a-z0-9-]*$/.test(item.id)||Object.hasOwn(names,item.id)) continue
    // Voice opens the guide; other chapters sit before the brand kit, which stays last.
    const last=ids.indexOf('ai-kit')
    if(item.id==='voice')ids.splice(1,0,item.id);else if(last<0)ids.push(item.id);else ids.splice(last,0,item.id)
    names[item.id]=item.title||item.id
    const panel=make('section','panel');panel.id='p-'+item.id
    panel.append(make('h2','',item.heading||item.title))
    for(const [label,line] of item.rows||[]){
      const row=make('div','line')
      const btn=make('button','act','Copy')
      btn.onclick=()=>copy(line,label)
      row.append(make('small','',label),make('span','',line),btn);panel.append(row)
    }
    if(item.principles?.length){
      const heading=make('h3','','How we sound')
      if(item.draft) heading.append(make('small','draft','Draft guidance'))
      const grid=make('div','principles')
      for(const [name,detail] of item.principles){
        const card=make('article')
        card.append(make('b','',name),make('p','',detail));grid.append(card)
      }
      panel.append(heading,grid)
    }
    if(item.examples?.length){
      panel.append(make('h3','','Writing examples'))
      for(const [name,before,after] of item.examples){
        const example=make('div','example')
        for(const [label,text] of [['Before',before],['After',after]]){
          const box=make('div');box.append(make('small','',name+' · '+label),make('p','',text));example.append(box)
        }
        panel.append(example)
      }
    }
    if(item.id==='voice')by('p-home').after(panel)
    else by('p-ai-kit').before(panel)
  }

  const nav=by('main'), entries=[], sections=[], art=[]
  const palette=B.palette.map(p=>p.hex)
  const groups=Object.entries({Logos:[...(B.logos||[]),...(B.lockups||[])],[B.iconSet?.title||'Icons']:B.iconSet?.items,Avatars:[...(B.avatars||[]),...(extra.Avatars||[])],Backgrounds:B.backgrounds,Imagery:B.assets?.items,Files:[...(B.files||[]),...(extra.Files||[])]}).filter(([,items])=>items?.length)
  function showFiles(name,items){
    const target=by('downloads')
    target.replaceChildren()
    for(const tab of by('fileTabs').children)tab.setAttribute('aria-pressed',String(tab.dataset.group===name))
    for(const item of items){
      const path=item.file, href=window.hubFiles?.[path]||path
      const a=make('a','file',item.name||path.split('/').pop());a.href=href;a.download=path.split('/').pop()
      if(item.download){
        a.href=location.href.split('#')[0];a.onclick=e=>{e.preventDefault();item.download()}
      }else if(/\.(jpe?g|png|svg|webp|gif|avif)$/i.test(path)){
        const photo=make('img');photo.src=href;photo.alt='';a.prepend(photo)
      }
      a.append(make('small','',path.split('.').pop().toUpperCase()+' ↓'));target.append(a)
    }
    target.scrollTop=0
  }
  for(const [name,items] of groups){
    const tab=make('button','act',name+' · '+items.length);tab.dataset.group=name
    tab.onclick=()=>showFiles(name,items);by('fileTabs').append(tab)
  }
  by('library').hidden=!groups.length
  by('library').onclick=()=>{
    toggle(false)
    const where={colors:'Backgrounds',assets:'Imagery',messaging:'Files','ai-kit':'Files'}[active?.id]||active?.id
    const group=groups.find(([name])=>name.toLowerCase()===String(where).toLowerCase())||groups[0]
    showFiles(...group);by('files').showModal()
  }
  document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',()=>{if(mobile()&&document.activeElement===document.body)by('menu').focus()}))
  document.querySelectorAll('.dismiss').forEach(button=>button.onclick=()=>button.closest('dialog').close())
  document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{
    if(e.target!==d)return
    const box=d.getBoundingClientRect()
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)d.close()
  }))
  if(palette.length===1)palette.push(B.ui.text);if(!palette.length)palette.push(B.ui.accent,B.ui.text)
  for(const [i,id] of ids.entries()){
    const section=by('p-'+id)
    section.hidden=false
    const title=names[id], home=id==='home'
    const banner=make('div','banner')
    // A section without its own photo uses the cover photo, unless coverOnly keeps the cover photo to the cover.
    const src=g.images?.[id]||(home||!g.coverOnly?g.images?.home:undefined)
    const variant=i%5
    const image=window.hubFiles?.[src] || src || (art[variant] ||= artwork([palette[(variant+2)%palette.length],palette[(variant+3)%palette.length]],variant))
    banner.style.backgroundImage='url('+JSON.stringify(image)+')'
    if(src){
      banner.classList.add('photograph')
      banner.style.backgroundPosition=g.positions?.[id]||'center'
    }
    if(home){
      const lockup=make('div','lockup',B.name)
      const mark=make('span');mark.id='coverMark';lockup.prepend(mark)
      banner.append(lockup,make('span','edition',g.edition),make('h1','','Brand\nguidelines'))
      const info=make('div','intro')
      info.append(make('p','',g.intro||B.name+' visual identity and assets.'),...(ids[1]?[link(ids[1],'Explore ↓')]:[]))
      banner.append(info)
    }else{
      const head=section.querySelector('h2')
      if(headings[id]) head.textContent=headings[id]
      banner.append(make('div','display',title))
    }
    section.prepend(banner)
    const group=make('div','group'), a=link(id,title,'entry'), tile=make('span','thumb')
    tile.style.backgroundImage=banner.style.backgroundImage
    a.prepend(tile);a.append(make('span','arrow','›'))
    group.append(a);nav.append(group)
    const sub=make('div','sub');group.append(sub)
    entries.push([id,title]);sections.push({id,node:section,group,a,sub})
    if(home){
      a.querySelector('.arrow').remove()
    }
    let count=0
    for(const h of section.querySelectorAll('h2,h3')){
      if(h.closest('[hidden]')) continue
      const key=id+'-'+(++count)
      h.dataset.key=key
      const label=h.firstChild?.textContent||h.textContent;sub.append(link(key,label))
      entries.push([key,title+' / '+label])
    }
  }
  const mobile=()=>by('menu').offsetWidth>0
  function toggle(open){
    if(!open&&mobile()&&by('drawer').contains(document.activeElement))by('menu').focus()
    by('rail').classList.toggle('open',open)
    by('menu').setAttribute('aria-expanded',String(open))
  }
  by('menu').onclick=()=>toggle(!by('rail').classList.contains('open'))
  let active, current='home'
  function update(){
    const pos=innerHeight*.28
    let selected=sections[0]
    for(const item of sections) if(item.node.getBoundingClientRect().top<=pos) selected=item
    if(scrollY+innerHeight>=document.documentElement.scrollHeight-2) selected=sections.at(-1)
    if(selected!==active){
      active?.group.classList.remove('selected')
      active?.a.removeAttribute('aria-current')
      active=selected;active.group.classList.add('selected');active.a.setAttribute('aria-current','location')
      const r=active.a.getBoundingClientRect(), box=nav.getBoundingClientRect()
      if(!mobile()&&(r.top<box.top||r.bottom+80>box.bottom)) nav.scrollTop+=r.top-box.top-50
    }
    current=selected.id
    for(const h of selected.node.querySelectorAll('[data-key]')) if(h.getBoundingClientRect().top<=pos) current=h.dataset.key
    for(const a of selected.sub.children) a.classList.toggle('here',a.hash==='#'+current)
  }
  function visit(key,smooth){
    const target=sections.find(s=>s.id===key)?.node||Array.from(document.querySelectorAll('[data-key]')).find(el=>el.dataset.key===key)
    if(!target) return
    toggle(false)
    target.scrollIntoView({behavior:smooth&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'instant'})
  }
  addEventListener('scroll',update,{passive:true})
  addEventListener('resize',update)
  addEventListener('popstate',()=>visit(location.hash.slice(1)||'home',false))
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]')
    if(!a||e.ctrlKey||e.metaKey||e.shiftKey) return
    e.preventDefault();by('finder').close()
    if(location.hash!==a.hash) history.pushState(null,'',a.hash)
    const key=a.hash.slice(1)
    visit(key,true)
    // Move keyboard focus and the reading position to the place the link went to.
    const target=sections.find(s=>s.id===key)?.node||document.querySelector('[data-key="'+key+'"]')
    if(target){target.tabIndex=-1;target.focus({preventScroll:true})}
  })
  const modal=by('finder'), query=modal.querySelector('input')
  function search(){
    by('results').replaceChildren()
    for(const [key,title] of entries) if(title.toLowerCase().includes(query.value.toLowerCase().trim())) by('results').append(link(key,title))
    if(!by('results').children.length) by('results').textContent='No matching sections'
  }
  by('search').onclick=()=>{query.value='';search();modal.showModal();query.focus()}
  by('close').onclick=()=>modal.close()
  query.oninput=search
  query.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();by('results').querySelector('a')?.click()}}
  addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]:not(#finder)'))return
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();by('search').click()}
    if(e.key==='Escape') toggle(false)
  })
  fit();update()
  const initial=location.hash.slice(1)
  if(initial) addEventListener('load',()=>Promise.allSettled([document.fonts.ready,ready]).then(()=>{fit();visit(initial,false)}))
}
