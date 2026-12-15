'use strict'
function exportSession(b){
  const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
  const title=offer(s,b.offer).title.replace(/[\\;,]/g,'\\$&').replace(/[\r\n]/g,' ')
  const file=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SkillSwap//Bookings//EN','BEGIN:VEVENT','UID:'+b.id+'-'+(s.generation||0)+'@skillswap.local','SEQUENCE:'+(s.revision||b.sequence||0),'DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(b.start),'DTEND:'+stamp(b.start+b.duration*60000),'SUMMARY:'+title+' with '+people[b.mentor===u?b.user:b.mentor],'BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:SkillSwap session in 15 minutes','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([file],{type:'text/calendar'}));a.download=b.id+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
