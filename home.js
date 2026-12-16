"use strict";

const copy = {
  en: {
    nav: "Project", language: "Language", bio: "I’m Aarick, and I lead an innovation lab. I share what I’ve learned from coding with AI and integrating it into everyday business workflows.",
    eyebrow: "Featured project", about: "How far does a coding subscription go? I estimate five-hour and weekly limits from my own usage and compare what the same work would cost through an API.",
    open: "Explore the index", source: "Source code", chart: "API cost equivalent", five: "5 hours", week: "Week",
    note: "Personal estimates in USD", top: "Back to top",
    theme: "Toggle color theme", light: "Light", dark: "Dark"
  },
  de: {
    nav: "Projekt", language: "Sprache", bio: "Ich bin Aarick und leite ein Innovationslabor. Hier zeige ich, wie ich mit KI programmiere und was sich beim Einsatz von KI im Unternehmen bewährt hat.",
    eyebrow: "Im Fokus", about: "Wie weit komme ich mit einem KI-Abo? Anhand meiner eigenen Nutzung schätze ich die Limits für fünf Stunden und für eine Woche. Dann rechne ich aus, was dieselbe Arbeit über die API kosten würde.",
    open: "Zum Index", source: "Quellcode", chart: "API-Gegenwert", five: "5 Std.", week: "Woche",
    note: "Persönliche Schätzung in USD", top: "Nach oben",
    theme: "Farbschema wechseln", light: "Hell", dark: "Dunkel"
  },
  zh: {
    nav: "项目", language: "语言", bio: "我是 Aarick，负责一个创新实验室，这里分享我用 AI 编程和 AI 企业落地的实战与心得。",
    eyebrow: "精选项目", about: "一份 AI 编程订阅到底能用多久？我根据自己的使用记录，估算各套餐的五小时和每周额度，再算算同样的工作用 API 要花多少钱。",
    open: "查看完整指数", source: "查看源码", chart: "等值 API 费用", five: "五小时", week: "一周",
    note: "个人估算，单位为美元", top: "回到顶部",
    theme: "切换配色", light: "浅色", dark: "深色"
  }
};
const labels = {claude: "Claude Team", codex: "Codex Plus", codex_business: "Codex Business", antigravity: "Antigravity"};
// Offline fallback from the public index. On the web, load current aggregates from the same origin.
let snapshot = {
  date: "2026-12-15",
  plans: [
    {id: "claude", full5hApiUsd: 40.3, weeklyApiUsd: 247.4},
    {id: "codex", full5hApiUsd: 18.5, weeklyApiUsd: 118.4},
    {id: "codex_business", full5hApiUsd: 16.8, weeklyApiUsd: 107.6},
    {id: "antigravity", full5hApiUsd: 29.5, weeklyApiUsd: 114.8}
  ]
};
let period = "weeklyApiUsd";
// English is the default. Only ?lang= or a saved choice overrides it; the browser locale is ignored.
let language = "en";
const themeKey = "cpt-theme"; // Shared with the Coding Plan Value Index, which is served from the same origin.
const themeButton = document.getElementById("theme-toggle");
const url = new URL(location.href);
const indexPath = url.protocol === "file:" ? "../coding-plan-tracker/index.html" : "/coding-plan-tracker/";

function draw() {
  const max = Math.max(...snapshot.plans.map(plan => plan[period]));
  const usd = new Intl.NumberFormat(language, {style: "currency", currency: "USD", minimumFractionDigits: 1, maximumFractionDigits: 1});
  const rows = snapshot.plans.map(plan => {
    const row = document.createElement("div");
    row.className = "row";
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.setProperty("--value", (100 * plan[period] / max) + "%");
    const cost = document.createElement("b");
    cost.textContent = usd.format(plan[period]);
    row.append(labels[plan.id] || plan.id, bar, cost);
    return row;
  });
  document.getElementById("rows").replaceChildren(...rows);
  const date = document.querySelector("time");
  date.dateTime = snapshot.date;
  date.textContent = new Intl.DateTimeFormat(language, {dateStyle: "medium", timeZone: "UTC"}).format(new Date(snapshot.date));
  document.querySelectorAll("[data-period]").forEach(b => b.setAttribute("aria-pressed", b.dataset.period === period));
  document.querySelector("figure").hidden = false;
}

function syncTheme() {
  const dark = document.documentElement.dataset.theme === "dark";
  themeButton.setAttribute("aria-pressed", dark);
  themeButton.setAttribute("aria-label", copy[language].theme);
  themeButton.title = copy[language][dark ? "light" : "dark"];
}

function localize(code) {
  language = Object.hasOwn(copy, code) ? code : "en";
  const words = copy[language];
  document.documentElement.lang = language === "zh" ? "zh-CN" : language;
  document.querySelector("[name=description]").content = words.bio;
  document.querySelector(".languages").setAttribute("aria-label", words.language);
  document.querySelectorAll("[data-copy]").forEach(el => { el.textContent = words[el.dataset.copy]; });
  document.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === language));
  document.querySelector("#open").href = indexPath + "?lang=" + language + "#quota";
  syncTheme();
  draw();
}

let saved;
try { saved = localStorage.getItem("aarick-lang"); } catch {}
localize(url.searchParams.get("lang")?.split("-")[0] || saved);
document.querySelectorAll("[data-lang]").forEach(button => button.addEventListener("click", () => {
  localize(button.dataset.lang);
  try { localStorage.setItem("aarick-lang", language); } catch {}
  const here = new URL(location.href);
  here.searchParams.set("lang", language);
  try { history.replaceState(null, "", here); } catch {}
}));
themeButton.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(themeKey, next); } catch {}
  syncTheme();
});
document.querySelectorAll("[data-period]").forEach(button => button.addEventListener("click", () => {
  period = button.dataset.period;
  draw();
}));

if (url.protocol === "https:" || url.protocol === "http:") {
  fetch(indexPath + "data/latest.json")
    .then(response => response.json())
    .then(data => {
      const plans = data.plans.map(p => ({id: p.id, ...p.metrics.observed}));
      if (!plans.length || !plans.every(p => [p.weeklyApiUsd, p.full5hApiUsd].every(v => Number.isFinite(v) && v > 0))) return;
      if (!Number.isFinite(Date.parse(data.generatedAt))) return;
      snapshot = {date: data.generatedAt.slice(0, 10), plans};
      draw();
    })
    .catch(() => { /* Keep the dated offline snapshot. */ });
}
