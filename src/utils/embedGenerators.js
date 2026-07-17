/**
 * Generadores de HTML auto-contenido para los widgets (plantilla genérica).
 * El código resultante funciona solo (sin runtime externo), apuntando al
 * backend vía POST /api/embed/:embedKey/message.
 */

/* ── Widget de burbuja: botón flotante + panel de chat inline ──
   Carga logo, bienvenida y WhatsApp en vivo desde bot-info. Incluye:
   logo en el ícono, saludo de bot + botón "Agendar cita", botón WhatsApp,
   fecha/hora al pie de cada mensaje, e insistencia por inactividad. */
export function generateBubbleWidgetHtml({ embedKey, apiUrl, color = '#2f4a6b', avatar = '🤖', name = 'Asistente' }) {
  return `<!-- Widget de ${name} -->
<script>
(function () {
  var API = "${apiUrl}", KEY = "${embedKey}", COLOR = "${color}", NAME = "${name}", AVATAR = "${avatar}";
  var LOGO = "", WHATSAPP = "", WELCOME = "", HAS_APPT = false, open = false, idleTimer = null, nudged = false;
  var vid = localStorage.getItem("panel_vid") || (Date.now() + "-" + Math.random().toString(36).slice(2));
  localStorage.setItem("panel_vid", vid);

  var btn = document.createElement("button");
  btn.style.cssText = "position:fixed;bottom:20px;right:20px;width:62px;height:62px;border-radius:50%;border:none;background:" + COLOR + ";color:#fff;font-size:26px;box-shadow:0 6px 18px rgba(0,0,0,.22);z-index:99999;cursor:pointer;overflow:hidden;display:flex;align-items:center;justify-content:center";
  btn.innerHTML = AVATAR;
  document.body.appendChild(btn);

  var box = document.createElement("div");
  box.style.cssText = "position:fixed;bottom:94px;right:20px;width:min(380px,calc(100vw - 40px));height:min(560px,calc(100dvh - 130px));background:#fff;border-radius:16px;box-shadow:0 8px 32px rgba(0,0,0,.18);z-index:99998;display:none;flex-direction:column;overflow:hidden;font-family:system-ui,sans-serif";
  document.body.appendChild(box);

  // Cargar datos del bot
  fetch(API + "/api/embed/" + KEY).then(function(r){return r.json()}).then(function(j){
    var b = j.bot || {};
    if (b.appearance && b.appearance.color) COLOR = b.appearance.color;
    NAME = b.name || NAME; LOGO = b.logo || ""; WHATSAPP = (b.whatsapp||"").replace(/[^0-9]/g,"");
    WELCOME = b.welcomeMessage || WELCOME; HAS_APPT = !!(b.features && b.features.appointments);
    render();
    if (LOGO) { btn.innerHTML = '<img src="'+LOGO+'" style="width:100%;height:100%;object-fit:cover" />'; }
    btn.style.background = COLOR;
  }).catch(render);

  function render(){
    box.innerHTML =
      '<div style="background:'+COLOR+';color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px">'+
        (LOGO?'<img src="'+LOGO+'" style="width:30px;height:30px;border-radius:8px;object-fit:cover">':'<span style="font-size:22px">'+AVATAR+'</span>')+
        '<div><div style="font-weight:600">'+NAME+'</div><div style="font-size:11px;opacity:.85">● En línea</div></div>'+
      '</div>'+
      '<div id="ix-msgs" style="flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px;background:#f7f8fa"></div>'+
      '<div style="display:flex;border-top:1px solid #eee">'+
        '<input id="ix-in" placeholder="Escribe tu mensaje…" style="flex:1;border:none;padding:12px;outline:none;font-size:14px" />'+
        '<button id="ix-send" style="border:none;background:'+COLOR+';color:#fff;padding:0 16px;cursor:pointer">➤</button>'+
      '</div>';
    box.querySelector("#ix-send").onclick = send;
    box.querySelector("#ix-in").addEventListener("keydown", function(e){ if(e.key==="Enter") send(); });
  }

  function now(){ var d=new Date(); return d.getHours().toString().padStart(2,"0")+":"+d.getMinutes().toString().padStart(2,"0"); }
  function bubble(text, mine){
    var msgs = box.querySelector("#ix-msgs");
    var wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;flex-direction:column;max-width:82%;"+(mine?"align-self:flex-end;align-items:flex-end":"align-self:flex-start;align-items:flex-start");
    var d = document.createElement("div"); d.textContent = text;
    d.style.cssText = "padding:8px 12px;border-radius:12px;font-size:14px;line-height:1.4;"+(mine?"background:"+COLOR+";color:#fff":"background:#fff;border:1px solid #e3e6ea");
    var t = document.createElement("div"); t.textContent = now();
    t.style.cssText = "font-size:10px;color:#8a95a1;margin-top:3px";
    wrap.appendChild(d); wrap.appendChild(t); msgs.appendChild(wrap); msgs.scrollTop = msgs.scrollHeight;
  }
  // Botones de acción rápida (Agendar / WhatsApp)
  function actions(){
    var msgs = box.querySelector("#ix-msgs");
    var row = document.createElement("div"); row.style.cssText="display:flex;flex-direction:column;gap:6px;align-self:flex-start;max-width:82%";
    if (HAS_APPT) {
      var a = document.createElement("button"); a.textContent = "📅 Agendar una cita con ejecutivo de ventas";
      a.style.cssText="border:1px solid "+COLOR+";background:#fff;color:"+COLOR+";border-radius:10px;padding:9px 12px;cursor:pointer;font-size:13px;text-align:left";
      a.onclick=function(){ send("Quiero agendar una cita con un ejecutivo de ventas"); };
      row.appendChild(a);
    }
    if (WHATSAPP) {
      var w = document.createElement("a"); w.textContent = "💬 Escríbenos por WhatsApp"; w.href="https://wa.me/"+WHATSAPP; w.target="_blank";
      w.style.cssText="border:1px solid #25D366;background:#fff;color:#128C4B;border-radius:10px;padding:9px 12px;cursor:pointer;font-size:13px;text-decoration:none";
      row.appendChild(w);
    }
    if (row.children.length) msgs.appendChild(row);
  }
  function resetIdle(){
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(function(){
      if (nudged) return; nudged = true;
      bubble("¿Sigues ahí? Si necesitas ayuda o prefieres hablar con una persona, puedo agendarte una cita.", false);
      actions();
    }, 45000);
  }

  async function send(preset){
    var input = box.querySelector("#ix-in");
    var t = typeof preset === "string" ? preset : input.value.trim(); if (!t) return;
    if (typeof preset !== "string") input.value = "";
    bubble(t, true); nudged = false;
    try {
      var r = await fetch(API + "/api/embed/" + KEY + "/message", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ message:t, visitorId:vid }) });
      var j = await r.json();
      bubble(j.answer || j.message || "…", false);
    } catch (e) { bubble("No pude conectar. Intenta de nuevo.", false); }
    resetIdle();
  }

  btn.onclick = function(){
    open = !open; box.style.display = open ? "flex" : "none";
    var msgs = box.querySelector("#ix-msgs");
    if (open && msgs && !msgs.children.length){
      bubble("👋 Hola, soy el asistente virtual (bot) de " + NAME + ". " + (WELCOME || "¿En qué te puedo orientar?") + " Si prefieres, puedes agendar directamente una cita con un ejecutivo de ventas.", false);
      actions();
      resetIdle();
    }
  };
})();
</script>`;
}

