/* Spectral Dissector Lite 2.10.0: nine equal-length, common-gain FLAC renders,
   eight synchronized separated stems and delay-aligned source. No live DSP. */
(function () {
  'use strict';
  const SCRIPT_URL = document.currentScript.src;
  const SCENES = [
    ['tabletop-objects','桌面小打','Tabletop objects'],
    ['piano-chord-e','钢琴和弦','Piano chord'],
    ['rain-heavy-short','大雨','Heavy rain'],
    ['block-chord','柱式和弦','Block chord'],
    ['bowed-steel','弓拉钢板','Bowed steel'],
    ['static-weather','静电天气','Static weather']
  ];
  const TRACKS = [
    ['b1','B1','Band 1','谐波 1'],['b2','B2','Band 2','谐波 2'],
    ['b3','B3','Band 3','谐波 3'],['b4','B4','Band 4','谐波 4'],
    ['b5','B5','Band 5','谐波 5'],['res','RES','Residual','残余'],
    ['noise','NOISE','Noise','噪音'],['perc','PERC','Percussive','瞬态']
  ];
  const L = {
    en:{play:'Play',pause:'Pause',loading:'Loading',cancel:'Cancel',original:'Original',mix:'Mix',reset:'Reset',choose:'Sound',source:'Source',level:'Level',solo:'Solo',mute:'Mute',note:'Pre-rendered stems (Lite)',credit:'Audio credits',synthetic:'Four synthetic sounds; two CC0 recordings:',error:'Could not load the sound. Try again.',last:'Loop position'},
    zh:{play:'播放',pause:'暂停',loading:'载入',cancel:'取消',original:'原声',mix:'混音',reset:'重置',choose:'声源',source:'声源',level:'音量',solo:'独奏',mute:'静音',note:'Lite 预先分轨',credit:'音频来源',synthetic:'合成音源 4 段；CC0 录音 2 段：',error:'载入声音失败，请重试。',last:'循环进度'}
  };
  const STYLE = `
  :host{display:block;width:100%;max-width:100%;min-width:0;margin:18px 0 26px;color:var(--fg,currentColor);font:inherit;letter-spacing:normal;white-space:normal;line-height:1.4}
  *{box-sizing:border-box}
  .mixer{container-type:inline-size;max-width:480px;width:100%;min-width:0;margin:0 auto;padding:0;color:inherit;background:transparent}
  button,select,input{font:inherit;color:inherit}
  button,select{background:transparent;cursor:pointer;border:0;border-radius:0}
  button:focus-visible,select:focus-visible,input:focus-visible{outline:1px solid currentColor;outline-offset:3px}
  .head{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:12px;border-bottom:1px solid var(--rule,#111);padding:0 0 3px}
  .play{display:flex;align-items:center;justify-content:center;width:44px;height:44px;gap:3px;padding:0;font-size:13px;line-height:1;white-space:nowrap}
  .play:before{content:'[';opacity:.65}.play:after{content:']';opacity:.65}
  .play[data-state=playing]{font-weight:700}
  /* Transport symbols must not trigger the full Chinese webfont on English pages. */
  .play>span{font-family:Arial,Helvetica,sans-serif}
  .chooser{display:flex;min-width:0;align-items:center}
  select{display:block;width:100%;min-width:0;border:0;height:44px;padding:0 3px;font-size:13px;line-height:1.8;font-weight:400;color:inherit;background:var(--bg,transparent)}
  .reset{min-width:44px;min-height:44px;padding:0 0 0 5px;font-size:11px;letter-spacing:.05em;white-space:nowrap}
  .reset:before{content:'[';margin-right:2px}.reset:after{content:']';margin-left:2px}
  .rack{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));margin:11px 0 2px;overflow:visible}
  .lane{display:flex;flex-direction:column;align-items:center;min-width:0;padding:0;position:relative}
  .fader{-webkit-appearance:none;appearance:none;writing-mode:vertical-lr;direction:rtl;display:block;width:100%;max-width:44px;height:92px;margin:0;padding:0;cursor:ns-resize;touch-action:none;background:linear-gradient(to right,transparent calc(50% - 3px),var(--rule-soft,#aaa) calc(50% - 3px),var(--rule-soft,#aaa) calc(50% + 3px),transparent calc(50% + 3px)) center center/7px 1px no-repeat}
  .fader::-webkit-slider-runnable-track{width:1px;height:100%;background:color-mix(in srgb,var(--fg,#111) 46%,var(--bg,#fff));border:0;border-radius:0}
  .fader::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:18px;height:5px;margin-left:-8.5px;background:var(--fg,#111);border:0;border-radius:0}
  .fader::-moz-range-track{width:1px;height:100%;background:color-mix(in srgb,var(--fg,#111) 46%,var(--bg,#fff));border:0;border-radius:0}
  .fader::-moz-range-thumb{width:18px;height:5px;background:var(--fg,#111);border:0;border-radius:0}
  .lane .solo{width:100%;height:44px;min-width:44px;max-width:100%;padding:0;font-size:10px;letter-spacing:0;text-align:center;font-weight:400;position:relative}
  .solo[aria-pressed=true]{font-weight:700;text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:2px}
  .lane[data-silent=true] .fader{opacity:.42}
  .lane[data-silent=true] .solo:not([aria-pressed=true]){opacity:.5}
  .lane[data-zero=true] .solo:not([aria-pressed=true]){text-decoration:line-through}
  .bottom{display:flex;align-items:center;gap:9px;justify-content:space-between;min-height:44px;border-top:1px solid var(--rule-soft,#aaa);margin-top:0}
  .mode{display:flex;align-items:center;gap:12px;min-width:max-content}
  .mode button{padding:0 0 0 2px;min-width:44px;min-height:44px;text-align:left;font-size:11px;white-space:nowrap;opacity:.62}
  .mode button:first-child{padding-left:0}
  .mode button[aria-pressed=true]{opacity:1;font-weight:700;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
  .hint{font-size:10.5px;text-align:right;color:var(--fg,currentColor);opacity:.72;margin:0}
  .bar{height:2px;background:var(--rule-soft,#ccc);overflow:hidden;margin:0}
  .bar span{background:var(--fg,#111);display:block;height:100%;width:100%;transform:scaleX(0);transform-origin:left}
  .note{font-size:10px;color:var(--fg,currentColor);opacity:.68;margin:0}
  details{font-size:10px;color:inherit;margin:0}
  summary{cursor:pointer;min-height:40px;display:flex;align-items:center;text-decoration:underline;text-underline-offset:2px;opacity:.73}
  details p{margin:0 0 6px;font-size:10.5px;line-height:1.6}
  a{color:inherit;text-underline-offset:2px}
  .caption{display:flex;flex-wrap:wrap;align-items:center;gap:0 8px;justify-content:space-between}
  .error{margin:6px 0;font-size:12px;font-weight:600;color:inherit}
  [hidden]{display:none!important}
  .sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
  @container (max-width:351px){.rack{grid-template-columns:repeat(4,minmax(0,1fr));row-gap:8px}.fader{height:70px}}
  @media(max-width:383px){.rack{grid-template-columns:repeat(4,minmax(0,1fr));row-gap:8px}.fader{height:70px}}
  @media(max-width:500px){.head{gap:6px}.mode{gap:10px}.hint{font-size:10px}.lane .solo{font-size:10px}}
  @media(max-width:285px){.bottom{flex-wrap:wrap}.hint{text-align:left}.lane .solo{min-width:0}}
  @media(prefers-reduced-motion:reduce){*{scroll-behavior:auto}}
  @media(hover:hover){.play:hover,.reset:hover,.mode button:hover,.solo:hover,summary:hover{opacity:1;text-decoration:underline;text-underline-offset:4px}}
  `;
  class SpectralLiteEmbed extends HTMLElement {
    constructor(){
      super();this.root=this.attachShadow({mode:'open'});
      this.mix=Array(8).fill(1);this.solo=Array(8).fill(false);
      this.mode='mix';this.scene=SCENES[0][0];this.pos=0;this.seq=0;
      this.phase='idle';this.sources=[];this.buf=null;this.raf=0;
    }
    connectedCallback(){
      if(this._connected)return;this._connected=true;
      this.lang=(this.getAttribute('lang')||document.documentElement.lang).startsWith('zh')?'zh':'en';
      this.t=L[this.lang];
      const attr=this.getAttribute('audio-base');
      this.base=attr?new URL(attr,document.baseURI):new URL('../assets/audio/',SCRIPT_URL);
      this.render();this.sync();
    }
    disconnectedCallback(){
      this._connected=false;this.seq++;this.abort?.abort();this.stopNodes();cancelAnimationFrame(this.raf);
      if(this.ctx&&this.ctx.state!=='closed')this.ctx.close().catch(()=>{});
      this.ctx=null;this.buf=null;this.phase='idle';this.pos=0;
    }
    render(){
      const t=this.t,zh=this.lang==='zh';
      this.root.innerHTML=`<style>${STYLE}</style><div class="mixer" aria-label="Spectral Dissector Lite" role="group">
        <div class="head">
          <button class="play" data-state="idle" type="button" aria-label="${t.play}"><span aria-hidden="true">▶</span></button>
          <label class="chooser"><span class="sr">${t.choose}</span><select aria-label="${t.choose}">${SCENES.map(s=>`<option value="${s[0]}">${s[zh?1:2]}</option>`).join('')}</select></label>
          <button type="button" class="reset">${t.reset}</button>
        </div>
        <div class="rack">${TRACKS.map((r,i)=>`<div class="lane" data-lane="${i}">
          <input class="fader" aria-label="${r[zh?3:2]} · ${t.level}" type="range" min="0" max="100" step="1" value="100" title="${r[zh?3:2]} · ${t.level}">
          <button class="solo" type="button" aria-pressed="false" aria-label="${r[zh?3:2]} · ${t.solo}" title="${r[zh?3:2]} · ${t.solo}">${r[1]}</button>
        </div>`).join('')}</div>
        <div class="bottom"><div class="mode" role="group" aria-label="A / B"><button type="button" data-mode="original" aria-pressed="false">${t.original}</button><button type="button" data-mode="mix" aria-pressed="true">${t.mix}</button></div></div>
        <div class="bar" aria-label="${t.last}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>
        <div class="caption"><p class="note">${t.note}</p><details><summary>${t.credit}</summary><p>${t.synthetic} <a href="https://freesound.org/people/owstu/sounds/639873/" target="_blank" rel="noopener">Piano · owstu</a>, <a href="https://freesound.org/people/presidentevil4zombie/sounds/241195/" data-rain target="_blank" rel="noopener">Rain · presidentevil4zombie</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0 1.0</a>.</p></details></div>
        <p hidden class="error" role="alert"></p><span class="sr" role="status" aria-live="polite"></span>
      </div>`;
      const $=s=>this.root.querySelector(s),$$=s=>[...this.root.querySelectorAll(s)];
      this.e={play:$('.play'),select:$('select'),reset:$('.reset'),mode:$$('[data-mode]'),lane:$$('.lane'),fader:$$('.fader'),solo:$$('.solo'),bar:$('.bar'),barFill:$('.bar span'),error:$('.error'),status:$('[role=status]')};
      this.e.select.value=this.scene;
      this.e.play.addEventListener('click',()=>{if(this.phase==='playing'||this.phase==='loading')this.pause();else this.play()});
      this.e.select.addEventListener('change',()=>this.changeScene(this.e.select.value));
      this.e.reset.addEventListener('click',()=>{this.mix.fill(1);this.solo.fill(false);this.mode='mix';this.sync();this.applyGains()});
      this.e.mode.forEach(b=>b.addEventListener('click',()=>{this.mode=b.dataset.mode;this.sync();this.applyGains()}));
      this.e.fader.forEach((f,i)=>f.addEventListener('input',()=>{this.mix[i]=+f.value/100;this.mode='mix';this.sync();this.applyGains()}));
      this.e.solo.forEach((b,i)=>b.addEventListener('click',()=>{this.solo[i]=!this.solo[i];this.mode='mix';this.sync();this.applyGains()}));
    }
    weights(){const any=this.solo.some(Boolean);return [this.mode==='original'?1:0,...this.mix.map((x,i)=>this.mode==='mix'&&(!any||this.solo[i])?x:0)]}
    sync(){
      const t=this.t,playing=this.phase==='playing',loading=this.phase==='loading';
      this.e.play.dataset.state=this.phase;
      this.e.play.firstElementChild.textContent=loading?'…':playing?'Ⅱ':'▶';
      this.e.play.setAttribute('aria-label',loading?t.cancel:playing?t.pause:t.play);
      this.e.status.textContent=loading?t.loading:playing?t.play:t.pause;
      this.e.mode.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===this.mode)));
      const weights=this.weights();
      this.e.fader.forEach((f,i)=>{f.value=String(Math.round(this.mix[i]*100));this.e.solo[i].setAttribute('aria-pressed',String(this.solo[i]));this.e.lane[i].dataset.silent=String(weights[i+1]===0);this.e.lane[i].dataset.zero=String(this.mix[i]===0)});
    }
    applyGains(){
      if(!this.gains||!this.ctx)return;
      const w=this.weights(),t=this.ctx.currentTime;
      this.gains.forEach((g,i)=>{g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(w[i],t,0.006)});
    }
    getCurrentPos(){return this.phase==='playing'&&this.buf?((this.pos+Math.max(0,this.ctx.currentTime-this.startedAt))%this.buf.duration):this.pos}
    async ensureContext(){
      if(!this.ctx||this.ctx.state==='closed'){
        const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Web Audio unavailable');
        try{this.ctx=new AC({sampleRate:48000})}catch{this.ctx=new AC()}
        this.master=this.ctx.createGain();
        this.analyser=this.ctx.createAnalyser();this.analyser.fftSize=1024;
        this.master.connect(this.analyser);this.analyser.connect(this.ctx.destination);
      }
      if(this.ctx.state!=='running')await this.ctx.resume();
    }
    async play(){
      const token=++this.seq,id=this.scene;
      this.e.error.hidden=true;this.phase='loading';this.sync();
      this.abort?.abort();this.abort=new AbortController();
      try{
        await this.ensureContext();
        if(token!==this.seq||!this._connected)return;
        if(!this.buf||this.buf.id!==id){
          const keys=['original',...TRACKS.map(r=>r[0])],ctx=this.ctx,signal=this.abort.signal;
          const bs=await Promise.all(keys.map(async key=>{
            const url=new URL(id+'/'+key+'.flac',this.base);
            const r=await fetch(url,{signal});if(!r.ok)throw Error('HTTP '+r.status);
            return ctx.decodeAudioData(await r.arrayBuffer());
          }));
          if(token!==this.seq||!this._connected)return;
          if(bs.some(b=>b.length!==bs[0].length||b.numberOfChannels!==bs[0].numberOfChannels||b.sampleRate!==bs[0].sampleRate))throw Error('Unaligned stems');
          this.buf={id,bs,duration:bs[0].duration};
        }
        if(token!==this.seq||!this._connected)return;
        this.startNodes();this.phase='playing';this.sync();this.draw();
      }catch(e){
        if(token!==this.seq||!this._connected)return;
        this.stopNodes();this.phase='error';this.e.error.hidden=false;this.e.error.textContent=this.t.error;this.sync();
        console.error('SpectralLiteEmbed:',e.message);
      }
    }
    startNodes(){
      this.stopNodes();
      const ctx=this.ctx,w=this.weights(),when=ctx.currentTime+0.035;this.startedAt=when;
      this.pos%=this.buf.duration;
      this.gains=this.buf.bs.map((b,i)=>{const g=ctx.createGain();g.gain.value=w[i];g.connect(this.master);return g});
      this.sources=this.buf.bs.map((b,i)=>{const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(this.gains[i]);s.start(when,this.pos);return s});
    }
    stopNodes(){
      for(const s of this.sources){try{s.stop();s.disconnect()}catch{}}
      for(const g of this.gains||[]){try{g.disconnect()}catch{}}
      this.sources=[];this.gains=null;
    }
    pause(){
      this.pos=this.getCurrentPos();this.seq++;this.abort?.abort();this.stopNodes();this.phase='paused';this.sync();cancelAnimationFrame(this.raf);
    }
    changeScene(id){
      if(id===this.scene||!SCENES.some(s=>s[0]===id))return;
      const resume=this.phase==='playing'||this.phase==='loading';
      this.pause();this.scene=id;this.pos=0;this.buf=null;this.drawPos(0);
      if(resume)this.play();else{this.phase='idle';this.sync()}
    }
    drawPos(q){this.e.barFill.style.transform='scaleX('+q+')';this.e.bar.setAttribute('aria-valuenow',String(Math.round(q*100)))}
    draw(){
      cancelAnimationFrame(this.raf);
      if(this.phase!=='playing'||!this.buf)return;
      this.drawPos(this.getCurrentPos()/this.buf.duration);
      this.raf=requestAnimationFrame(()=>this.draw());
    }
    // Local QA: read-only state, actual decoded audio and analyser level; no mutation/telemetry.
    diagnostics(){
      const peak=this.analyser?(()=>{const a=new Float32Array(this.analyser.fftSize);this.analyser.getFloatTimeDomainData(a);return a.reduce((p,x)=>Math.max(p,Math.abs(x)),0)})():0;
      return {scene:this.scene,phase:this.phase,mode:this.mode,context:this.ctx?.state||null,sources:this.sources.length,position:this.getCurrentPos(),duration:this.buf?.duration||0,weights:this.weights(),gains:(this.gains||[]).map(g=>g.gain.value),frames:this.buf?.bs.map(b=>b.length)||[],peak};
    }
  }
  if(!customElements.get('spectral-lite-mixer'))customElements.define('spectral-lite-mixer',SpectralLiteEmbed);
})();
