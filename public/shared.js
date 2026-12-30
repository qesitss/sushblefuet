:root{
  --bg:#0E0E0C; --panel:#151513; --panel2:#1C1C19; --line:#2A2A26; --line-strong:#3A3A33;
  --text:#E8E6DF; --muted:#9A978C; --dim:#5F5D55; --gold:#D9A521; --gold2:#F2C94C;
  --red:#C8402F; --green:#5A8F4A; --paper:#E8E6DF; --ink:#141412;
}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;overflow-x:hidden;overflow-y:auto}
body{background:var(--bg);color:var(--text);font-family:'Courier New',Consolas,'Liberation Mono',monospace;font-size:15px;line-height:1.4;-webkit-font-smoothing:antialiased;touch-action:manipulation}
.display{font-weight:700;letter-spacing:.06em;text-transform:uppercase}
button{font:inherit;color:inherit;background:none;border:none;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none}
img{display:block}
input{font:inherit;color:var(--text);background:var(--panel);border:1px solid var(--line-strong);padding:14px;width:100%;outline:none;text-transform:uppercase;letter-spacing:.05em}
input:focus{border-color:var(--gold);background:var(--panel2)}
input::placeholder{color:var(--dim);text-transform:none;letter-spacing:0}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:52px;padding:12px 16px;background:var(--panel);border:1px solid var(--line-strong);color:var(--text);font-weight:700;font-size:14px;letter-spacing:.1em;text-transform:uppercase;transition:background-color .15s ease,border-color .15s ease,color .15s ease,transform .12s ease}
.btn:active{background:var(--panel2);transform:scale(.97)}
.btn:disabled{opacity:.35;pointer-events:none}
.btn-gold{background:var(--gold);border-color:var(--gold);color:var(--ink)}
.btn-gold:active{background:var(--gold2)}
.btn-red{border-color:var(--red);color:var(--red)}
.btn-ghost{background:transparent;border-color:var(--line)}
.pill{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;font-size:11px;font-weight:700;background:var(--panel);border:1px solid var(--line-strong);color:var(--muted);letter-spacing:.08em;text-transform:uppercase}
.pill-gold{border-color:var(--gold);color:var(--gold2)}
.pill-red{border-color:var(--red);color:var(--red)}
.screen{position:relative;z-index:1;display:none;flex-direction:column;overflow:visible;min-height:100dvh}
.screen.on{display:flex}
.topbar{position:relative;z-index:5;display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line)}
.logo{font-size:14px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
.logo b{color:var(--gold2)}
.iconbtn{width:40px;height:40px;background:var(--panel);border:1px solid var(--line-strong);display:flex;align-items:center;justify-content:center;font-size:16px;flex:none;transition:background-color .15s ease,transform .12s ease}
.iconbtn:active{background:var(--panel2);transform:scale(.94)}
.dot{width:8px;height:8px;background:var(--green);flex:none}
.dot.off{background:var(--red)}
.scroll{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--line-strong) transparent}
::-webkit-scrollbar{width:6px;height:6px}
::-webkit-scrollbar-thumb{background:var(--line-strong)}
::-webkit-scrollbar-track{background:transparent}
@keyframes fadeup{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.fadeup{animation:fadeup .3s cubic-bezier(.2,.8,.2,1) both}
@keyframes pop{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}
.pop{animation:pop .25s cubic-bezier(.2,.8,.2,1) both}
@keyframes slam{0%{opacity:0;transform:scale(1.3)}60%{opacity:1;transform:scale(.98)}100%{transform:scale(1)}}
.slam{animation:slam .45s cubic-bezier(.2,.9,.3,1.15) both}
@keyframes phaseIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.phase-in{animation:phaseIn .35s cubic-bezier(.2,.8,.2,1) both}
@keyframes cardIn{from{opacity:0;transform:translateY(20px) scale(.92)}to{opacity:1;transform:none}}
.card-in{animation:cardIn .3s cubic-bezier(.2,.8,.2,1) both}
@keyframes pulseGold{0%,100%{border-color:var(--gold)}50%{border-color:var(--gold2)}}
.pulse-gold{animation:pulseGold 1.2s ease-in-out infinite}
.evcard{border:1px solid var(--line-strong);background:var(--panel);overflow:hidden;transition:border-color .15s ease}
.evcard img{width:100%;aspect-ratio:16/9;object-fit:cover;border-bottom:1px solid var(--line-strong);background:var(--panel2)}
.evcard .t{padding:12px 14px;display:flex;flex-direction:column;gap:6px}
.evcard .nm{font-weight:700;font-size:16px;letter-spacing:.08em;text-transform:uppercase;color:var(--gold2)}
.evcard .ds{color:var(--muted);font-size:12px;line-height:1.5}
.ev-text{border:1px solid var(--line-strong);background:var(--panel);padding:12px 14px;display:flex;flex-direction:column;gap:6px}
.ev-text .nm{font-weight:700;font-size:16px;letter-spacing:.08em;text-transform:uppercase;color:var(--gold2)}
.ev-text .ds{color:var(--muted);font-size:12px;line-height:1.5}
.ev-bg{position:fixed;inset:0;z-index:0;background-size:cover;background-position:center;background-repeat:no-repeat;transition:opacity .4s ease;animation:bgIn .6s ease both}
@keyframes bgIn{from{opacity:0;transform:scale(1.06)}to{opacity:1;transform:scale(1)}}
.ev-bg::after{content:'';position:absolute;inset:0;background:var(--bg);opacity:.72;pointer-events:none}
.ev-bg.shift{animation:bgShift 18s ease-in-out infinite alternate}
@keyframes bgShift{from{transform:scale(1.04) translate(0,0)}to{transform:scale(1.08) translate(-1.5%,-1.5%)}}
#scr-game{background:transparent}
#scr-game .wrap{position:relative;z-index:2}
.itemcard{border:1px solid var(--line-strong);background:var(--paper);overflow:hidden;cursor:pointer;outline:2px solid transparent;transition:transform .15s ease,outline-color .15s ease,box-shadow .15s ease}
.itemcard img{width:100%;aspect-ratio:1;object-fit:contain;padding:10%;background:var(--paper)}
.itemcard .nm{padding:6px 4px 8px;font-size:10px;font-weight:700;text-align:center;color:var(--ink);line-height:1.2;border-top:1px solid var(--line-strong)}
.itemcard:active{transform:scale(.96)}
.itemcard.sel{outline-color:var(--gold);transform:translateY(-3px);box-shadow:0 4px 0 0 var(--gold)}
.itemcard.sel-red{outline-color:var(--red);transform:translateY(-3px);box-shadow:0 4px 0 0 var(--red)}
.itemcard.locked{cursor:default}
.itemcard.sab{outline-color:var(--red);background:#E8D9D5}
.slot{border:1px dashed var(--line-strong);background:var(--panel);display:flex;align-items:center;justify-content:center;color:var(--dim);font-weight:700;font-size:20px;overflow:hidden;position:relative;transition:border-color .2s ease}
.slot.filled{border-style:solid;border-color:var(--gold);background:var(--paper)}
.slot.filled img{width:100%;height:100%;object-fit:contain;padding:8%;background:var(--paper)}
.slot .nm{position:absolute;bottom:0;left:0;right:0;padding:5px;font-size:10px;font-weight:700;text-align:center;background:var(--ink);color:var(--text)}
.rolebox{border:1px solid var(--line-strong);background:var(--panel);padding:12px 14px;display:flex;flex-direction:column;gap:6px;transition:border-color .2s ease}
.rolebox .rl{font-weight:700;font-size:14px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold2)}
.rolebox .rl.sab{color:var(--red)}
.rolebox .gl{color:var(--muted);font-size:12px;line-height:1.5}
.sect{color:var(--dim);font-size:10px;font-weight:700;letter-spacing:.2em;text-transform:uppercase}
.banner{padding:14px 18px;text-align:center;font-weight:700;letter-spacing:.1em;text-transform:uppercase;border:1px solid}
.banner-green{border-color:var(--green);color:var(--green);background:#1A2416}
.banner-red{border-color:var(--red);color:var(--red);background:#241614}
.rules-veil{position:fixed;inset:0;z-index:70;background:var(--bg);display:none;align-items:center;justify-content:center;padding:16px}
.rules-veil.on{display:flex}
.rules-card{width:min(640px,94vw);max-height:88vh;background:var(--panel);border:1px solid var(--line-strong);padding:20px;display:flex;flex-direction:column;gap:14px}
.rules-card ul{list-style:none}
.rules-card li{margin:0 0 10px;padding-left:20px;position:relative;font-size:13px;line-height:1.6}
.rules-card li::before{content:'▸';position:absolute;left:0;top:0;color:var(--gold)}
.rules-card b.g{color:var(--gold2)}
.toast-wrap{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:100;display:flex;flex-direction:column;gap:8px;width:min(92vw,400px);pointer-events:none}
.toast{background:var(--panel2);border:1px solid var(--line-strong);border-left:3px solid var(--gold);padding:11px 14px;font-weight:700;font-size:12px;letter-spacing:.05em;animation:fadeup .25s both;pointer-events:auto}
.toast.ok{border-left-color:var(--green)}
.bigcode{display:flex;gap:6px;justify-content:center}
.bigcode span{display:flex;align-items:center;justify-content:center;width:clamp(48px,8vw,88px);aspect-ratio:.9;background:var(--panel);border:1px solid var(--gold);font-size:clamp(28px,4.5vw,52px);font-weight:700;color:var(--gold2);transition:transform .15s ease}
.row{display:flex;align-items:center;gap:10px;width:100%;background:var(--panel);border:1px solid var(--line-strong);padding:11px 12px;font-weight:700;font-size:14px;text-align:left;transition:background-color .15s ease,transform .12s ease}
.row:active{background:var(--panel2);transform:scale(.98)}
.av{width:32px;height:32px;flex:none;display:flex;align-items:center;justify-content:center;background:var(--panel2);border:1px solid var(--line-strong);color:var(--gold2);font-weight:700;font-size:14px}
.tag{font-size:10px;font-weight:700;color:var(--dim);letter-spacing:.1em;text-transform:uppercase}
.tag.host{color:var(--gold2)}
.muted{color:var(--muted)}
.tiny{font-size:11px}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