/* ── Chat de pantalla completa: página independiente ── */
export function generateFullChatHtml({ embedKey, apiUrl, color = '#2f4a6b', name = 'Asistente' }) {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name}</title>
<style>
  body{margin:0;font-family:system-ui,sans-serif;background:#f7f8fa;height:100vh;display:flex;flex-direction:column}
  header{background:${color};color:#fff;padding:16px 20px;font-weight:600;font-size:18px}
  #msgs{flex:1;overflow-y:auto;padding:20px;display:flex;flex-direction:column;gap:10px;max-width:760px;width:100%;margin:0 auto;box-sizing:border-box}
  .m{max-width:75%;padding:10px 14px;border-radius:14px;line-height:1.45}
  .me{align-self:flex-end;background:${color};color:#fff}
  .bot{align-self:flex-start;background:#fff;border:1px solid #e3e6ea}
  form{display:flex;gap:8px;padding:16px;max-width:760px;width:100%;margin:0 auto;box-sizing:border-box}
  input{flex:1;padding:12px 14px;border:1px solid #cbd2d9;border-radius:8px;font-size:15px}
  button{border:none;background:${color};color:#fff;padding:0 20px;border-radius:8px;cursor:pointer}
</style></head>
<body>
  <header>${name}</header>
  <div id="msgs"></div>
  <form id="f"><input id="in" placeholder="Escribe tu mensaje…" autocomplete="off"><button>Enviar</button></form>
<script>
  var API="${apiUrl}",KEY="${embedKey}";
  var vid=localStorage.getItem("ix_vid")||(Date.now()+"-"+Math.random().toString(36).slice(2));localStorage.setItem("ix_vid",vid);
  var msgs=document.getElementById("msgs");
  function add(t,mine){var d=document.createElement("div");d.className="m "+(mine?"me":"bot");d.textContent=t;msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;}
  add("¡Hola! ¿En qué puedo ayudarte?",false);
  document.getElementById("f").addEventListener("submit",async function(e){
    e.preventDefault();var i=document.getElementById("in");var t=i.value.trim();if(!t)return;i.value="";add(t,true);
    try{var r=await fetch(API+"/api/embed/"+KEY+"/message",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:t,visitorId:vid})});var j=await r.json();add(j.answer||j.message||"…",false);}catch(_){add("No pude conectar.",false);}
  });
</script>
</body></html>`;
}

/* ── Widget de voz: botón de micrófono (Realtime API vía token efímero) ── */
export function generateVoiceWidgetHtml({ embedKey, apiUrl, color = '#2f4a6b', name = 'Asistente' }) {
  return `<!-- Widget de voz de ${name} -->
<script>
(function () {
  var API = "${apiUrl}", KEY = "${embedKey}", COLOR = "${color}";
  var btn = document.createElement("button");
  btn.textContent = "🎙️";
  btn.style.cssText = "position:fixed;bottom:20px;right:20px;width:60px;height:60px;border-radius:50%;border:none;background:" + COLOR + ";color:#fff;font-size:26px;box-shadow:0 6px 18px rgba(0,0,0,.22);z-index:99999;cursor:pointer";
  document.body.appendChild(btn);
  var pc, stream, active = false;
  btn.onclick = async function () {
    if (active) { if (pc) pc.close(); if (stream) stream.getTracks().forEach(function(t){t.stop()}); active = false; btn.style.opacity = 1; return; }
    try {
      var tr = await fetch(API + "/api/embed/" + KEY + "/realtime-token");
      var tj = await tr.json();
      if (!tj.success) { alert(tj.message || "Voz no disponible"); return; }
      var token = tj.data.token, model = tj.data.model;
      pc = new RTCPeerConnection();
      var audio = document.createElement("audio"); audio.autoplay = true;
      pc.ontrack = function (e) { audio.srcObject = e.streams[0]; };
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(function (t) { pc.addTrack(t, stream); });
      var offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      var sdp = await fetch("https://api.openai.com/v1/realtime?model=" + model, {
        method: "POST", body: offer.sdp, headers: { Authorization: "Bearer " + token, "Content-Type": "application/sdp" }
      });
      await pc.setRemoteDescription({ type: "answer", sdp: await sdp.text() });
      active = true; btn.style.opacity = 0.6;
    } catch (e) { alert("No se pudo iniciar la llamada de voz."); }
  };
})();
</script>`;
}
