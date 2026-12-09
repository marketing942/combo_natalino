/* =========================================================
   CPPEM · Oferta Natalina · Plano de Combate
   CTA do card → checkout direto, sem formulário.
   Mesma lógica de origem/UTM do comboPMPE.
   ========================================================= */

/* ---------- Checkout por prova × variação ----------
   Um produto só (Plano de Combate Operacional) em 3 variações, que mudam
   apenas o número de correções individuais de redação (0, 3 ou 5).
   ⚠ Slugs PROVISÓRIOS: confirmar com o checkout antes de subir.
   Se o checkout tiver um link só por variação (e separar PM/PC lá dentro),
   basta repetir a mesma URL nas duas provas: o parâmetro `corporacao`
   sempre vai junto. */
const CHECKOUT = {
  pmpe: {
    sem_redacao: "https://checkout.cppem.com.br/pay/natal-plano-operacional-pmpe",
    redacao_3:   "https://checkout.cppem.com.br/pay/natal-plano-operacional-3-redacoes-pmpe",
    redacao_5:   "https://checkout.cppem.com.br/pay/natal-plano-operacional-5-redacoes-pmpe"
  },
  pcpe: {
    sem_redacao: "https://checkout.cppem.com.br/pay/natal-plano-operacional-pcpe",
    redacao_3:   "https://checkout.cppem.com.br/pay/natal-plano-operacional-3-redacoes-pcpe",
    redacao_5:   "https://checkout.cppem.com.br/pay/natal-plano-operacional-5-redacoes-pcpe"
  }
};

const PLANOS = {
  sem_redacao: { valor: 597 },
  redacao_3:   { valor: 797 },
  redacao_5:   { valor: 997 }
};

const CORP_NOME = { pmpe: "PMPE", pcpe: "PCPE" };

/* Fim da oferta: 25/12/2026 23:59:59, horário de Recife. */
const DEADLINE = new Date("2026-12-25T23:59:59-03:00").getTime();

const UTM_FALLBACK = {
  utm_source:   "site",
  utm_medium:   "organico",
  utm_campaign: "oferta_natal",
  utm_content:  "cppem",
  utm_term:     "lp_natal"
};

const PASSTHROUGH = [
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
  "fbclid", "gclid", "ttclid", "sck", "src", "xcod", "ref"
];

/* Tempo para as tags do GTM dispararem antes de sair da página. */
const REDIRECT_DELAY_MS = 600;

/* =========================================================
   Utilitários
   ========================================================= */
const Store = {
  get(k)    { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); }    catch (e) {} }
};

function track(event, data) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(Object.assign({ event: event }, data || {}));
}

