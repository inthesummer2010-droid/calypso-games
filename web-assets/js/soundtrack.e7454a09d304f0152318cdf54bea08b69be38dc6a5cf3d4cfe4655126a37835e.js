/* Original scores: sixteen-bar arrangements, distinct meters, grooves and voices. */
(function(root){
  'use strict';
  const N=null;
  const make=(title,bpm,key,scale,chords,lead,answer,instruments,groove,extra={})=>({title,bpm,key,scale,chords,lead,answer,instruments,groove,meter:8,swing:0,...extra});
  const major=[0,2,4,5,7,9,11],minor=[0,2,3,5,7,8,10],dorian=[0,2,3,5,7,9,10];
  // Melody numbers are scale degrees, not semitone offsets: harmony stays in key.
  const tracks={
    hub:[
      make('Afterglow Lobby',78,48,major,[0,5,1,4,3,0,1,4],[4,N,6,8,N,6,5,N,4,N,2,N,1,2,4,N],[9,N,8,6,5,N,4,N,6,8,N,9,8,N,5,N],['epiano','warm','round'],'lounge',{swing:.13}),
      make('Starlight Arcade',103,53,dorian,[0,3,6,4,0,5,3,4],[7,9,N,11,9,N,7,6,4,N,6,7,N,9,6,N],[11,N,9,7,6,7,9,N,7,N,6,4,3,N,4,N],['pluck','glass','finger'],'shuffle',{swing:.19})
    ],
    arena:[
      make('Chase Circuit',126,45,minor,[0,0,5,6,3,3,4,4],[0,N,7,5,N,4,2,N,0,0,N,2,4,N,5,7],[7,7,N,9,7,5,N,4,5,N,4,2,0,2,N,4],['reed','stab','rubber'],'breaks'),
      make('Tag Team',112,50,dorian,[0,3,0,6,3,5,6,4],[4,N,4,6,N,7,N,9,7,N,6,N,4,3,N,2],[7,N,9,11,N,9,7,N,6,4,N,6,7,N,4,N],['clav','organ','finger'],'funk',{swing:.08})
    ],
    snake:[
      make('Apple Garden',92,60,major,[0,3,0,4,5,3,1,4],[0,2,4,N,5,4,2,N,1,N,3,5,4,N,2,N],[7,6,5,N,4,2,N,1,0,N,2,4,3,1,0,N],['marimba','pluck','round'],'bossa'),
      make('Pixel Picnic',132,55,major,[0,5,3,4,0,2,3,4],[7,9,11,9,7,N,4,N,5,7,9,N,8,7,5,N],[11,12,11,N,9,7,9,N,7,5,4,2,3,N,0,N],['chip','organ','rubber'],'bounce')
    ],
    boss:[
      make('Midnight Pursuit',138,38,minor,[0,0,5,4,0,6,5,4],[7,N,7,8,7,N,4,N,0,N,2,4,5,4,N,2],[11,N,11,12,11,8,7,N,9,8,7,5,4,N,2,N],['brass','dark','sub'],'drive'),
      make('Final Orbit',118,43,minor,[0,5,3,6,0,4,5,4],[0,N,N,7,N,4,5,N,2,N,0,N,4,N,7,N],[11,N,9,N,7,8,N,7,5,N,4,2,N,0,N,N],['bell','dark','rubber'],'halftime')
    ],
    breaker:[
      make('Neon Skyline',116,50,minor,[0,5,2,6,3,0,5,4],[7,N,9,11,14,N,11,N,9,7,N,6,7,N,4,N],[11,14,N,16,14,11,9,N,12,N,11,9,7,N,6,N],['synth','warm','rubber'],'disco'),
      make('Prism Drive',142,48,dorian,[0,3,5,4,0,6,3,4],[7,11,9,7,6,N,4,6,7,N,9,11,12,11,9,N],[14,11,12,9,11,N,7,9,11,9,7,6,4,N,6,N],['chip','stab','sub'],'breaks')
    ],
    rally:[
      make('Court Lights',108,53,dorian,[0,3,6,4,0,5,3,4],[4,N,6,N,7,6,N,4,2,N,4,6,N,7,9,N],[9,N,7,6,N,4,6,7,6,N,4,N,2,4,0,N],['clav','epiano','finger'],'funk',{swing:.11}),
      make('Match Point',128,57,minor,[0,5,3,6,0,3,5,4],[7,N,4,7,N,9,11,N,9,7,N,6,4,N,2,4],[14,11,N,9,11,N,7,9,11,N,9,7,6,N,7,N],['reed','stab','rubber'],'house')
    ],
    orbit:[
      make('Comet Trail',74,45,minor,[0,5,2,6,3,0,5,4],[14,N,N,N,11,N,N,9,N,N,7,N,11,N,N,N],[16,N,N,14,N,N,11,N,12,N,N,N,9,N,7,N],['glass','air','sub'],'ambient'),
      make('Lunar Postcard',96,48,dorian,[0,3,5,6,0,2,3,4],[7,N,9,N,N,11,7,N,4,N,N,6,7,N,9,N],[11,N,14,N,12,N,N,11,9,N,7,N,6,N,4,N],['epiano','air','round'],'trip',{swing:.1})
    ],
    salvage:[
      make('Magnetic Wake',122,43,dorian,[0,3,5,4,0,6,3,4],[7,N,9,11,N,9,7,N,4,N,6,7,N,9,11,N],[14,N,12,11,N,9,7,N,11,N,9,7,6,N,4,N],['glass','stab','sub'],'breaks',{swing:.05}),
      make('Nebula Haul',98,46,minor,[0,5,2,6,3,0,5,4],[7,N,N,11,N,9,7,N,5,N,7,N,9,N,6,N],[14,N,12,N,11,9,N,7,9,N,7,5,4,N,2,N],['synth','air','rubber'],'trip',{swing:.11})
    ],
    prism:[
      make('Crystal Workshop',86,60,major,[0,5,3,4,2,5,1,4],[0,N,4,N,7,6,N,N,5,N,2,N,4,2,N,N],[9,N,7,N,6,N,4,N,5,7,N,9,7,N,4,N],['bell','glass','round'],'brush',{swing:.08}),
      make('Quiet Reflections',68,53,major,[0,2,5,3,1,4,0,4],[7,N,N,9,N,N,11,N,9,N,N,7,N,N,6,N],[11,N,N,12,N,11,N,N,9,N,N,7,6,N,4,N],['epiano','air','sub'],'ambient')
    ],
    cloud:[
      make('Pocket Sky',118,60,major,[0,3,4,0,5,2,3,4],[0,2,4,7,N,6,5,4,2,1,N,3,4,5,4,2,0,N],[7,9,11,12,N,11,9,7,6,5,N,4,5,7,6,4,2,N],['flute','pluck','round'],'waltz',{meter:6}),
      make('Fox on the Moon',102,55,major,[0,5,1,4,3,0,5,4],[4,N,7,9,N,7,6,N,5,4,N,2,3,N,4,N],[11,9,N,7,6,N,7,9,7,N,4,5,N,4,2,N],['marimba','epiano','finger'],'shuffle',{swing:.21})
    ],
    tower:[
      make('Lanterns at the Keep',96,43,dorian,[0,4,5,3,0,6,4,3],[0,N,4,6,N,7,6,N,4,N,3,2,N,4,6,N],[7,N,9,11,N,9,7,6,4,N,6,7,N,4,3,N],['brass','pluck','sub'],'drive'),
      make('Siege at Moonrise',112,40,minor,[0,5,3,6,0,4,5,3],[7,N,7,9,11,N,9,7,5,N,7,8,7,N,4,N],[12,N,11,9,N,7,9,N,11,N,9,7,5,N,4,N],['bell','brass','dark'],'halftime')
    ],
    newyork:[
      make('Broadway Daybreak',116,50,dorian,[0,3,0,5,6,3,5,4],[4,N,6,7,N,9,7,6,4,3,N,4,6,N,7,N],[11,N,9,7,6,N,7,9,11,9,N,7,6,N,4,N],['clav','epiano','round'],'funk',{swing:.14}),
      make('42nd Street Express',128,48,minor,[0,5,3,6,0,3,5,4],[0,N,4,7,N,9,7,N,5,4,N,6,7,N,4,N],[7,9,N,11,9,N,7,6,4,N,7,9,11,N,9,7],['reed','warm','rubber'],'breaks',{swing:.07})
    ],
    crystalrun:[
      make('Glassway Sprint',144,49,dorian,[0,5,3,6,0,4,5,3],[0,N,7,9,11,N,9,7,4,N,7,9,12,N,11,9],[14,N,12,11,N,9,7,N,11,N,9,7,5,N,4,N],['chip','glass','sub'],'breaks'),
      make('Lumen Overdrive',158,53,minor,[0,3,5,6,0,4,2,5],[7,9,11,N,14,11,9,N,7,9,12,N,14,12,11,N],[14,N,16,14,N,12,11,N,9,N,11,12,N,14,11,N],['chip','stab','rubber'],'drive'),
      make('Crystal Comet',132,46,major,[0,4,5,1,3,5,0,4],[7,N,9,12,N,11,9,N,5,7,N,9,11,N,7,4],[14,12,N,9,11,N,7,5,7,N,9,12,N,11,9,4],['bell','pluck','round'],'shuffle',{swing:.09})
    ]
  };
  // A deliberate light acoustic arrangement of the existing hub motifs, not a fallback.
  tracks.minigolf=tracks.hub.map((s,i)=>({...s,title:['Putting Green','Clubhouse Evening'][i]||s.title,bpm:Math.min(s.bpm,96),instruments:['marimba','epiano','finger'],groove:'bossa'}));
  const grooves={
    lounge:{kick:[0,5],snare:[4],hat:[2,6]},shuffle:{kick:[0,4],rim:[2,6],hat:[1,3,5,7]},
    breaks:{kick:[0,3,5],snare:[2,6],hat:[0,1,3,4,5,7]},funk:{kick:[0,3,6],snare:[2,6],hat:[0,1,2,4,5,6,7]},
    bossa:{kick:[0,5],rim:[2,5,7],shaker:[0,2,3,4,6,7]},bounce:{kick:[0,4],rim:[2,6],hat:[1,3,5,7]},
    drive:{kick:[0,2,4,6],snare:[2,6],hat:[1,3,5,7]},halftime:{kick:[0,3],snare:[4],hat:[0,2,5,7]},
    disco:{kick:[0,2,4,6],snare:[2,6],hat:[1,3,5,7]},house:{kick:[0,2,4,6],clap:[2,6],hat:[1,3,5,7]},
    ambient:{},trip:{kick:[0,5],rim:[4],shaker:[2,6,7]},brush:{rim:[4],shaker:[2,6]},waltz:{kick:[0],rim:[2,4],shaker:[1,3,5]}
  };
  function pitch(song,degree){return song.key+song.scale[((degree%7)+7)%7]+12*Math.floor(degree/7);}
  function get(family,variant=0){const options=tracks[family]||tracks.hub;return options[((variant%options.length)+options.length)%options.length];}
  function stepPlan(family,variant,step,style='dynamic'){
    const s=get(family,variant),length=s.meter*16,pos=((step%length)+length)%length,bar=Math.floor(pos/s.meter),tick=pos%s.meter;
    const slow=style==='calm',bright=style==='arcade',unit=60/(s.bpm*(slow?.87:bright?1.06:1))/2;
    const chord=s.chords[Math.floor(bar/2)%s.chords.length],section=bar<2?'intro':bar===8||bar===9?'bridge':bar>=14?'turnaround':'theme';
    const events=[],note=(voice,degree,duration=1,gain=1,pan=0,delay=0)=>events.push({voice,note:pitch(s,degree),duration:duration*unit,gain,pan,delay:delay*unit});
    const melody=bar>=10?s.answer:s.lead,degree=melody[pos%melody.length];
    if(degree!==null&&!(section==='bridge'&&tick%2)){
      const next=melody[(pos+1)%melody.length],duration=next===null?1.75:.82;
      note(s.instruments[0],degree,duration,section==='intro'?.68:.9,-.12);
      if(['glass','bell','flute'].includes(s.instruments[0])&&tick%2===0)note(s.instruments[0],degree,duration*.85,.12,.32,1.45);
    }
    const bass=s.instruments[2],bassDegree=chord-(s.key<50?7:14);
    if(s.groove==='ambient'){if(tick===0&&bar%2===0)note(bass,bassDegree,s.meter*1.7,.7);}
    else if(s.groove==='waltz'){if(tick===0)note(bass,bassDegree,1.8,.8);if(tick===2||tick===4)for(const d of [2,4])note(s.instruments[1],chord+d,.65,.22,d===2?-.3:.3);}
    else {const bassTicks=['funk','bossa','breaks','shuffle'].includes(s.groove)?[0,3,5,7]:[0,4];if(bassTicks.includes(tick)&&!(slow&&tick!==0)&&section!=='bridge')note(bass,bassDegree+(tick===7?4:tick===5?7:0),tick===0?1.6:.7,.8);}
    if(tick===0&&(bar%2===0||s.groove!=='ambient'))for(const [i,d] of [0,2,4,6].entries())note(s.instruments[1],chord+d,s.groove==='ambient'?s.meter*1.8:slow?3:1.8,.19,i%2?.38:-.38,i*.045);
    if(section!=='intro'&&!slow){
      for(const [voice,hits] of Object.entries(grooves[s.groove]))if(hits.includes(tick))events.push({voice,duration:.1,gain:section==='bridge'?.35:.75,pan:['hat','shaker'].includes(voice)?.32:0,delay:0});
      if(section==='turnaround'&&tick>=s.meter-2&&s.groove!=='ambient')events.push({voice:'tom',duration:.16,gain:.35,pan:tick%2?.25:-.25,delay:0});
      if(bright&&tick%2===1)note('chip',chord+7+[0,2,4][tick%3],.45,.17,.25);
    }
    return {events,seconds:unit*(tick%2?1-s.swing:1+s.swing),section,length,bpm:s.bpm,meter:s.meter};
  }
  const api={tracks,get,pitch,stepPlan};if(typeof module==='object'&&module.exports)module.exports=api;else root.HubScore=api;
})(typeof window==='object'?window:globalThis);
