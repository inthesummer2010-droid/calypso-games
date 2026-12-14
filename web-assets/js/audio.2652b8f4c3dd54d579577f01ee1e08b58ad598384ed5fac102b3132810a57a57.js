/* Original synthesizer plus packaged instrumental recordings. Audio starts after a user gesture. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = { createHubAudio: factory };
    else root.HubAudio = factory(root);
})(typeof window === 'object' ? window : globalThis, function createHubAudio(env) {
    'use strict';
    const score = env.HubScore || (typeof require === 'function' ? require('./soundtrack.js') : null);
    const defaults = { muted: false, music: true, effects: true, volume: 0.45, musicVolume: 0.65, effectsVolume: 0.85, musicStyle: 'dynamic', musicLibrary: 'mixed' };
    // Output licenses are not established. This build must not load/distribute these recordings.
    const recordingsLicensed=false;
    const recordings={hub:'After Hours Arcade',arena:'Neon Rivals',snake:'Emerald Circuit',breaker:'Prism Impact',rally:'Match Point',orbit:'Starlane Drift',salvage:'Void Runner',prism:'Glass Garden',cloud:'Skybound',tower:'Bastion Lights',crystalrun:'Luminous Sprint',newyork:'Midnight Avenue',minigolf:'Putting Sunshine',royal:'Velvet Table'};
    const storage = () => env.HubStorage;
    let settings = { ...defaults };
    function clean(value, previous = defaults) {
        const next = { ...previous };
        if (!value || typeof value !== 'object' || Array.isArray(value)) return next;
        for (const key of ['muted', 'music', 'effects']) if (typeof value[key] === 'boolean') next[key] = value[key];
        if (typeof value.volume === 'number' && Number.isFinite(value.volume)) next.volume = Math.max(0, Math.min(1, value.volume));
        for (const key of ['musicVolume','effectsVolume']) if (typeof value[key] === 'number' && Number.isFinite(value[key])) next[key]=Math.max(0,Math.min(1,value[key]));
        if (['dynamic','calm','arcade'].includes(value.musicStyle)) next.musicStyle=value.musicStyle;
        if (['mixed','new','original'].includes(value.musicLibrary)) next.musicLibrary=value.musicLibrary;
        return next;
    }
    try { if (storage()?.enabled) settings = clean(JSON.parse(storage().getItem('ua_audio'))); } catch (_) { /* Session defaults also work with blocked storage. */ }

    let context = null, master = null, musicBus = null, effectsBus = null;
    // Measured bus correction; user settings remain independent and are never reset.
    const MUSIC_GAIN=.8, EFFECTS_GAIN=.72;
    const musicMix={hub:[.62,.95],minigolf:[.82,.9],arena:[.65,.9],snake:[.65,.65],breaker:[.68,.4],rally:[.95,.7],orbit:[.25,.75],salvage:[.65,.9],prism:[.85,.26],cloud:[.62,.95],tower:[.6,1],crystalrun:[.45,.66,.75],newyork:[.72,.67],boss:[.6,1.15]};
    let effectPriority=0;
    let unlocked = false, active = true, scene = 'hub', timer = null, nextBeat = 0, step = 0, resumePromise = null;
    let generation = 0, theme = 'hub', trackOffset = 0, lastMusicFamily = 'hub', noiseBuffer = null;
    const musicPositions = new Map();
    const recordedPositions=new Map(), failedRecordings=new Set();
    let sourcePhase='new', media=null, mediaNode=null, mediaFamily='', mediaRevision=0;
    const voices = new Set(), lastEffects = new Map(), pendingEffects = new Set();
    const doc = env.document;
    const hidden = () => !!doc?.hidden;
    const audible = () => unlocked && active && !hidden() && !settings.muted && settings.volume > 0;
    const musicWanted = () => audible() && settings.music && scene !== 'paused';
    const midi = n => 440 * Math.pow(2, (n - 69) / 12);
    const nowMs = () => env.performance?.now?.() ?? Date.now();

    function ramp(parameter, value, seconds = 0.035) {
        if (!context || !parameter) return;
        const t = context.currentTime;
        try {
            if (parameter.cancelAndHoldAtTime) parameter.cancelAndHoldAtTime(t);
            else { parameter.cancelScheduledValues(t); parameter.setValueAtTime(parameter.value, t); }
            parameter.linearRampToValueAtTime(value, t + seconds);
        } catch (_) { /* A browser may close its audio device between events. */ }
    }
    function stopVoices(group, immediate = false) {
        for (const voice of [...voices]) {
            if (group && voice.group !== group) continue;
            // Keep fading voices tracked until onended, so a subsequent hide/mute
            // can still disconnect them immediately.
            try {
                voice.gain.gain.cancelScheduledValues(context.currentTime);
                voice.gain.gain.setValueAtTime(voice.gain.gain.value, context.currentTime);
                voice.gain.gain.linearRampToValueAtTime(0, context.currentTime + 0.025);
                voice.osc.stop(context.currentTime + (immediate ? 0 : 0.03));
            } catch (_) { /* Already ended. */ }
            if (immediate) voice.cleanup();
        }
    }
    function clearMusic(immediate = false) {
        if (timer !== null) { env.clearTimeout(timer); timer = null; }
        nextBeat = 0;
        stopVoices('music', immediate);
        pauseRecording();
    }
    function suspend() {
        generation++;
        clearMusic(true);
        stopVoices(null, true);
        pendingEffects.clear();
        if (context && context.state !== 'closed' && context.state !== 'suspended') {
            try { Promise.resolve(context.suspend()).catch(() => {}); } catch (_) { /* Suspension can be unavailable on older browsers. */ }
        }
    }
    function makeContext() {
        if (context && context.state !== 'closed') return true;
        const AudioContext = env.AudioContext || env.webkitAudioContext;
        if (!AudioContext) return false;
        try {
            context = new AudioContext();
            master = context.createGain(); musicBus = context.createGain(); effectsBus = context.createGain();
            master.gain.value = settings.muted ? 0 : settings.volume;
            musicBus.gain.value = MUSIC_GAIN * settings.musicVolume;
            effectsBus.gain.value = EFFECTS_GAIN * settings.effectsVolume;
            musicBus.connect(master); effectsBus.connect(master);
            let output=master;
            if(context.createDynamicsCompressor){const compressor=context.createDynamicsCompressor();compressor.threshold.value=-10;compressor.knee.value=8;compressor.ratio.value=12;compressor.attack.value=.003;compressor.release.value=.14;output.connect(compressor);output=compressor;}
            // Last-resort smooth ceiling, not gain normalization: unity below .75.
            if(context.createWaveShaper){const ceiling=context.createWaveShaper(),curve=new Float32Array(65537);for(let i=0;i<curve.length;i++){const x=2*i/(curve.length-1)-1,a=Math.abs(x);curve[i]=Math.sign(x)*(a<=.75?a:.75+.2*Math.tanh((a-.75)/.2));}ceiling.curve=curve;ceiling.oversample='4x';output.connect(ceiling);output=ceiling;}
            output.connect(context.destination);
            context.addEventListener?.('statechange', () => {
                if (context.state !== 'running') clearMusic(true);
                else if (musicWanted()) startMusic();
            });
            return true;
        } catch (_) {
            try { context?.close?.()?.catch?.(() => {}); } catch (_) { /* No usable context. */ }
            context = master = musicBus = effectsBus = null;
            return false;
        }
    }
    function ensureRunning() {
        if (!audible() || !context) return Promise.resolve(false);
        if (context.state === 'running') return Promise.resolve(true);
        if (context.state === 'closed') return Promise.resolve(false);
        if (resumePromise) return resumePromise;
        try {
            resumePromise = Promise.resolve(context.resume()).then(() => {
                if (!audible()) { suspend(); return false; }
                return context.state === 'running';
            }).catch(() => false).finally(() => { resumePromise = null; });
            return resumePromise;
        } catch (_) { return Promise.resolve(false); }
    }
    function tone(frequency, start, duration, gain = 0.25, type = 'sine', group = 'effects', endFrequency, shape = {}) {
        if (!context || context.state !== 'running' || !audible()) return;
        const same=[...voices].filter(v=>v.group===group);
        if(group==='music'&&(same.length>=32||voices.size>=40))return;
        if(group==='effects'&&(same.length>=16||voices.size>=48)){
            if(!effectPriority)return;
            const victim=[...voices].find(v=>!v.retiring&&(v.group==='music'||!v.priority));if(!victim||voices.size>=56)return;
            victim.retiring=true;
            try{victim.gain.gain.cancelScheduledValues(context.currentTime);victim.gain.gain.linearRampToValueAtTime(0,context.currentTime+.012);victim.osc.stop(context.currentTime+.015);}catch{victim.cleanup();}
        }
        let osc, level, voice; const extra = [];
        try {
            osc = context.createOscillator(); level = context.createGain();
            osc.type = type; osc.frequency.setValueAtTime(frequency, start);
            if (endFrequency) osc.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
            const attack = Math.min(shape.attack ?? 0.012, duration / 4), release = Math.min(shape.release ?? 0.07, duration / 2);
            level.gain.setValueAtTime(0, start);
            level.gain.linearRampToValueAtTime(gain, start + attack);
            if (shape.decay) level.gain.exponentialRampToValueAtTime(Math.max(.0001, gain * (shape.sustain ?? .12)), start + Math.max(attack + .001, duration - release));
            else level.gain.setValueAtTime(gain * (shape.sustain ?? .75), start + Math.max(attack, duration - release));
            level.gain.linearRampToValueAtTime(0, start + duration);
            let output = osc;
            if(shape.cutoff && context.createBiquadFilter){const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(shape.cutoff,start);filter.Q.value=.6;output.connect(filter);output=filter;extra.push(filter);}
            output.connect(level);output=level;
            if(shape.pan && context.createStereoPanner){const pan=context.createStereoPanner();pan.pan.setValueAtTime(shape.pan,start);output.connect(pan);output=pan;extra.push(pan);}
            output.connect(group === 'music' ? musicBus : effectsBus);
            voice = { osc, gain: level, group, priority:group==='effects'?effectPriority:0, cleanup() {
                voices.delete(voice);
                try { osc.disconnect(); level.disconnect(); extra.forEach(n=>n.disconnect()); } catch (_) { /* Already detached. */ }
            } };
            voices.add(voice); osc.onended = voice.cleanup;
            osc.start(start); osc.stop(start + duration + 0.015);
        } catch (_) {
            if (voice) voices.delete(voice);
            try { osc?.disconnect(); level?.disconnect(); extra.forEach(n=>n.disconnect()); } catch (_) { /* Audio failure must not interrupt gameplay. */ }
        }
    }
    // Each instrument has its own overtones and envelope, rather than a shared beep.
    const instruments = {
        epiano:{parts:[[1,1],[2,.22],[3,.07]],attack:.006,release:.16,decay:true,sustain:.15,level:.33},
        marimba:{parts:[[1,1],[4,.17],[10,.035]],attack:.003,release:.09,decay:true,sustain:.04,level:.38},
        bell:{parts:[[1,1],[2.76,.18],[5.4,.045]],attack:.004,release:.22,decay:true,sustain:.04,level:.28},
        glass:{parts:[[1,1],[2,.12],[3,.06]],attack:.04,release:.3,decay:true,sustain:.16,level:.25},
        flute:{parts:[[1,1],[2,.08]],attack:.07,release:.13,sustain:.8,level:.29},
        pluck:{parts:[[1,1],[2,.23]],type:'triangle',attack:.003,release:.09,decay:true,sustain:.04,level:.28},
        clav:{parts:[[1,1],[3,.13]],type:'triangle',attack:.002,release:.045,decay:true,sustain:.025,level:.32},
        chip:{parts:[[1,1],[3,.2],[5,.07]],attack:.005,release:.045,sustain:.5,level:.26},
        reed:{parts:[[1,1],[2,.3],[3,.13]],attack:.025,release:.09,sustain:.6,level:.27},
        brass:{parts:[[1,1],[2,.3]],type:'sawtooth',cutoff:1450,attack:.055,release:.11,sustain:.65,level:.17},
        synth:{parts:[[.998,1],[1.002,.6]],type:'triangle',attack:.025,release:.15,sustain:.7,level:.23},
        warm:{parts:[[.998,1],[1.002,.6]],attack:.16,release:.3,sustain:.55,level:.24},
        air:{parts:[[1,1],[2,.22]],attack:.3,release:.5,sustain:.65,level:.28},
        dark:{parts:[[1,1],[1.004,.4]],type:'triangle',cutoff:750,attack:.12,release:.3,sustain:.55,level:.26},
        organ:{parts:[[1,1],[2,.25],[3,.12]],attack:.012,release:.08,sustain:.75,level:.22},
        stab:{parts:[[1,1],[2,.16]],type:'triangle',attack:.008,release:.08,decay:true,sustain:.1,level:.28},
        round:{parts:[[1,1],[2,.12]],attack:.015,release:.11,decay:true,sustain:.28,level:.55},
        finger:{parts:[[1,1],[2,.24],[3,.09]],attack:.004,release:.09,decay:true,sustain:.08,level:.46},
        rubber:{parts:[[1,1],[2,.16]],type:'triangle',cutoff:900,attack:.005,release:.07,decay:true,sustain:.2,level:.4},
        sub:{parts:[[1,1]],attack:.035,release:.18,sustain:.65,level:.52}
    };
    function noise(start,duration,gain,frequency=5000,pan=0) {
        if(!context.createBuffer || !context.createBufferSource || [...voices].filter(v=>v.group==='music').length>=32||voices.size>=40)return false;
        let source,level,voice;const extra=[];
        try {
            if(!noiseBuffer){noiseBuffer=context.createBuffer(1,Math.ceil(context.sampleRate*.25),context.sampleRate);const data=noiseBuffer.getChannelData(0);let seed=7413;for(let i=0;i<data.length;i++){seed=(1664525*seed+1013904223)>>>0;data[i]=seed/2147483648-1;}}
            source=context.createBufferSource();source.buffer=noiseBuffer;level=context.createGain();
            level.gain.setValueAtTime(0,start);level.gain.linearRampToValueAtTime(gain,start+.003);level.gain.exponentialRampToValueAtTime(.0001,start+duration);
            let output=source;if(context.createBiquadFilter){const f=context.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(frequency,start);f.Q.value=.7;output.connect(f);output=f;extra.push(f);}output.connect(level);output=level;
            if(pan&&context.createStereoPanner){const p=context.createStereoPanner();p.pan.setValueAtTime(pan,start);output.connect(p);output=p;extra.push(p);}output.connect(musicBus);
            voice={osc:source,gain:level,group:'music',cleanup(){voices.delete(voice);try{source.disconnect();level.disconnect();extra.forEach(n=>n.disconnect());}catch{}}};voices.add(voice);source.onended=voice.cleanup;source.start(start);source.stop(start+duration+.01);return true;
        }catch{if(voice)voice.cleanup();else{try{source?.disconnect();level?.disconnect();extra.forEach(n=>n.disconnect());}catch{}}return false;}
    }
    function playMusicEvent(e,start){
        const info=trackInfo(),mixFamily=score.tracks[info.family]?info.family:'hub',song=score.get(info.family,info.variant),role=song.instruments.indexOf(e.voice);
        // Preserve musical hierarchy; recover quiet counter-voices without flattening every stem.
        const balance=mixFamily==='salvage'?(info.variant===0?[1.9,2.4,.72]:[1,1.7,.8])[role]||1:mixFamily==='hub'?[1.3,1.5,.85][role]||1:role===1?1.5:1;
        const t=start+e.delay,g=e.gain*(musicMix[mixFamily]?.[info.variant]||1)*balance;
        if(e.voice==='kick'){tone(135,t,.17,.48*g,'sine','music',43,{attack:.002,decay:true,sustain:.025});return;}
        if(e.voice==='tom'){tone(210,t,.15,.23*g,'sine','music',85,{decay:true,sustain:.05});return;}
        if(['hat','shaker','snare','clap','rim'].includes(e.voice)){
            const snare=['snare','clap'].includes(e.voice),dur=snare?.13:e.voice==='shaker'?.09:.035;
            if(!noise(t,dur,(snare?.22:.1)*g,snare?1900:7000,e.pan))tone(snare?1400:5400,t,dur,.055*g,'triangle','music',snare?480:3800,{decay:true,sustain:.01});
            if(['snare','rim'].includes(e.voice))tone(e.voice==='rim'?780:185,t,.055,.13*g,'sine','music',e.voice==='rim'?620:115,{decay:true,sustain:.03});return;
        }
        const i=instruments[e.voice]||instruments.epiano;
        for(const [ratio,amp] of i.parts)tone(midi(e.note)*ratio,t,e.duration,i.level*amp*g,i.type||'sine','music',undefined,{...i,pan:e.pan});
    }
    const familyForScene=()=>recordings[scene]||score?.tracks[scene]?scene:lastMusicFamily;
    const recordingId=family=>family==='boss'?'arena':family;
    function canRecord(family){return !!(recordingsLicensed&&recordings[recordingId(family)]&&env.Audio&&context?.createMediaElementSource&&!failedRecordings.has(family));}
    function wantsRecording(family=familyForScene()){if(!recordingsLicensed)return false;return settings.musicLibrary==='new'||(settings.musicLibrary==='mixed'&&sourcePhase==='new'&&canRecord(family));}
    function trackInfo(){const family=familyForScene(),variant=trackOffset,s=score?.get(family,variant),recorded=wantsRecording(family);return {family,variant,title:recorded?recordings[recordingId(family)]:s?.title||'',source:recorded?'new':'original',unavailable:recorded&&failedRecordings.has(family),bpm:recorded?undefined:s?.bpm,groove:recorded?'recorded':s?.groove,step};}
    function announceTrack(){env.dispatchEvent?.(new env.CustomEvent('hub-audio-track',{detail:trackInfo()}));}
    function rememberMusic(){if(recordings[scene]||score?.tracks[scene])musicPositions.set(scene,{step,trackOffset,sourcePhase});}
    function pauseRecording(){
        mediaRevision++;
        if(!media)return;
        if(mediaFamily&&Number.isFinite(media.currentTime))recordedPositions.set(mediaFamily,media.ended?0:media.currentTime);
        media.pause();
    }
    function startRecording(family){
        if(!canRecord(family))return; // New-only never silently substitutes the old score.
        if(!media){
            media=new env.Audio();media.preload='none';media.loop=false;media.hidden=true;media.setAttribute?.('data-hub-music','');doc?.body?.append?.(media);
            // file:// media cannot safely be routed through Web Audio in all browsers.
            // Its normalized recording uses the same controls directly instead.
            if(env.location?.protocol!=='file:'){mediaNode=context.createMediaElementSource(media);mediaNode.connect(musicBus);}
            else media.volume=MUSIC_GAIN*settings.musicVolume*settings.volume;
            media.addEventListener('loadedmetadata',()=>{const offset=recordedPositions.get(mediaFamily)||0;if(Number.isFinite(media.duration)&&offset<media.duration)try{media.currentTime=offset;}catch{}});
            media.addEventListener('ended',()=>{
                if(!media.ended||!musicWanted()||!wantsRecording()||mediaFamily!==familyForScene())return;
                recordedPositions.set(mediaFamily,0);try{media.currentTime=0;}catch{}
                if(settings.musicLibrary==='mixed')sourcePhase='original';
                rememberMusic();startMusic();announceTrack();
            });
            media.addEventListener('error',()=>{
                if(!mediaFamily)return;failedRecordings.add(mediaFamily);pauseRecording();
                if(settings.musicLibrary==='mixed'){sourcePhase='original';rememberMusic();startMusic();}
                announceTrack();
            });
        }
        if(mediaFamily!==family){
            pauseRecording();mediaFamily=family;
            const base=env.location?.protocol==='file:'?'./music/':'/music/';
            media.src=base+recordingId(family)+'.mp3';media.load();
        }
        const revision=mediaRevision;
        try{Promise.resolve(media.play()).then(()=>{if(revision!==mediaRevision)return;if(!musicWanted()||!wantsRecording()||mediaFamily!==familyForScene())media.pause();}).catch(()=>{/* Autoplay denial is retried on the next user gesture. */});}catch{}
    }
    function scheduleMusic() {
        timer = null;
        if (!musicWanted() || !context || context.state !== 'running' || !score) return;
        if (nextBeat < context.currentTime) nextBeat = context.currentTime + 0.025;
        while (nextBeat < context.currentTime + 0.14) {
            const info=trackInfo(),plan=score.stepPlan(info.family,info.variant,step,settings.musicStyle);
            for(const event of plan.events)playMusicEvent(event,nextBeat);
            nextBeat+=plan.seconds;step++;
            if(step>=plan.length){step=0;trackOffset=(trackOffset+1)%(score?.tracks[info.family]?.length||2);if(settings.musicLibrary==='mixed'&&canRecord(info.family)){sourcePhase='new';rememberMusic();stopVoices('music');nextBeat=0;startMusic();announceTrack();return;}}
            rememberMusic();
        }
        timer = env.setTimeout(scheduleMusic, 80);
    }
    function startMusic() {
        if (timer !== null || !musicWanted() || context?.state !== 'running') return;
        if(wantsRecording()){startRecording(familyForScene());return;}
        scheduleMusic();
    }
    function refresh() {
        if(media&&!mediaNode)media.volume=settings.muted||!settings.music?0:MUSIC_GAIN*settings.musicVolume*settings.volume;
        ramp(master?.gain, settings.muted ? 0 : settings.volume);
        ramp(musicBus?.gain,MUSIC_GAIN*settings.musicVolume);ramp(effectsBus?.gain,EFFECTS_GAIN*settings.effectsVolume);
        if (!settings.music) clearMusic();
        if (!settings.effects) stopVoices('effects');
        if (!audible() || (!settings.music && !settings.effects)) { suspend(); return; }
        const revision = generation;
        ensureRunning().then(running => { if (running && revision === generation) startMusic(); });
    }
    function play(name,options={}) {
        if (!audible() || !settings.effects || !context) return false;
        const allowed = ['ny_jump', 'ny_slide', 'ny_turn', 'ny_subway', 'click', 'collect', 'golden', 'combo', 'damage', 'gameover', 'start', 'pause', 'resume', 'win', 'achievement', 'bounce', 'brick', 'snake_eat', 'snake_bonus', 'snake_combo', 'snake_end', 'hover', 'back', 'toggle', 'arena_tag', 'arena_point', 'arena_power', 'arena_weapon', 'arena_boss', 'snake_turn', 'countdown', 'paddle', 'bonus_wide', 'bonus_slow', 'bonus_life', 'secret', 'rally_hit', 'rally_point', 'orbit_star', 'orbit_shield', 'prism_slide', 'prism_merge', 'cloud_land', 'cloud_boost', 'cloud_star', 'tower_start', 'tower_select', 'tower_build', 'tower_upgrade', 'tower_morph', 'tower_spawn', 'tower_hit', 'tower_boss', 'tower_wave', 'tower_leak', 'tower_sell', 'tower_frost', 'tower_storm', 'crystal_start', 'crystal_pickup', 'crystal_hit', 'crystal_rock_hit', 'crystal_spike_hit', 'crystal_skin_buy', 'crystal_over', 'salvage_shot', 'salvage_hit', 'salvage_attach', 'salvage_deliver', 'salvage_spread', 'salvage_over','salvage_ufo','salvage_nova','salvage_burst','salvage_enemy','salvage_laser','salvage_charge','salvage_wave','golf_wall','golf_bumper','crystal_mission'];
        if (!allowed.includes(name)) return false;
        const effectKey=name+(['salvage_shot','salvage_laser','golf_wall','golf_bumper'].includes(name)?':'+(Number(options.actor)||0):'');
        const requested = nowMs(), interval = name==='salvage_shot'?65:['golf_wall','golf_bumper'].includes(name)?70: name === 'hover' ? 100 : ['click','snake_turn','bounce','paddle'].includes(name) ? 60 : name === 'collect' ? 65 : 100;
        if (requested - (lastEffects.get(effectKey) ?? -Infinity) < interval || pendingEffects.has(effectKey)) return false;
        lastEffects.set(effectKey, requested); pendingEffects.add(effectKey);
        const revision = generation;
        ensureRunning().then(running => {
            pendingEffects.delete(effectKey);
            if (!running || revision !== generation || !audible() || !settings.effects || nowMs() - requested > 350) return;
            effectPriority=/damage|over|win|achievement|countdown|tower_leak|crystal_mission|salvage_(ufo|charge|wave)/.test(name)?1:0;
            const t = context.currentTime + 0.005;
            const transpose=({hub:0,arena:-5,snake:5,breaker:2,tower:-3,crystalrun:4,salvage:-1})[theme]||0;
            const note = (n, delay, duration = 0.12, gain = 0.3, type = theme==='snake'?'sine':'triangle') => tone(midi(n+transpose), t + delay, duration, gain, type);
            switch (name) {
                case 'golf_wall': tone(250,t,.06,.22,'triangle','effects',150);break;
                case 'golf_bumper': tone(680,t,.12,.22,'sine','effects',1060);break;
                case 'crystal_mission': [72,79,84,88].forEach((n,i)=>note(n,i*.065,.22,.23,'sine'));break;
                case 'salvage_charge': tone(180,t,.24,.12,'sine','effects',980);break;
                case 'salvage_wave': [55,62,67].forEach((n,i)=>note(n,i*.08,.13,.14));break;
                case 'salvage_shot': tone(520,t,.055,.12,'triangle','effects',310);break;
                case 'salvage_hit': tone(150,t,.12,.24,'triangle','effects',70);tone(720,t+.015,.055,.07,'sine','effects',180);break;
                case 'salvage_attach': tone(640,t,.08,.14,'sine','effects',940);note(83,.055,.1,.13,'sine');break;
                case 'salvage_deliver': [72,79,84,88].forEach((n,i)=>note(n,i*.05,.16,.21,'sine'));break;
                case 'salvage_spread': tone(920,t,.18,.14,'sine','effects',1480);[67,74,81].forEach((n,i)=>note(n,i*.045,.13,.15));break;
                case 'salvage_over': [67,62,55,50].forEach((n,i)=>note(n,i*.11,.2,.2));break;
                case 'salvage_ufo': tone(260,t,.13,.16,'sine','effects',620);tone(520,t+.06,.12,.1,'triangle','effects',260);break;
                case 'salvage_nova': tone(90,t,.42,.25,'triangle','effects',34);[60,67,79].forEach((n,i)=>note(n,i*.035,.27,.12,'sine'));break;
                case 'salvage_burst': tone(1400,t,.09,.09,'triangle','effects',160);break;
                case 'salvage_laser': tone(1500,t,.15,.1,'sine','effects',360);tone(440,t,.1,.04,'triangle','effects',110);break;
                case 'salvage_enemy': tone(920,t,.08,.1,'sine','effects',570);break;
                case 'prism_slide': tone(270,t,.045,.10,'sine','effects',350);break;
                case 'prism_merge': [660,880,1100].forEach((n,i)=>tone(n,t+i*.04,.19,.13,'sine'));break;
                case 'cloud_land': tone(390,t,.09,.15,'sine','effects',710);break;
                case 'cloud_boost': tone(240,t,.28,.18,'triangle','effects',1080);break;
                case 'cloud_star': [1047,1568].forEach((n,i)=>tone(n,t+i*.06,.17,.16,'sine'));break;
                case 'tower_start': [55,62,69].forEach((n,i)=>note(n,i*.08,.18,.22));break;
                case 'tower_select': tone(760,t,.045,.12,'sine','effects',1100);break;
                case 'tower_build': tone(310,t,.08,.2,'triangle','effects',610);note(74,.06,.11,.18);break;
                case 'tower_upgrade': [67,74,81].forEach((n,i)=>note(n,i*.055,.14,.2));break;
                case 'tower_morph': [55,67,79,91].forEach((n,i)=>note(n,i*.075,.2,.24));tone(880,t+.28,.18,.16,'sine','effects',1320);break;
                case 'tower_spawn': tone(170,t,.055,.08,'triangle','effects',420);break;
                case 'tower_hit': tone(420,t,.055,.17,'triangle','effects',860);break;
                case 'tower_boss': tone(110,t,.18,.25,'triangle','effects',80);note(55,.08,.22,.18);break;
                case 'tower_wave': [60,67,76].forEach((n,i)=>note(n,i*.07,.15,.21));break;
                case 'tower_leak': tone(150,t,.24,.24,'sawtooth','effects',70);break;
                case 'tower_sell': [84,79,76].forEach((n,i)=>note(n,i*.045,.1,.16,'sine'));break;
                case 'tower_frost': tone(980,t,.15,.12,'sine','effects',360);note(91,.035,.12,.12,'sine');break;
                case 'tower_storm': tone(420,t,.12,.19,'sawtooth','effects',1550);note(99,.035,.1,.14,'sine');break;
                case 'rally_hit': tone(380,t,.09,.28,'triangle','effects',750);break;
                case 'rally_point': [523,659,784].forEach((n,i)=>tone(n,t+i*.075,.16,.2));break;
                case 'orbit_star': tone(1320,t,.14,.2,'sine','effects',1980);break;
                case 'orbit_shield': tone(180,t,.35,.24,'sine','effects',720);break;
                case 'crystal_start': [52,59,64,71].forEach((n,i)=>note(n,i*.045,.17,.21));break;
                case 'crystal_pickup': tone(990,t,.11,.16,'sine','effects',1480);tone(1480,t+.035,.16,.10,'sine','effects',1980);break;
                case 'crystal_hit': tone(115,t,.14,.27,'triangle','effects',65);tone(330,t,.09,.12,'sawtooth','effects',95);break;
                case 'crystal_rock_hit': tone(105,t,.19,.26,'triangle','effects',48);tone(245,t+.015,.11,.15,'sawtooth','effects',82);tone(640,t+.025,.045,.07,'sine','effects',210);break;
                case 'crystal_spike_hit': tone(1480,t,.06,.15,'sine','effects',720);tone(280,t+.025,.16,.19,'triangle','effects',76);tone(980,t+.035,.05,.08,'sawtooth','effects',240);break;
                case 'crystal_skin_buy': [72,76,79,84,91].forEach((n,i)=>note(n,i*.055,.22,.19,'sine'));break;
                case 'crystal_over': [71,67,62].forEach((n,i)=>note(n,i*.11,.19,.19));break;
                case 'click': tone(({hub:820,arena:610,snake:1040,breaker:740})[theme]||820,t,.045,.17,'sine','effects',560); break;
                case 'hover': note(79,0,.025,.08,'sine');break;
                case 'back': note(72,0,.07,.14);note(65,.045,.09,.12);break;
                case 'toggle': note(76,0,.07,.14);note(83,.04,.1,.14);break;
                case 'arena_tag': tone(210,t,.14,.26,'triangle','effects',680);note(79,.09,.14,.22);break;
                case 'arena_point': note(84,0,.08,.2);note(91,.05,.1,.14);break;
                case 'arena_power': [60,67,79].forEach((n,i)=>note(n,i*.045,.13,.2));break;
                case 'arena_weapon': tone(130,t,.09,.23,'triangle','effects',750);note(79,.06,.1,.19);break;
                case 'arena_boss': tone(95,t,.13,.22,'triangle','effects',45);note(55,.05,.16,.15);break;
                case 'snake_turn': tone(930,t,.023,.065,'sine','effects',760);break;
                case 'countdown': note(79,0,.08,.18,'sine');break;
                case 'paddle': tone(330,t,.075,.22,'sine','effects',900);break;
                case 'bonus_wide': [60,72,84].forEach((n,i)=>note(n,i*.05,.12,.18));break;
                case 'bonus_slow': tone(960,t,.27,.18,'sine','effects',260);break;
                case 'bonus_life': [72,76,79,88].forEach((n,i)=>note(n,i*.06,.18,.2));break;
                case 'secret': [72,74,79,76,84].forEach((n,i)=>note(n,i*.095,.16,.2));tone(420,t+.52,.12,.2,'triangle','effects',710);tone(390,t+.68,.13,.17,'triangle','effects',570);break;
                case 'bounce': tone(420,t,.06,.17,'sine','effects',680); break;
                case 'brick': note(84,0,.07,.19);note(91,.025,.09,.13);break;
                case 'snake_eat': tone(510,t,.085,.29,'sine','effects',1250);note(88,.055,.08,.18);break;
                case 'snake_combo': [79,86,91].forEach((n,i)=>note(n,i*.045,.115,.27));break;
                case 'snake_bonus': [72,79,84,88,91].forEach((n,i)=>note(n,i*.055,.17,.27));break;
                case 'snake_end': tone(380,t,.3,.27,'triangle','effects',75);note(43,.24,.25,.22,'sine');break;
                case 'ny_jump': tone(220,t,.13,.17,'sine','effects',590);break;
                case 'ny_slide': tone(210,t,.16,.13,'triangle','effects',65);break;
                case 'ny_turn': note(76,0,.07,.14);note(79,.06,.09,.12);break;
                case 'ny_subway': note(76,0,.24,.14,'sine');note(72,.25,.32,.14,'sine');break;
                case 'collect': note(76, 0, 0.085); note(83, 0.065, 0.12, 0.24); break;
                case 'golden': [76, 80, 83, 88].forEach((n, i) => note(n, i * 0.075, 0.18, 0.26)); break;
                case 'combo': [79, 83, 86].forEach((n, i) => note(n, i * 0.055, 0.15, 0.25)); break;
                case 'damage': tone(165, t, 0.15, 0.3, 'triangle', 'effects', 65); break;
                case 'gameover': [64, 60, 57, 52].forEach((n, i) => note(n, i * 0.15, 0.24, 0.3)); break;
                case 'start': case 'resume': [60, 67, 72].forEach((n, i) => note(n, i * 0.075, 0.16, 0.25)); break;
                case 'pause': note(72, 0, 0.1, 0.2); note(67, 0.08, 0.15, 0.2); break;
                case 'win': case 'achievement':
                    [72, 76, 79, 84].forEach((n, i) => note(n, i * 0.095, 0.25, 0.27));
                    [72, 76, 79].forEach(n => note(n, 0.43, 0.42, 0.13, 'sine')); break;
            }
        }).catch(() => {});
        return true;
    }
    const api = {
        unlock() {
            unlocked = true;
            if (!active || hidden() || !makeContext()) return Promise.resolve(false);
            const revision = generation;
            return ensureRunning().then(running => {
                if (running && revision === generation) startMusic();
                return running;
            }).catch(() => false);
        },
        click() { return play('click'); }, play,
        salvageSound(type,e={}){
            if(type==='shot'&&e.kind==='laser')return null; // laser-shot is the single dedicated sound.
            return ({shot:'salvage_shot',powerup:'salvage_spread','rock-hit':'salvage_hit',attach:'salvage_attach',delivery:'salvage_deliver',hit:'damage',finish:'salvage_over','ufo-warning':'salvage_ufo','ufo-fire':'salvage_enemy','ufo-hit':'salvage_hit',nova:'salvage_nova','nova-ready':'bonus_life',revive:'bonus_life','burst-detonation':'salvage_burst','shield-block':'orbit_shield','shield-reflect':'orbit_shield','laser-shot':'salvage_laser','laser-charge':'salvage_charge','ufo-aim':'salvage_charge','mine-warning':'salvage_ufo','mine-blast':'salvage_burst','challenge-result':'bonus_life','singularity-start':'salvage_nova','singularity-end':'salvage_burst',wave:'salvage_wave'})[type]||null;
        },
        setScene(value) {
            const nextActive = !['inactive', 'hidden', 'closed'].includes(value);
            const next = Object.hasOwn(recordings,value) || Object.hasOwn(score?.tracks||{}, value) || value === 'paused' ? value : 'hub';
            if (nextActive === active && (!nextActive || next === scene)) return;
            rememberMusic();
            active = nextActive;
            if (!active) { suspend(); return; }
            scene = next;
            if(recordings[next]||score?.tracks[next]){lastMusicFamily=next;const saved=musicPositions.get(next);step=saved?.step||0;trackOffset=saved?.trackOffset||0;sourcePhase=saved?.sourcePhase||'new';}
            clearMusic(); refresh();
            announceTrack();
        },
        setTheme(value){theme=['hub','arena','snake','breaker','rally','orbit','prism','cloud','tower','crystalrun','newyork','minigolf','salvage'].includes(value)?value:'hub';},
        getTrack:trackInfo,
        getMusicAvailability(){return {recordings:recordingsLicensed,reason:recordingsLicensed?null:'license_required'};},
        nextTrack(){const family=familyForScene(),wasNew=wantsRecording(family);clearMusic();trackOffset=(trackOffset+1)%(score?.tracks[family]?.length||2);step=0;if(settings.musicLibrary==='mixed')sourcePhase=wasNew?'original':'new';recordedPositions.set(family,0);if(mediaFamily===family&&media)try{media.currentTime=0;}catch{}rememberMusic();refresh();announceTrack();return trackInfo();},
        getSettings() { return { ...settings }; },
        setSettings(partial) {
            const oldStyle=settings.musicStyle,oldLibrary=settings.musicLibrary;settings = clean(partial, settings);
            if(oldStyle!==settings.musicStyle||oldLibrary!==settings.musicLibrary)clearMusic();
            if(oldLibrary!==settings.musicLibrary){sourcePhase='new';failedRecordings.clear();rememberMusic();}
            try { if (storage()?.enabled) storage().setItem('ua_audio', JSON.stringify(settings)); } catch (_) { /* Settings remain valid for this session. */ }
            refresh();
            announceTrack();
            return { ...settings };
        },
        stop() { active = false; suspend(); },
        reset() { clearMusic();settings = { ...defaults }; lastEffects.clear(); musicPositions.clear();recordedPositions.clear();failedRecordings.clear();sourcePhase='new';step=0;trackOffset=0;refresh();announceTrack();return { ...settings }; }
    };
    doc?.addEventListener?.('visibilitychange', () => { if (hidden()) suspend(); else refresh(); });
    env.addEventListener?.('pagehide', suspend);
    env.addEventListener?.('pageshow', () => refresh());
    return api;
});