function getCookie(name) {
  const m = document.cookie.match(new RegExp("(^|;\\s*)" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[2]) : "";
}

function visitorId() {
  const KEY = "cppem_visitor_id";
  let id = Store.get(KEY);
  if (!id) {
    id = (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : "v-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    Store.set(KEY, id);
  }
  return id;
}

/* Origem gravada na primeira visita: quem volta sem UTM não vira "direto". */
const Origem = {
  KEY: "cppem_origem_natal",
  capturar() {
    const url = new URLSearchParams(window.location.search);
    const atual = {};
    PASSTHROUGH.forEach((k) => { const v = url.get(k); if (v) atual[k] = v; });

    if (Object.keys(atual).length) {
      Store.set(this.KEY, JSON.stringify(atual));
      return atual;
    }
    try {
      const salvo = JSON.parse(Store.get(this.KEY) || "{}");
      if (Object.keys(salvo).length) return salvo;
    } catch (e) {}
    return Object.assign({}, UTM_FALLBACK);
  }
};

function checkoutURL(corp, plano) {
  const url = new URL(CHECKOUT[corp][plano]);
  const origem = Origem.capturar();
  const id = visitorId();

  Object.keys(origem).forEach((k) => url.searchParams.set(k, origem[k]));
  url.searchParams.set("corporacao", corp);
  if (!url.searchParams.get("sck")) url.searchParams.set("sck", id);
  url.searchParams.set("external_id", id);

  const fbp = getCookie("_fbp");
  const fbc = getCookie("_fbc");
  if (fbp) url.searchParams.set("fbp", fbp);
  if (fbc) url.searchParams.set("fbc", fbc);

  return url.toString();
}

/* =========================================================
   Prova escolhida (PMPE / PCPE)
   Vem da URL (?corp=pmpe — útil em anúncio segmentado), da escolha
   anterior, ou fica vazia até a pessoa escolher.
   ========================================================= */
const CORP_KEY = "cppem_natal_corp";
let corp = null;

function setCorp(c, origem) {
  if (!CORP_NOME[c]) return;
  corp = c;
  Store.set(CORP_KEY, c);
  document.body.dataset.corp = c;
  document.querySelectorAll("[data-corp]").forEach((b) => {
    if (b.classList.contains("corp__opt")) b.setAttribute("aria-checked", String(b.dataset.corp === c));
  });
  document.querySelectorAll("[data-corp-label]").forEach((el) => { el.textContent = "para a " + CORP_NOME[c]; });
  document.querySelector(".corp")?.classList.remove("is-nudge");
  if (origem) track("escolher_corporacao", { corporacao: c, origem: origem });
}

(function initCorp() {
  const q = new URLSearchParams(location.search);
  const daUrl = (q.get("corp") || q.get("c") || "").toLowerCase();
  const c = CORP_NOME[daUrl] ? daUrl : Store.get(CORP_KEY);
  if (CORP_NOME[c]) setCorp(c);
})();

document.querySelectorAll(".corp__opt").forEach((b) => {
  b.addEventListener("click", () => setCorp(b.dataset.corp, "seletor"));
});

/* Botões do hero: escolhem a prova e levam aos planos */
document.querySelectorAll("[data-pick-corp]").forEach((b) => {
  b.addEventListener("click", () => {
    setCorp(b.dataset.pickCorp, "hero");
    document.querySelector("#planos").scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

/* ---------- modal: comprar sem ter escolhido a prova ---------- */
const pick = document.querySelector("[data-pick]");
let pickPendente = null;

function abrirPick(btn) {
  pickPendente = btn;
  pick.hidden = false;
  document.body.style.overflow = "hidden";
  pick.querySelector("[data-pick-go]").focus();
  track("abrir_escolha_corporacao", { plano: btn.dataset.plano });
}
function fecharPick() {
  pick.hidden = true;
  document.body.style.overflow = "";
  if (pickPendente) pickPendente.focus();
  pickPendente = null;
}
pick.querySelectorAll("[data-pick-close]").forEach((el) => el.addEventListener("click", fecharPick));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pick.hidden) fecharPick(); });
pick.querySelectorAll("[data-pick-go]").forEach((b) => {
  b.addEventListener("click", () => {
    const btn = pickPendente;
    setCorp(b.dataset.pickGo, "modal");
    pick.hidden = true;
    document.body.style.overflow = "";
    pickPendente = null;
    if (btn) irParaCheckout(btn);
  });
});

/* =========================================================
   CTAs → checkout
   ========================================================= */
let indoParaCheckout = false;

function irParaCheckout(btn) {
  const plano = btn.dataset.plano;
  if (indoParaCheckout || !PLANOS[plano]) return;
  if (!corp) { abrirPick(btn); return; }
  indoParaCheckout = true;

  const destino = checkoutURL(corp, plano);

  track("iniciar_checkout", {
    valor: PLANOS[plano].valor,
    moeda: "BRL",
    produto: "natal_plano_operacional_" + plano + "_" + corp,
    plano: plano,
    corporacao: corp,
    cta: btn.dataset.cta || "desconhecido"
  });

  btn.dataset.label = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = "Abrindo checkout...";

  setTimeout(() => { window.location.href = destino; }, REDIRECT_DELAY_MS);

  // rede lenta ou navegação bloqueada não podem deixar o botão morto
  setTimeout(() => {
    btn.disabled = false;
    btn.innerHTML = btn.dataset.label;
    indoParaCheckout = false;
  }, REDIRECT_DELAY_MS + 6000);
}

document.querySelectorAll("[data-checkout]").forEach((btn) => {
  btn.dataset.label = btn.innerHTML;
  btn.addEventListener("click", (e) => { e.preventDefault(); irParaCheckout(btn); });
});

/* Voltar pelo histórico (bfcache) não pode trazer botão travado. */
window.addEventListener("pageshow", () => {
  indoParaCheckout = false;
  document.querySelectorAll("[data-checkout]").forEach((btn) => {
    btn.disabled = false;
    if (btn.dataset.label) btn.innerHTML = btn.dataset.label;
  });
});

/* Scroll suave até os planos + evento de intenção */
document.querySelectorAll("[data-scroll]").forEach((a) => {
  a.addEventListener("click", (e) => {
    const alvo = document.querySelector(a.getAttribute("href"));
    if (!alvo) return;
    e.preventDefault();
    alvo.scrollIntoView({ behavior: "smooth", block: "start" });
    track("ver_planos", { origem: a.closest("section, .sticky")?.className.split(" ")[0] || "?" });
  });
});

/* =========================================================
   Contagem regressiva (real, fixa no dia 25 — não reinicia)
   ========================================================= */
const pad = (n) => String(n).padStart(2, "0");
const cdBox = document.querySelector("[data-countdown]");
const cdInline = document.querySelectorAll("[data-countdown-inline]");

function tick() {
  const diff = DEADLINE - Date.now();

  if (diff <= 0) {
    if (cdBox) {
      cdBox.classList.add("is-over");
      cdBox.querySelector(".countdown__label").textContent = "Oferta Natalina encerrada";
      cdBox.querySelectorAll("[data-cd]").forEach((el) => { el.textContent = "00"; });
    }
    cdInline.forEach((el) => { el.textContent = "encerrada"; });
    return false;
  }

  const d = Math.floor(diff / 864e5);
  const h = Math.floor(diff / 36e5) % 24;
  const m = Math.floor(diff / 6e4) % 60;
  const s = Math.floor(diff / 1e3) % 60;

  if (cdBox) {
    cdBox.querySelector('[data-cd="d"]').textContent = pad(d);
    cdBox.querySelector('[data-cd="h"]').textContent = pad(h);
    cdBox.querySelector('[data-cd="m"]').textContent = pad(m);
    cdBox.querySelector('[data-cd="s"]').textContent = pad(s);
  }

  const curto = d > 0
    ? `termina em ${d}d ${pad(h)}h ${pad(m)}m`
    : `últimas horas: ${pad(h)}:${pad(m)}:${pad(s)}`;
  cdInline.forEach((el) => { el.textContent = curto; });
  return true;
}

if (tick()) {
  const timer = setInterval(() => { if (!tick()) clearInterval(timer); }, 1000);
}

/* =========================================================
   Barra fixa: aparece depois do hero, some nos planos
   ========================================================= */
const sticky = document.querySelector("[data-sticky]");
const hero = document.querySelector(".hero");
const planos = document.querySelector("#planos");

if (sticky && hero && planos && "IntersectionObserver" in window) {
  let heroVisivel = true, planosVisivel = false;
  const update = () => sticky.classList.toggle("is-visible", !heroVisivel && !planosVisivel);
  new IntersectionObserver(([e]) => { heroVisivel = e.isIntersecting; update(); }).observe(hero);
  new IntersectionObserver(([e]) => { planosVisivel = e.isIntersecting; update(); }, { threshold: .15 }).observe(planos);
}

/* =========================================================
   Reveal ao rolar
   ========================================================= */
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { threshold: .12 });
  document.querySelectorAll(".feat, .card, .dor, .mentor, .ultima__box, .kit").forEach((el) => {
    el.classList.add("reveal");
    io.observe(el);
  });
}

/* =========================================================
   Neve — leve, poucas partículas, pausa com a aba oculta
   ========================================================= */
(function snow() {
  const canvas = document.getElementById("snow");
  if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = canvas.getContext("2d");
  let w, h, flakes, raf;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, w / 14));
    flakes = Array.from({ length: n }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2 + .6,
      vy: Math.random() * .6 + .3,
      vx: Math.random() * .4 - .2,
      o: Math.random() * .5 + .25,
      p: Math.random() * Math.PI * 2
    }));
  }

  function frame() {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.p += .01;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.p) * .3;
      if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
      if (f.x > w + 4) f.x = -4;
      if (f.x < -4) f.x = w + 4;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${f.o})`;
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }

  resize();
  frame();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(raf); else frame();
  });
})();

/* =========================================================
   Abertura animada
   ~3s na primeira visita da sessão; recarregar não repete.
   O <head> já decidiu (classe intro-on) para não piscar a página.
   ========================================================= */
(function intro() {
  const root = document.documentElement;
  const el = document.getElementById("intro");
  const pronto = () => document.body.classList.add("is-ready");

  if (!el || !root.classList.contains("intro-on")) { pronto(); return; }

  // faíscas da explosão
  const burst = el.querySelector("[data-burst]");
  const cores = ["#F3D98C", "#D4A84B", "#ffffff", "#E11733"];
  for (let i = 0; i < 22; i++) {
    const s = document.createElement("i");
    s.style.setProperty("--a", (i / 22) * 360 + (Math.random() * 10 - 5) + "deg");
    s.style.setProperty("--dist", 120 + Math.random() * 180 + "px");
    s.style.setProperty("--s", 3 + Math.random() * 5 + "px");
    s.style.setProperty("--c", cores[i % cores.length]);
    burst.appendChild(s);
  }

  let fechou = false;
  function sair() {
    if (fechou) return;
    fechou = true;
    try { sessionStorage.setItem("cppem_natal_intro", "1"); } catch (e) {}
    el.classList.add("is-leaving");
    setTimeout(pronto, 250);               // o hero começa a entrar enquanto a cortina abre
    setTimeout(() => {
      root.classList.remove("intro-on");
      el.remove();
    }, 950);
  }

  const timer = setTimeout(sair, 2900);
  el.querySelector("[data-intro-skip]").addEventListener("click", () => { clearTimeout(timer); sair(); });
  el.addEventListener("click", (e) => { if (e.target === el || e.target.closest(".intro__stage")) { clearTimeout(timer); sair(); } });
})();

document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

/* Diagnóstico no console: checkoutURL("pmpe", "redacao_3") */
window.checkoutURL = checkoutURL;
Origem.capturar();
