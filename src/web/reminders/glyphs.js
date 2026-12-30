const REMINDER_DROP_PATH='M14 2.6 C14.6 4.2 21.8 11.6 21.8 17.0 A7.8 7.8 0 0 1 6.2 17.0 C6.2 11.6 13.4 4.2 14 2.6 Z'
const periodLabels={morning:'清晨风景',afternoon:'午后风景',evening:'傍晚风景',night:'夜间风景'}
function resolveReminderIcon(text,explicit) {
  if (['water','stand','eye','bell'].includes(explicit)) return explicit
  const s=String(text || '').toLowerCase()
  if (/水|饮|茶|咖啡|water|drink|cup/.test(s)) return 'water'
  if (/站|起|走|伸|腰|背|活动|stand|stretch|walk/.test(s)) return 'stand'
  if (/眼|眺|眨|目|视|eye|blink/.test(s)) return 'eye'
  return 'bell'
}
function reminderGlyphMarkup(id,kind,size=22) {
  if (kind==='water') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" data-gkind="water"><defs><clipPath id="${id}Clip"><path d="${REMINDER_DROP_PATH}"/></clipPath></defs><g clip-path="url(#${id}Clip)"><path class="g-back" d="M4 13 L24 13 V27.5 H4 Z" fill="currentColor" opacity=".14"/><path class="g-fill" d="M4 13 L24 13 V27.5 H4 Z" fill="currentColor" opacity=".90"/><path class="g-rim" d="M4 13 L24 13" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" opacity=".95"/></g><path d="${REMINDER_DROP_PATH}" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" opacity=".94"/></svg>`
  }
  if (kind==='stand') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" data-gkind="stand"><circle class="g-head" cx="14" cy="6.62" r="2.25" fill="currentColor" stroke="none"/><path class="g-torso" d="M11.35 10.30 L16.65 10.30 Q15.88 13.77 15.48 16.50 L12.52 16.50 Q12.12 13.77 11.35 10.30 Z" fill="currentColor" stroke="currentColor" stroke-width="1.25"/><path class="g-legL" d="M12.52 16.50 L11.98 20.65 L11.65 24.80" stroke-width="2.05"/><path class="g-legR" d="M15.48 16.50 L16.02 20.65 L16.35 24.80" stroke-width="2.05"/><path class="g-armL" d="M11.35 10.30 L10.16 13.96 L9.77 17.69" stroke-width="1.9"/><path class="g-armR" d="M16.65 10.30 L17.84 13.96 L18.23 17.69" stroke-width="1.9"/></svg>`
  }
  if (kind==='eye') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" data-gkind="eye"><path class="g-top" d="M2.6 12 Q12 5 21.4 12" stroke-width="1.65"/><path class="g-bot" d="M2.6 12 Q12 19 21.4 12" stroke-width="1.55" opacity=".82"/><circle class="g-pupil" cx="12" cy="12" r="2.7" fill="currentColor" stroke="none"/></svg>`
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" data-gkind="bell"><g class="g-bell"><path d="M6.2 19.6 H21.8 L19.8 15.6 V11.4 A5.8 5.8 0 0 0 8.2 11.4 V15.6 Z"/><path d="M11.7 22.3 Q14 24.4 16.3 22.3"/></g></svg>`
}
const clamp01=v=>Math.max(0,Math.min(1,v))
const lerpNum=(a,b,t)=>a+(b-a)*t
const smoothStep=(e0,e1,x)=>{const t=clamp01((x-e0)/(e1-e0));return t*t*(3-2*t)}
const easeInOut3=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2
function poseReminderGlyph(container,kind,elapsedMs,mode='toast') {
  const svg=container?.querySelector('svg')
  if (!svg) return
  const staticNow=reducedMotion.matches || mode==='rest'
  if (kind==='water') {
    const yEmpty=23.6,yCalm=13.0
    let y=yCalm,env=0,phase=0
    if (!staticNow) {
      if (mode==='hover' && elapsedMs<220) {
        const d=easeInOut3(clamp01(elapsedMs/220))
        y=lerpNum(yCalm,yEmpty,d);env=Math.sin(d*Math.PI)*.55;phase=(elapsedMs/1000)*Math.PI*3.8
      } else {
        const start=mode==='hover'?220:380
        const t=Math.max(0,elapsedMs-start)
        const dur=mode==='hover'?1180:1260
        const rise=1-Math.pow(1-clamp01(t/dur),2.35)
        y=lerpNum(yEmpty,yCalm,rise)
        const damp=t<=dur-80?1:Math.exp(-3.4*((t-(dur-80))/1000))
        env=smoothStep(0,190,t)*damp*(1-smoothStep(dur+800,dur+1060,t))
        phase=(t/1000)*Math.PI*3.85
      }
    }
    const tilt=Math.sin(phase)*2.65*env,crest=Math.cos(phase*1.32+.55)*1.65*env
    const yL=y+tilt,yM=y-crest*.48,yR=y-tilt
    const wave=`M4 ${yL.toFixed(2)} C8.4 ${(yL-crest*1.15).toFixed(2)} 11.2 ${(yM+crest*.65).toFixed(2)} 14 ${yM.toFixed(2)} C16.8 ${(yM-crest*.65).toFixed(2)} 19.6 ${(yR+crest*1.15).toFixed(2)} 24 ${yR.toFixed(2)}`
    svg.querySelector('.g-fill')?.setAttribute('d',`${wave} L24 27.5 L4 27.5 Z`)
    svg.querySelector('.g-rim')?.setAttribute('d',wave)
    const bTilt=-Math.sin(phase+.85)*2.15*env,bCrest=Math.sin(phase*1.25)*1.2*env,by=y-.75*env
    const byL=by+bTilt,byM=by+bCrest*.4,byR=by-bTilt
    const back=svg.querySelector('.g-back')
    back?.setAttribute('d',`M4 ${byL.toFixed(2)} C9 ${(byL+bCrest).toFixed(2)} 11.5 ${(byM-bCrest*.5).toFixed(2)} 14 ${byM.toFixed(2)} C16.5 ${(byM+bCrest*.5).toFixed(2)} 19 ${(byR-bCrest).toFixed(2)} 24 ${byR.toFixed(2)} L24 27.5 L4 27.5 Z`)
    back?.setAttribute('opacity',(.14+.24*env).toFixed(3))
    return
  }
  if (kind==='stand') {
    let standP=1,raiseP=1,raiseFore=1,lowerP=1,lowerFore=1,breath=0
    if (!staticNow) {
      if (mode==='hover' && elapsedMs<240) {
        standP=1-easeInOut3(clamp01(elapsedMs/240));raiseP=raiseFore=lowerP=lowerFore=0
      } else {
        const t=Math.max(0,elapsedMs-(mode==='hover'?240:380))
        standP=easeInOut3(clamp01(t/700))
        raiseP=easeInOut3(clamp01((t-520)/760))
        raiseFore=easeInOut3(clamp01((t-600)/780))
        lowerP=easeInOut3(clamp01((t-1460)/680))
        lowerFore=easeInOut3(clamp01((t-1530)/700))
        breath=Math.sin(clamp01((t-1200)/380)*Math.PI)
      }
    }
    const cx=14,footY=24.8,lift=raiseP*(1-lowerP)
    const footDx=lerpNum(2.85,2.35,standP),hipY=lerpNum(19.75,16.5,standP)-lift*.35-breath*.16
    const hipDx=lerpNum(1.58,1.48,standP),kneeDx=lerpNum(3.85,2.02,standP),kneeY=lerpNum(21.35,20.65,standP)
    const torsoH=lerpNum(5.15,6.2,standP)+lift*.48+breath*.18,shY=hipY-torsoH,shDx=lerpNum(2.55,2.65,standP)
    const waistDx=lerpNum(1.92,1.88,standP),midY=shY+torsoH*.56,headY=shY-lerpNum(3.4,3.68,standP)
    let t1=lerpNum(lerpNum(46,22,standP),145,raiseP),t2=lerpNum(lerpNum(24,8,standP),192,raiseFore)
    t1=lerpNum(t1,18,lowerP)*Math.PI/180;t2=lerpNum(t2,6,lowerFore)*Math.PI/180
    const rShX=cx+shDx,rElbX=rShX+3.85*Math.sin(t1),rElbY=shY+3.85*Math.cos(t1)
    const rWriX=rElbX+3.75*Math.sin(t2),rWriY=rElbY+3.75*Math.cos(t2)
    const mir=x=>2*cx-x
    svg.querySelector('.g-head')?.setAttribute('cy',headY.toFixed(2))
    svg.querySelector('.g-torso')?.setAttribute('d',`M${mir(rShX).toFixed(2)} ${shY.toFixed(2)} L${rShX.toFixed(2)} ${shY.toFixed(2)} Q${(cx+waistDx).toFixed(2)} ${midY.toFixed(2)} ${(cx+hipDx).toFixed(2)} ${hipY.toFixed(2)} L${(cx-hipDx).toFixed(2)} ${hipY.toFixed(2)} Q${(cx-waistDx).toFixed(2)} ${midY.toFixed(2)} ${mir(rShX).toFixed(2)} ${shY.toFixed(2)} Z`)
    svg.querySelector('.g-legL')?.setAttribute('d',`M${(cx-hipDx).toFixed(2)} ${hipY.toFixed(2)} L${(cx-kneeDx).toFixed(2)} ${kneeY.toFixed(2)} L${(cx-footDx).toFixed(2)} ${footY.toFixed(2)}`)
    svg.querySelector('.g-legR')?.setAttribute('d',`M${(cx+hipDx).toFixed(2)} ${hipY.toFixed(2)} L${(cx+kneeDx).toFixed(2)} ${kneeY.toFixed(2)} L${(cx+footDx).toFixed(2)} ${footY.toFixed(2)}`)
    svg.querySelector('.g-armL')?.setAttribute('d',`M${mir(rShX).toFixed(2)} ${shY.toFixed(2)} L${mir(rElbX).toFixed(2)} ${rElbY.toFixed(2)} L${mir(rWriX).toFixed(2)} ${rWriY.toFixed(2)}`)
    svg.querySelector('.g-armR')?.setAttribute('d',`M${rShX.toFixed(2)} ${shY.toFixed(2)} L${rElbX.toFixed(2)} ${rElbY.toFixed(2)} L${rWriX.toFixed(2)} ${rWriY.toFixed(2)}`)
    return
  }
  if (kind==='eye') {
    const t=elapsedMs-(mode==='hover'?-320:0)
    const b1=staticNow?0:Math.sin(clamp01((t-420)/560)*Math.PI)
    const b2=staticNow || mode==='hover'?0:Math.sin(clamp01((t-1650)/480)*Math.PI)*.85
    const blink=Math.max(b1,b2)
    svg.querySelector('.g-top')?.setAttribute('d',`M2.6 12 Q12 ${(5+8.6*blink).toFixed(2)} 21.4 12`)
    svg.querySelector('.g-bot')?.setAttribute('d',`M2.6 12 Q12 ${(19-5.4*blink).toFixed(2)} 21.4 12`)
    svg.querySelector('.g-pupil')?.setAttribute('r',(2.7*Math.max(0,1-blink*1.35)).toFixed(2))
    return
  }
  let deg=0
  if (!staticNow) {
    const t=Math.max(0,elapsedMs-(mode==='hover'?40:380))/1000
    deg=Math.sin(t*Math.PI*4.4)*14*smoothStep(0,.12,t)*Math.exp(-3*t)*(1-smoothStep(1.55,1.85,t))
  }
  svg.querySelector('.g-bell')?.setAttribute('transform',`rotate(${deg.toFixed(2)} 14 5.5)`)
}
function playGlyphContainer(container,kind,mode='toast') {
  if (!container) return
  if (container._raf) cancelAnimationFrame(container._raf)
  container._raf=0
  if (reducedMotion.matches) {poseReminderGlyph(container,kind,0,'rest');return}
  const dur=mode==='hover'?2450:2800
  const started=performance.now()
  const step=now=>{
    const dt=now-started
    poseReminderGlyph(container,kind,dt,mode)
    if (dt<dur && container.isConnected) container._raf=requestAnimationFrame(step)
    else {poseReminderGlyph(container,kind,0,'rest');container._raf=0}
  }
  poseReminderGlyph(container,kind,0,mode)
  container._raf=requestAnimationFrame(step)
}
