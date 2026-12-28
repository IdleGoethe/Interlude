// Only search terms are bundled. Every break asks MediaWiki for a fresh random
// sample, then joins each article to its own Commons lead photograph by filename.
const onlineScenery=(()=>{
  const topics=['湖','国家公园','瀑布','冰川','自然保护区','峡谷','海滩','岛','火山','海岸','森林公园']
  const terrain=/(国家公园|國家公園|国家森林公园|國家森林公園|自然保护区|自然保護區|風景區|风景区|瀑布群?|冰川|冰河|峡谷|峽谷|海滩|海灘|海岸|海灣|海湾|湖泊?|火山|雪山|山峰|岛|島|峰)$/
  const pick=list=>list.splice(Math.floor(Math.random()*list.length),1)[0]
  const clean=s=>typeof s==='string'?s.replace(/<[^>]*>|[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim():''
  const filename=name=>name.normalize('NFC').replaceAll(' ','_')
  const bundled=new Set(Object.values(globalThis.SCENERY_META || {}).map(m=>filename(decodeURIComponent(m.sourceUrl.split('/').at(-1).replace(/^File:/,'')))))

  async function read(url,type,limit,signal) {
    const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error'})
    if (response.status!==200 || response.headers.get('Content-Type')?.split(';')[0]!==type || Number(response.headers.get('Content-Length'))>limit) {
      await response.body?.cancel()
      throw Error('Unexpected wallpaper response')
    }
    const reader=response.body.getReader(),parts=[]
    let size=0
    while (true) {
      const {value,done}=await reader.read()
      if (done) break
      size+=value.length
      if (size>limit) {await reader.cancel();throw Error('Wallpaper response too large')}
      parts.push(value)
    }
    return new Blob(parts,{type})
  }
  async function query(params,signal) {
    const args=new URLSearchParams({action:'query',format:'json',formatversion:2,origin:'*',variant:'zh-cn',...params})
    const json=await read('https://zh.wikipedia.org/w/api.php?'+args,'application/json',512*1024,signal)
    const data=JSON.parse(await json.text())
    if (data.error?.code==='cirrussearch-too-busy-error') return []
    if (!Array.isArray(data.query?.pages)) throw Error('No scenery results')
    return data.query.pages
  }
  function candidate(page,recent) {
    const {pageid,title,pageimage,original}=page
    const place=clean(title).replace(/\s*[(（].*$/,'')
    if (!Number.isSafeInteger(pageid) || pageid<=0 || recent.includes(`online/${pageid}.jpg`) ||
        !terrain.test(place) || place.length>18 || /列表|消歧義|消歧义|鐵路|铁路|[<>|]/.test(title) ||
        typeof pageimage!=='string' || !/\.jpe?g$/i.test(pageimage) || /[<>|/]|\b(map|locator|logo|flag|portrait|nude)\b|地图|地圖|肖像/i.test(pageimage) || bundled.has(filename(pageimage))) return false
    const loc=page.coordinates?.[0]
    return loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lon) && Math.abs(loc.lat)<=90 && Math.abs(loc.lon)<=180 &&
      original?.width>=3840 && original.height>=2160 && original.width/original.height>=1.15 && original.width/original.height<=16/9
  }
  function describe(page,article,info,period) {
    const ext=info?.extmetadata
    if (info?.mime!=='image/jpeg' || !ext || ext.Restrictions?.value) return
    const license=clean(ext.LicenseShortName?.value)
    const photographer=clean(ext.Attribution?.value || ext.Artist?.value)
    if (!/^(?:CC0|Public domain|CC BY(?:-SA)? [1-4]\.[05])$/.test(license) || !photographer || photographer.length>64 || /[<>]/.test(photographer)) return
    const imageUrl=(info.thumburl || info.url || '').split('?')[0].replace('https://thumb.wikimedia.org/','https://upload.wikimedia.org/')
    if (!/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/[^?#\\]+\.jpe?g$/i.test(imageUrl)) return
    try {
      if (filename(decodeURIComponent(imageUrl.split('/').at(-1).replace(/^3840px-/,'')))!==filename(page.pageimage)) return
    } catch {return}
    const width=info.thumburl?info.thumbwidth:info.width,height=info.thumburl?info.thumbheight:info.height
    if (width!==3840 || !(height>=2160 && height<=3360)) return
    const extract=clean(article?.extract).replace(/（[^（）]{0,120}）/g,'').replace(/\[\d+\]/g,'').replace(/\s+/g,' ')
    if (extract.length<48 || /[<>]|可能指|可以指/.test(extract)) return
    const title=clean(page.title).replace(/\s*[(（].*$/,'')
    const {lat,lon}=page.coordinates[0]
    const coords=[lat,lon].map(n=>Number(n.toFixed(5)))
    const type=title.match(terrain)[0]
    const categories=(article.categories || []).map(c=>clean(c.title).split(':').at(-1)).filter(c=>c && c.length<=16 && /[一-龥]/.test(c) && !/[<>]|IUCN|分類|分类|建立|條目|条目|维基|維基|创建|設立|缺少|坐标|年份/.test(c))
    const description=clean(page.description)
    const hemisphere=`${lat>=0?'北':'南'}半球 · ${lon>=0?'东':'西'}半球`
    const region=(description && description.length<=20 && !/[<>]|IUCN|分類|分类/.test(description)?description:categories.shift()) || hemisphere
    const measure=extract.match(/(?:海拔|高度|落差|面积|面積|长度|長度)(?:约为|约|为|達|达)?\s*[\d,.]+\s*(?:平方千米|平方公里|公顷|公里|千米|公尺|米)/)?.[0]
    const facts=[...new Set([type,measure,...categories,Math.abs(lat)<23.44?'低纬度':Math.abs(lat)<66.56?'中纬度':'高纬度',hemisphere,`${width} × ${height}`].filter(c=>c && c!==region && c.length<=16))].slice(0,3)
    const stop=extract.slice(0,45).lastIndexOf('。')
    const intro=stop>=12 && extract.length-stop>40?extract.slice(0,stop+1):''
    const body=extract.slice(intro.length)
    const last=body.slice(0,128).lastIndexOf('。')
    const detail=last>=40?body.slice(0,last+1):body.length>128?body.slice(0,124)+'…':body
    return {key:`online/${page.pageid}.jpg`,imageUrl,period,title,region,coords,facts,intro,detail,photographer,license,
      locationVerified:true,topTone:'dark',trScrim:.62,blScrim:.68,wikiLang:'zh',
      wikiUrl:'https://zh.wikipedia.org/wiki/'+encodeURIComponent(page.title),
      mapUrl:`https://maps.apple.com/?ll=${coords.join(',')}&q=${encodeURIComponent(title)}`,
      sourceUrl:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(filename(page.pageimage))}
  }
  async function discover(topic,period,recent,signal) {
    const pages=await query({generator:'search',gsrsearch:'intitle:'+topic,gsrsort:'random',gsrnamespace:0,gsrlimit:50,
      prop:'coordinates|pageimages|description',piprop:'name|original',pilimit:50,colimit:50},signal)
    const candidates=pages.filter(p=>candidate(p,recent)).slice(0,8)
    if (!candidates.length) return []
    const titles=candidates.flatMap(p=>[p.title,'File:'+p.pageimage]).join('|')
    const rows=await query({titles,prop:'imageinfo|extracts|categories',exintro:1,explaintext:1,exchars:240,exlimit:20,
      cllimit:100,clshow:'!hidden',iiprop:'url|size|mime|extmetadata',iiurlwidth:3840,
      iiextmetadatafilter:'Artist|Attribution|LicenseShortName|Restrictions'},signal)
    const files=new Map(rows.filter(r=>r.ns===6 && r.imagerepository==='shared').map(r=>[filename(r.title.slice(r.title.indexOf(':')+1)),r.imageinfo?.[0]]))
    return candidates.map(p=>describe(p,rows.find(r=>r.pageid===p.pageid),files.get(filename(p.pageimage)),period)).filter(Boolean)
  }
  // Check JPEG frame dimensions before asking a decoder to allocate pixels.
  function checkFrame(bytes) {
    const data=new DataView(bytes)
    if (data.getUint16(0)!==0xffd8) return false
    for (let i=2;i+9<data.byteLength;) {
      if (data.getUint8(i++)!==255) return false
      const marker=data.getUint8(i++),length=data.getUint16(i)
      if (length<2 || marker===0xda) return false
      if ([0xc0,0xc1,0xc2].includes(marker)) {
        const height=data.getUint16(i+3),width=data.getUint16(i+5)
        return width===3840 && height>=2160 && height<=3360
      }
      i+=length
    }
    return false
  }
  async function download(meta,signal,secondary) {
    const blob=await read(meta.imageUrl,'image/jpeg',4*1024*1024,signal)
    if (!checkFrame(await blob.slice(0,256*1024).arrayBuffer())) throw Error('Not a 4K photo')
    const url=URL.createObjectURL(blob),photo=new Image()
    let keep=false
    try {
      photo.src=url
      await photo.decode()
      if (photo.naturalWidth!==3840 || photo.naturalHeight<2160 || signal.aborted) throw Error('Unavailable photo')
      if (!secondary) {keep=true;return {key:meta.key,meta,url}}
      // A WebKit object URL is not usable by AppKit or another WebView.
      const jpeg=await new Promise((resolve,reject)=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result.split(',')[1])
        reader.onerror=reject
        reader.readAsDataURL(blob)
      })
      return {key:meta.key,meta,jpeg}
    } finally {if (!keep) URL.revokeObjectURL(url)}
  }
  async function prepare(batch,count,recent) {
    const {signal}=batch.controller
    const timeout=setTimeout(()=>batch.controller.abort(),15000)
    const terms=[pick([...topics])]
    const fallback=['国家公园','湖','自然保护区']
    while (fallback.length) terms.push(pick(fallback))
    const seen=new Set()
    let attempts=0
    try {
      for (const topic of [...new Set(terms)].slice(0,3)) {
        if (signal.aborted || attempts>=count+1 || batch.ready.filter(Boolean).length===count) break
        const choices=await discover(topic,batch.period,recent,signal)
        const pending=[]
        for (let i=0;i<count && choices.length && attempts<count+1;i++) {
          if (batch.ready[i]) continue
          const meta=pick(choices)
          if (seen.has(meta.sourceUrl)) {i--;continue}
          seen.add(meta.sourceUrl)
          attempts++
          pending.push(download(meta,signal,i>0).then(item=>{
            if (!signal.aborted) batch.ready[i]=item
            else if (item.url) URL.revokeObjectURL(item.url)
          }))
        }
        await Promise.allSettled(pending)
      }
    } catch { /* An unavailable catalogue must not delay or interrupt a break. */ }
    finally {clearTimeout(timeout)}
  }
  return {prepare}
})()
