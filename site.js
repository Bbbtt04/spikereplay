"use strict";

const $ = selector => document.querySelector(selector);

const menu = $(".menu");
function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
}
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});

const guide = $("#guide");
let guideTrigger;
document.querySelectorAll("[data-guide]").forEach(link => {
  link.addEventListener("click", e => {
    if (typeof guide.showModal !== "function" || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    guideTrigger = link;
    guide.showModal();
  });
});
guide.addEventListener("close", () => {
  if (guideTrigger && !guideTrigger.offsetWidth && menu.offsetWidth) menu.focus();
});
guide.querySelector(".close").addEventListener("click", () => guide.close());
guide.addEventListener("click", e => {
  if (e.target !== guide) return;
  const r = guide.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) guide.close();
});

const options = Array.from(document.querySelectorAll(".feature button"));
const shots = Array.from($(".photo").children);
options.forEach((button, index) => {
  button.addEventListener("click", () => {
    const expanded = button.getAttribute("aria-expanded") === "true";
    options.forEach((other, i) => {
      const active = i === index && !expanded;
      other.setAttribute("aria-expanded", String(active));
      document.getElementById(other.getAttribute("aria-controls")).hidden = !active;
      shots[i].hidden = i !== index;
    });
  });
});

// 45 segments, one per second. The inner marks are calibrated independently.
function point(degrees, radius) {
  const radians = (degrees - 90) * Math.PI / 180;
  return [240 + Math.cos(radians) * radius, 240 + Math.sin(radians) * radius]
    .map(n => n.toFixed(3)).join(" ");
}
let tickPath = "";
for (let i = 0; i < 60; i++) {
  if (i % 15 === 0) continue;
  tickPath += "M" + point(i * 6, i % 5 ? 176 : 169) + " L" + point(i * 6, 183);
}
$("#ticks").setAttribute("d", tickPath);
const arc = (i, t) => "M" + point(i * 8 + 0.65, 201) + " A201 201 0 0 1 " + point(i * 8 + 0.65 + t * 6.7, 201);
const segments = Array.from({length:45}, (_, i) => {
  const path = document.createElementNS("http://www.w3.org/2000/svg","path");
  path.setAttribute("d",arc(i,1));
  $("#segments").append(path);
  return path;
});

const play = $(".demo");
const playIcon = $("#action-icon").getAttribute("d");
const label = $(".state");
const digits = $("#value");
const timer = $("#timer");
const hand = $("#hand");
const duration = 45000;
let remaining = duration;
let deadline = 0;
let running = false;
let wake = 0;

function draw(ms) {
  const tenths = Math.max(0, Math.ceil(ms / 100));
  const seconds = tenths / 10;
  // Keep the decimal point fixed even when narrower numerals (like 1) appear.
  const value = seconds.toFixed(1).padStart(4, "0");
  for (let i = 0; i < value.length; i++) {
    const cell = digits.children[i];
    if (cell.textContent !== value[i]) cell.textContent = value[i];
  }
  timer.classList.toggle("urgent", tenths <= 100);
  hand.style.transform = "rotate(" + seconds * 8 + "deg)";
  segments.forEach((segment, i) => {
    const amount = Math.min(1, Math.max(0, seconds - i));
    const stroke = amount ? arc(i,amount) : "";
    if (stroke !== segment.getAttribute("d")) segment.setAttribute("d",stroke);
  });
}
function controls() {
  play.querySelector("span").textContent = running ? "暂停演示" : remaining === 0 ? "重新演示" : "继续演示";
  $("#action-icon").setAttribute("d", running ? "M5 3h5v18H5z M14 3h5v18h-5z" : playIcon);
  label.textContent = running ? "演示中" : remaining === 0 ? "演示结束" : "已暂停";
}
function tick() {
  remaining = Math.max(0,deadline - performance.now());
  draw(remaining);
  if (remaining <= 0) {
    running = false;
    controls();
  } else {
    wake = window.setTimeout(tick, (remaining % 100 || 100) + 1);
  }
}
play.addEventListener("click", () => {
  clearTimeout(wake);
  if (running) {
    remaining = Math.max(0, deadline - performance.now());
    running = false;
    draw(remaining);
  } else {
    running = true;
    deadline = performance.now() + (remaining || duration);
    tick();
  }
  controls();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && running) {
    clearTimeout(wake);
    tick();
  }
});

document.querySelectorAll("[data-copy]").forEach(btn => {
  let resetTimer = 0;
  btn.addEventListener("click", () => {
    const text = btn.getAttribute("data-copy");
    const tip = btn.nextElementSibling;
    const done = ok => {
      if (!tip || !tip.classList.contains("copy-tip")) return;
      tip.textContent = ok ? "已复制" : "请手动复制";
      clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => { tip.textContent = ""; }, 1800);
    };
    const fallback = () => {
      const box = document.createElement("textarea");
      box.value = text;
      box.style.position = "fixed";
      box.style.opacity = "0";
      document.body.appendChild(box);
      box.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (_) {}
      document.body.removeChild(box);
      done(ok);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => done(true), fallback);
    } else {
      fallback();
    }
  });
});
