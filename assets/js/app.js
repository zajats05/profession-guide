(function () {
  "use strict";

  var D = window.APP_DATA;
  var app = document.getElementById("app");
  var byId = {};
  D.profiles.forEach(function (p) { byId[p.id] = p; });

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var view = { name: "", profile: null, observer: null };
  var firstRender = true;

  var store = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem("zp:" + key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (err) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        window.localStorage.setItem("zp:" + key, JSON.stringify(value));
      } catch (err) {
        return;
      }
    }
  };

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function typo(value) {
    var s = String(value);
    for (var i = 0; i < 2; i++) {
      s = s.replace(/(^|[\s(«])([А-Яа-яЁё]{1,2})[ ]+(?=\S)/g, "$1$2\u00A0");
    }
    return s
      .replace(/[ ]+—/g, "\u00A0—")
      .replace(/(\d)[ ]+(?=[а-яё%])/g, "$1\u00A0")
      .replace(/№[ ]+/g, "№\u00A0");
  }

  function t(value) {
    return esc(typo(value));
  }

  function scrollToEl(el, instant) {
    if (!el) return;
    el.scrollIntoView({ behavior: instant || reduceMotion ? "auto" : "smooth", block: "start" });
  }

  function secHead(title, lead) {
    return '<header class="sec-head"><h2>' + t(title) + "</h2>" + (lead ? "<p>" + t(lead) + "</p>" : "") + "</header>";
  }

  function heroHTML() {
    var slices = D.profiles.map(function (p) {
      return '<a class="slice" data-profile="' + p.id + '" href="#/p/' + p.id + '">' +
        '<img src="' + p.thumb + '" alt="" width="720" height="538">' +
        '<span class="slice-label"><span class="slice-num">' + p.num + '</span><span class="slice-name">' + t(p.short) + "</span></span></a>";
    }).join("");

    return '<section class="hero"><div class="wrap hero-grid">' +
      '<div class="hero-text">' +
      '<p class="kicker">Три профессии сестринского дела</p>' +
      '<h1 class="hero-title" tabindex="-1">Знакомство<br>с&nbsp;профессией</h1>' +
      '<p class="hero-lead">' + t("Рентгеновский кабинет, операционная, реанимация — три места, без которых не работает ни одна больница. Посмотрите, как устроена работа изнутри, примерьте её на себя и найдите своё направление.") + "</p>" +
      '<div class="actions"><a class="btn btn-primary" href="#/directions">Выбрать направление</a>' +
      '<a class="btn btn-ghost" href="#/test">Пройти тест · 3&nbsp;минуты</a></div>' +
      "</div>" +
      '<div class="slices" aria-label="Три направления">' + slices + "</div>" +
      "</div></section>";
  }

  function directionsHTML() {
    var cards = D.profiles.map(function (p) {
      return '<article class="dir-card" data-profile="' + p.id + '">' +
        '<div class="dir-media"><img src="' + p.thumb + '" alt="" width="720" height="538" loading="lazy"></div>' +
        '<div class="dir-body">' +
        '<p class="dir-num">Направление ' + p.num + "</p>" +
        '<h3 class="dir-title"><a href="#/p/' + p.id + '">' + t(p.title) + "</a></h3>" +
        '<p class="dir-tag">' + t(p.tagline) + "</p>" +
        '<ul class="dir-points">' + p.cardPoints.map(function (pt) { return "<li>" + t(pt) + "</li>"; }).join("") + "</ul>" +
        '<span class="dir-more" aria-hidden="true">Открыть профессию <span class="arrow">→</span></span>' +
        "</div></article>";
    }).join("");

    return '<section class="sec" id="directions"><div class="wrap">' +
      secHead("Три направления", "У каждого свой характер, свой ритм и своя команда. Внутри — день смены, задачи, путь в профессию, гарантии и честный разговор о сложном.") +
      '<div class="dir-grid">' + cards + "</div></div></section>";
  }

  function commonHTML() {
    return '<section class="sec sec-tint"><div class="wrap">' +
      secHead("Что объединяет все три пути") +
      '<ol class="common-grid">' + D.common.map(function (c) {
        return "<li><h3>" + t(c.title) + "</h3><p>" + t(c.text) + "</p></li>";
      }).join("") + "</ol></div></section>";
  }

  function compareHTML() {
    var head = D.profiles.map(function (p) {
      return '<th scope="col" data-profile="' + p.id + '"><a href="#/p/' + p.id + '">' + t(p.short) + "</a></th>";
    }).join("");
    var rows = D.compare.map(function (row) {
      return '<tr><th scope="row">' + t(row.label) + "</th>" + D.profiles.map(function (p) {
        return '<td data-profile="' + p.id + '" data-label="' + esc(p.short) + '">' + t(row[p.id]) + "</td>";
      }).join("") + "</tr>";
    }).join("");

    return '<section class="sec" id="compare"><div class="wrap">' +
      secHead("Сравнение направлений", "Чем три профессии отличаются друг от друга в повседневной работе.") +
      '<div class="cmp-box"><table class="cmp"><caption class="vh">Сравнение трёх направлений по основным признакам</caption>' +
      '<thead><tr><td></td>' + head + "</tr></thead><tbody>" + rows + "</tbody></table></div></div></section>";
  }

  function testBandHTML() {
    var saved = store.get("test", null);
    var text;
    var actions;
    if (saved && saved.top && byId[saved.top[0]]) {
      var names = saved.top.map(function (id) { return byId[id].short; }).join(" и ");
      text = "<h2>Ваш результат теста</h2><p>" + t("Ближе всего вам: " + names + ". Откройте направление или пройдите тест заново.") + "</p>";
      actions = '<a class="btn btn-light" href="#/p/' + saved.top[0] + '">Открыть направление</a><a class="btn btn-outline-light" href="#/test">Посмотреть результат</a>';
    } else {
      text = "<h2>Не уверены, что выбрать?</h2><p>" + t("Десять вопросов о вашем характере и привычках. В конце — направление, которое подходит вам больше всего.") + "</p>";
      actions = '<a class="btn btn-light" href="#/test">Пройти тест</a>';
    }
    return '<section class="sec"><div class="wrap"><div class="band"><div class="band-text">' + text + '</div><div class="actions">' + actions + "</div></div></div></section>";
  }

  function renderHome() {
    document.body.dataset.profile = "";
    document.title = "Знакомство с профессией — три направления сестринского дела";
    app.innerHTML = heroHTML() + directionsHTML() + commonHTML() + compareHTML() + testBandHTML();
  }

  var SECTIONS = [
    ["about", "О профессии"],
    ["day", "День смены"],
    ["tasks", "Задачи"],
    ["tools", "Оснащение"],
    ["fit", "Это про вас?"],
    ["path", "Путь и карьера"],
    ["guarantees", "Гарантии"],
    ["myths", "Мифы"],
    ["stay", "Первые годы"],
    ["quiz", "Проверь себя"]
  ];

  function pSec(id, cls, inner) {
    return '<section class="sec p-sec ' + cls + '" id="s-' + id + '" data-sec="' + id + '"><div class="wrap">' + inner + "</div></section>";
  }

  function profileHeroHTML(p) {
    return '<section class="p-hero"><div class="wrap">' +
      '<a class="back" href="#/directions"><span aria-hidden="true">←</span> Все направления</a>' +
      '<div class="p-hero-grid"><div class="p-hero-text">' +
      '<p class="kicker">Направление ' + p.num + "</p>" +
      '<h1 class="p-title" tabindex="-1">' + t(p.title) + "</h1>" +
      '<p class="p-tag">' + t(p.tagline) + "</p>" +
      '<p class="p-lead">' + t(p.lead) + "</p>" +
      '<div class="actions"><button type="button" class="btn btn-primary" data-goto="s-day">Прожить день смены</button>' +
      '<button type="button" class="btn btn-ghost" data-goto="s-fit">Примерить на себя</button></div>' +
      "</div>" +
      '<figure class="p-figure"><img src="' + p.image + '" alt="' + esc(p.imageAlt) + '" width="1200" height="896"></figure>' +
      "</div>" +
      '<dl class="facts">' + p.facts.map(function (f) {
        return "<div><dt>" + t(f.value) + "</dt><dd>" + t(f.label) + "</dd></div>";
      }).join("") + "</dl>" +
      "</div></section>";
  }

  function subnavHTML() {
    return '<nav class="subnav" aria-label="Разделы профессии"><div class="wrap"><div class="subnav-in" id="subnav">' +
      SECTIONS.map(function (s) {
        return '<button type="button" data-goto="s-' + s[0] + '" data-spy="' + s[0] + '">' + t(s[1]) + "</button>";
      }).join("") + "</div></div></nav>";
  }

  function aboutHTML(p) {
    return pSec("about", "", secHead("О профессии") +
      '<div class="about-grid"><div class="about-text">' +
      p.about.map(function (par) { return "<p>" + t(par) + "</p>"; }).join("") +
      "</div><aside class=\"about-side\">" +
      '<div class="where"><h3>Где работают</h3><ul>' + p.where.map(function (w) { return "<li>" + t(w) + "</li>"; }).join("") + "</ul></div>" +
      '<div class="date-card"><p class="date-card-day">' + t(p.history.title) + "</p><p>" + t(p.history.text) + "</p></div>" +
      "</aside></div>");
  }

  function dayInnerHTML(p) {
    var st = view.day;
    var variant = p.day[st.v];
    var item = variant.items[st.i];
    var total = variant.items.length;
    var tabs = p.day.length > 1
      ? '<div class="day-tabs" role="group" aria-label="Чью смену показать">' + p.day.map(function (v, i) {
        return '<button type="button" class="pill" data-day-variant="' + i + '" aria-pressed="' + (i === st.v) + '">' + t(v.label) + "</button>";
      }).join("") + "</div>"
      : '<p class="day-caption">' + t(variant.label) + "</p>";

    return tabs + '<div class="day-grid"><ol class="day-list" id="day-list">' +
      variant.items.map(function (it, i) {
        return '<li><button type="button" class="day-item" data-day-item="' + i + '" aria-pressed="' + (i === st.i) + '">' +
          '<span class="day-time">' + t(it.time) + '</span><span class="day-name">' + t(it.title) + "</span></button></li>";
      }).join("") + "</ol>" +
      '<div class="day-panel"><div aria-live="polite" id="day-live">' +
      '<p class="day-panel-time" id="day-time">' + t(item.time) + "</p>" +
      '<h3 id="day-title">' + t(item.title) + "</h3>" +
      '<p id="day-text">' + t(item.text) + "</p></div>" +
      '<div class="day-nav"><button type="button" class="btn btn-small btn-ghost" data-day-step="-1"' + (st.i === 0 ? " disabled" : "") + '><span aria-hidden="true">←</span> Раньше</button>' +
      '<span class="day-count" id="day-count">' + (st.i + 1) + " / " + total + "</span>" +
      '<button type="button" class="btn btn-small btn-primary" data-day-step="1"' + (st.i === total - 1 ? " disabled" : "") + '>Дальше <span aria-hidden="true">→</span></button></div>' +
      "</div></div>";
  }

  function updateDay(p, moveFocus) {
    var st = view.day;
    var variant = p.day[st.v];
    var item = variant.items[st.i];
    var total = variant.items.length;
    var list = document.getElementById("day-list");
    var buttons = list.querySelectorAll("[data-day-item]");
    Array.prototype.forEach.call(buttons, function (btn, i) {
      btn.setAttribute("aria-pressed", String(i === st.i));
    });
    document.getElementById("day-time").textContent = typo(item.time);
    document.getElementById("day-title").textContent = typo(item.title);
    document.getElementById("day-text").textContent = typo(item.text);
    document.getElementById("day-count").textContent = (st.i + 1) + " / " + total;
    var prev = document.querySelector('[data-day-step="-1"]');
    var next = document.querySelector('[data-day-step="1"]');
    prev.disabled = st.i === 0;
    next.disabled = st.i === total - 1;
    if (moveFocus && document.activeElement && document.activeElement.disabled) {
      (prev.disabled ? next : prev).focus();
    }
    var active = buttons[st.i];
    if (active && list.scrollWidth > list.clientWidth) {
      var left = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
      list.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? "auto" : "smooth" });
    }
  }

  function dayHTML(p) {
    return pSec("day", "sec-tint", secHead("Один день смены", "Нажимайте на время — и пройдите смену шаг за шагом.") +
      '<div class="day" id="day-root">' + dayInnerHTML(p) + "</div>");
  }

  function tasksHTML(p) {
    return pSec("tasks", "", secHead("Что входит в работу", "Откройте любой блок, чтобы увидеть конкретные обязанности.") +
      '<div class="tasks">' + p.tasks.map(function (task, i) {
        return '<details class="task"' + (i === 0 ? " open" : "") + "><summary><span class=\"task-title\">" + t(task.title) + '</span><span class="task-sub">' + t(task.text) + "</span></summary>" +
          "<ul>" + task.points.map(function (pt) { return "<li>" + t(pt) + "</li>"; }).join("") + "</ul></details>";
      }).join("") + "</div>");
  }

  function toolsHTML(p) {
    return pSec("tools", "sec-tint", secHead("Рабочее место и оснащение", "С чем вы будете иметь дело каждый день.") +
      '<ul class="tools">' + p.tools.map(function (tool) {
        return "<li><h3>" + t(tool.name) + "</h3><p>" + t(tool.text) + "</p></li>";
      }).join("") + "</ul>");
  }

  function fitMessage(count, total) {
    if (count === 0) return "Отметьте утверждения, с которыми согласны, — и увидите, насколько профессия вам близка.";
    if (count <= 2) return "Совпадений пока немного, и это нормально: профессиональные качества развиваются. Посмотрите, что из списка вам хотелось бы в себе вырастить.";
    if (count <= 5) return "Хорошая основа. Остальное приходит с практикой и поддержкой наставника.";
    if (count < total) return "Очень похоже, что это ваше. Загляните в раздел «Путь и карьера» — там первые шаги.";
    return "Полное совпадение. Кажется, вас здесь уже ждут.";
  }

  function fitHTML(p) {
    var chosen = store.get("fit:" + p.id, []);
    var total = p.qualities.length;
    return pSec("fit", "sec-accent", secHead("Это про вас?", "Отметьте то, что вы можете сказать о себе. Ответы сохраняются только на этом устройстве.") +
      '<div class="fit-grid">' + p.qualities.map(function (q, i) {
        return '<button type="button" class="fit-btn" data-fit="' + i + '" aria-pressed="' + (chosen.indexOf(i) !== -1) + '">' +
          '<span class="fit-name">' + t(q.name) + '</span><span class="fit-text">' + t(q.text) + "</span></button>";
      }).join("") + "</div>" +
      '<div class="fit-result" role="status"><p class="fit-score"><span id="fit-count">' + chosen.length + "</span> из " + total + '</p><p class="fit-msg" id="fit-msg">' + t(fitMessage(chosen.length, total)) + "</p></div>");
  }

  function pathHTML(p) {
    return pSec("path", "", secHead("Путь в профессию", "От школьной парты до самостоятельной смены — семь шагов.") +
      '<div class="path-grid"><ol class="steps">' + p.path.map(function (step) {
        return "<li><h3>" + t(step.title) + "</h3><p>" + t(step.text) + "</p></li>";
      }).join("") + "</ol>" +
      '<aside class="tip"><p class="tip-label">Совет</p><p>' + t(p.pathTip) + "</p></aside></div>" +
      '<h3 class="sub-head">Куда расти дальше</h3>' +
      '<ol class="ladder">' + p.career.map(function (c, i) {
        return '<li style="--i:' + i + '"><span class="ladder-num">' + (i + 1) + "</span><h4>" + t(c.title) + "</h4><p>" + t(c.text) + "</p></li>";
      }).join("") + "</ol>");
  }

  function guaranteesHTML(p) {
    return pSec("guarantees", "sec-tint", secHead("Гарантии и льготы", "Государство компенсирует особые условия труда. Вот на что вы сможете рассчитывать.") +
      '<ul class="guar">' + p.guarantees.map(function (g) {
        return "<li><h3>" + t(g.title) + "</h3><p>" + t(g.text) + '</p><p class="guar-src">' + t(g.source) + "</p></li>";
      }).join("") + "</ul>" +
      '<p class="note"><strong>Важно.</strong> ' + t(p.guaranteesNote) + " " + t("Размер зарплаты и региональные меры поддержки — подъёмные выплаты, помощь с жильём, целевое обучение — уточняйте в конкретной больнице.") + "</p>");
  }

  function mythsHTML(p) {
    return pSec("myths", "", secHead("Мифы и факты", "Нажмите на карточку, чтобы узнать, как обстоит дело на самом деле.") +
      '<ul class="myths">' + p.myths.map(function (m) {
        return '<li><button type="button" class="myth" data-myth aria-pressed="false">' +
          '<span class="myth-face myth-front"><span class="myth-kicker">Миф</span><span class="myth-text">' + t(m.myth) + '</span><span class="myth-hint">Перевернуть <span aria-hidden="true">↻</span></span></span>' +
          '<span class="myth-face myth-back" aria-hidden="true"><span class="myth-kicker">На самом деле</span><span class="myth-text">' + t(m.fact) + "</span></span>" +
          "</button></li>";
      }).join("") + "</ul>");
  }

  function yearCount(p) {
    return p.firstYear.reduce(function (sum, block) { return sum + block.items.length; }, 0);
  }

  function stayHTML(p) {
    var done = store.get("year:" + p.id, {});
    var total = yearCount(p);
    var doneCount = Object.keys(done).filter(function (k) { return done[k]; }).length;

    var hard = '<h3 class="sub-head sub-head-first">Честно о сложном</h3><dl class="hard">' + p.hard.map(function (h) {
      return "<div><dt>" + t(h.issue) + "</dt><dd>" + t(h.cope) + "</dd></div>";
    }).join("") + "</dl>";

    var keep = '<h3 class="sub-head">Ради чего остаются</h3><ul class="keep">' + p.keep.map(function (k) {
      return "<li><h4>" + t(k.title) + "</h4><p>" + t(k.text) + "</p></li>";
    }).join("") + "</ul>";

    var year = '<h3 class="sub-head">Ваш план на первый год</h3>' +
      '<p class="sub-lead">' + t("Первый год решает, останется ли человек в профессии. Отмечайте пройденные шаги — прогресс сохранится на этом устройстве.") + "</p>" +
      '<div class="year-progress"><div class="progress" role="progressbar" aria-label="Выполнено шагов плана" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + doneCount + '" id="year-bar"><span style="width:' + (doneCount / total * 100) + '%"></span></div>' +
      '<p class="year-count" id="year-count">' + doneCount + " из " + total + "</p></div>" +
      '<div class="year-grid">' + p.firstYear.map(function (block, bi) {
        return '<fieldset class="year-block"><legend><span class="year-period">' + t(block.period) + '</span><span class="year-title">' + t(block.title) + "</span></legend>" +
          block.items.map(function (item, ii) {
            var key = bi + "-" + ii;
            return '<label class="check"><input type="checkbox" data-year="' + key + '"' + (done[key] ? " checked" : "") + "><span>" + t(item) + "</span></label>";
          }).join("") + "</fieldset>";
      }).join("") + "</div>";

    return pSec("stay", "sec-accent", secHead("Остаться в профессии", "Выбрать профессию — половина дела. Вторая половина — пройти первые годы и не потерять интерес.") + hard + keep + year);
  }

  function quizInnerHTML(p) {
    var st = view.quiz;
    var total = p.quiz.length;
    if (st.i >= total) {
      var msg = st.score === total ? "Безупречно. Вы уже мыслите как профессионал."
        : st.score >= total - 2 ? "Отличный результат. Основы профессии вам понятны."
          : "Хорошее начало. Вернитесь к разделам выше — и попробуйте ещё раз.";
      return '<div class="quiz-card quiz-done"><p class="quiz-step">Результат</p>' +
        '<h3 class="quiz-score" tabindex="-1" id="quiz-focus">' + st.score + " из " + total + "</h3><p>" + t(msg) + "</p>" +
        '<div class="actions"><button type="button" class="btn btn-primary" data-quiz-restart>Пройти ещё раз</button>' +
        '<button type="button" class="btn btn-ghost" data-goto="s-path">Как стать специалистом</button></div></div>';
    }
    var q = p.quiz[st.i];
    var answered = st.picked !== null;
    var options = q.options.map(function (opt, i) {
      var cls = "quiz-opt";
      var mark = "";
      if (answered) {
        if (i === q.answer) { cls += " is-correct"; mark = '<span class="quiz-mark">Верно</span>'; }
        else if (i === st.picked) { cls += " is-wrong"; mark = '<span class="quiz-mark">Неверно</span>'; }
      }
      return '<li><button type="button" class="' + cls + '" data-quiz-opt="' + i + '"' + (answered ? " disabled" : "") + '><span class="quiz-opt-text">' + t(opt) + "</span>" + mark + "</button></li>";
    }).join("");

    var feedback = "";
    if (answered) {
      var ok = st.picked === q.answer;
      feedback = '<div class="quiz-feedback ' + (ok ? "is-ok" : "is-miss") + '" id="quiz-explain"><p><strong>' + (ok ? "Верно." : "Не совсем.") + "</strong> " + t(q.explain) + "</p></div>" +
        '<button type="button" class="btn btn-primary" data-quiz-next id="quiz-focus" aria-describedby="quiz-explain">' + (st.i === total - 1 ? "Узнать результат" : "Следующий вопрос") + ' <span aria-hidden="true">→</span></button>';
    }

    return '<div class="quiz-card"><p class="quiz-step">Вопрос ' + (st.i + 1) + " из " + total + "</p>" +
      '<h3 class="quiz-q"' + (answered ? "" : ' tabindex="-1" id="quiz-focus"') + ">" + t(q.q) + "</h3>" +
      '<ul class="quiz-opts">' + options + "</ul>" + feedback + "</div>";
  }

  function quizHTML(p) {
    return pSec("quiz", "", secHead("Проверь себя", "Пять вопросов по мотивам профессии. Ошибаться можно — к каждому ответу есть объяснение.") +
      '<div id="quiz-root">' + quizInnerHTML(p) + "</div>");
  }

  function nextHTML(p) {
    var others = D.profiles.filter(function (o) { return o.id !== p.id; }).map(function (o) {
      return '<a class="next-card" data-profile="' + o.id + '" href="#/p/' + o.id + '">' +
        '<img src="' + o.thumb + '" alt="" width="720" height="538" loading="lazy">' +
        '<span class="next-body"><span class="next-num">Направление ' + o.num + '</span><span class="next-title">' + t(o.short) + '</span><span class="next-tag">' + t(o.tagline) + "</span></span></a>";
    }).join("");
    return '<section class="sec sec-next"><div class="wrap">' + secHead("Посмотрите и другие направления") +
      '<div class="next-grid">' + others +
      '<a class="next-card next-test" href="#/test"><span class="next-body"><span class="next-num">Тест</span><span class="next-title">Какое направление вам ближе?</span><span class="next-tag">Десять вопросов · три минуты</span></span></a>' +
      "</div></div></section>";
  }

  function renderProfile(p) {
    document.body.dataset.profile = p.id;
    document.title = p.short + " — Знакомство с профессией";
    view.profile = p;
    view.day = { v: 0, i: 0 };
    view.quiz = { i: 0, score: 0, picked: null };
    app.innerHTML = profileHeroHTML(p) + subnavHTML() + aboutHTML(p) + dayHTML(p) + tasksHTML(p) + toolsHTML(p) +
      fitHTML(p) + pathHTML(p) + guaranteesHTML(p) + mythsHTML(p) + stayHTML(p) + quizHTML(p) + nextHTML(p);
    setupSpy();
  }

  function setupSpy() {
    if (!("IntersectionObserver" in window)) return;
    var nav = document.getElementById("subnav");
    var current = "";
    view.observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.getAttribute("data-sec");
        if (id === current) return;
        current = id;
        Array.prototype.forEach.call(nav.querySelectorAll("[data-spy]"), function (btn) {
          var on = btn.getAttribute("data-spy") === id;
          if (on) {
            btn.setAttribute("aria-current", "true");
            var left = btn.offsetLeft - (nav.clientWidth - btn.offsetWidth) / 2;
            nav.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? "auto" : "smooth" });
          } else {
            btn.removeAttribute("aria-current");
          }
        });
      });
    }, { rootMargin: "-25% 0px -70% 0px" });
    Array.prototype.forEach.call(document.querySelectorAll("[data-sec]"), function (el) {
      view.observer.observe(el);
    });
  }

  function testResult(answers) {
    var scores = {};
    D.profiles.forEach(function (p) { scores[p.id] = 0; });
    answers.forEach(function (optIndex, qi) {
      var s = D.test[qi].options[optIndex].s;
      Object.keys(s).forEach(function (id) { scores[id] += s[id]; });
    });
    var sum = D.profiles.reduce(function (acc, p) { return acc + scores[p.id]; }, 0) || 1;
    var max = Math.max.apply(null, D.profiles.map(function (p) { return scores[p.id]; }));
    var percents = {};
    D.profiles.forEach(function (p) { percents[p.id] = Math.round(scores[p.id] / sum * 100); });
    var top = D.profiles.filter(function (p) { return scores[p.id] === max; }).map(function (p) { return p.id; });
    return { percents: percents, top: top };
  }

  function testIntroHTML() {
    return '<div class="test-card"><p class="kicker">Тест · 10 вопросов · 3 минуты</p>' +
      '<h1 class="test-title" tabindex="-1" id="test-focus">Какое направление вам ближе?</h1>' +
      "<p>" + t("Выбирайте вариант, который больше похож на вас. Правильных и неправильных ответов нет: тест не оценивает способности, а подсказывает, к какой работе стоит присмотреться.") + "</p>" +
      '<div class="actions"><button type="button" class="btn btn-primary" data-test-start>Начать</button><a class="btn btn-ghost" href="#/directions">Сначала почитать о профессиях</a></div></div>';
  }

  function testQuestionHTML() {
    var st = view.test;
    var total = D.test.length;
    var q = D.test[st.i];
    return '<div class="test-card">' +
      '<div class="progress" role="progressbar" aria-label="Пройдено вопросов" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + st.i + '"><span style="width:' + (st.i / total * 100) + '%"></span></div>' +
      '<p class="quiz-step">Вопрос ' + (st.i + 1) + " из " + total + "</p>" +
      '<h1 class="test-q" tabindex="-1" id="test-focus">' + t(q.q) + "</h1>" +
      '<ul class="quiz-opts">' + q.options.map(function (opt, i) {
        var picked = st.answers[st.i] === i;
        return '<li><button type="button" class="quiz-opt' + (picked ? " is-picked" : "") + '" data-test-opt="' + i + '"><span class="quiz-opt-text">' + t(opt.text) + "</span></button></li>";
      }).join("") + "</ul>" +
      (st.i > 0 ? '<button type="button" class="link-btn" data-test-back><span aria-hidden="true">←</span> К предыдущему вопросу</button>' : "") +
      "</div>";
  }

  function testResultHTML(result) {
    var ordered = D.profiles.slice().sort(function (a, b) { return result.percents[b.id] - result.percents[a.id]; });
    var topProfiles = result.top.map(function (id) { return byId[id]; });
    var headline = topProfiles.length === 1
      ? "Вам ближе всего: " + topProfiles[0].short.toLowerCase()
      : topProfiles.length === 2
        ? "Вам одинаково близки два направления"
        : "Вам подходят все три направления";

    var bars = ordered.map(function (p) {
      return '<li data-profile="' + p.id + '"><div class="bar-head"><a href="#/p/' + p.id + '">' + t(p.short) + '</a><span class="bar-val">' + result.percents[p.id] + '&nbsp;%</span></div>' +
        '<div class="bar" aria-hidden="true"><span style="width:' + result.percents[p.id] + '%"></span></div></li>';
    }).join("");

    var cards = topProfiles.map(function (p) {
      return '<div class="result-card" data-profile="' + p.id + '"><img src="' + p.thumb + '" alt="" width="720" height="538">' +
        '<div class="result-body"><h2>' + t(p.title) + "</h2><p>" + t(p.testWhy) + "</p>" +
        '<a class="btn btn-primary" href="#/p/' + p.id + '">Узнать о профессии <span aria-hidden="true">→</span></a></div></div>';
    }).join("");

    return '<div class="test-card test-result"><p class="kicker">Результат теста</p>' +
      '<h1 class="test-title" tabindex="-1" id="test-focus">' + t(headline) + "</h1>" +
      '<ul class="bars">' + bars + "</ul>" + cards +
      '<p class="test-note">' + t("Тест — не приговор, а повод присмотреться. Загляните и в другие направления: иногда своё находится там, где не ждёшь.") + "</p>" +
      '<div class="actions"><button type="button" class="btn btn-ghost" data-test-restart>Пройти заново</button><a class="btn btn-ghost" href="#/compare">Сравнить направления</a></div></div>';
  }

  function paintTest(moveFocus) {
    var st = view.test;
    var html;
    if (st.stage === "intro") html = testIntroHTML();
    else if (st.stage === "result") html = testResultHTML(st.result);
    else html = testQuestionHTML();
    app.innerHTML = '<section class="test"><div class="wrap test-wrap">' + html + "</div></section>";
    if (moveFocus) {
      var target = document.getElementById("test-focus");
      if (target) target.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  function renderTest() {
    document.body.dataset.profile = "";
    document.title = "Тест: какое направление вам ближе — Знакомство с профессией";
    var saved = store.get("test", null);
    var valid = saved && saved.percents && saved.top && saved.top.every(function (id) { return byId[id]; });
    view.test = valid
      ? { stage: "result", i: 0, answers: [], result: saved }
      : { stage: "intro", i: 0, answers: [], result: null };
    paintTest(false);
  }

  function renderFooter() {
    document.getElementById("site-foot").innerHTML = '<div class="wrap foot-grid">' +
      '<div class="foot-main"><p class="foot-brand">Знакомство с&nbsp;профессией</p>' +
      "<p>" + t("Материал носит ознакомительный характер. Требования к образованию, правила переподготовки и условия льгот периодически обновляются — перед принятием решения сверяйтесь с действующими документами, выбранным колледжем и будущим работодателем.") + "</p>" +
      '<p class="foot-small">' + t("Иллюстрации созданы с помощью генеративной модели и не изображают реальных людей.") + "</p></div>" +
      '<details class="foot-src"><summary>Источники</summary><ul>' + D.sources.map(function (s) {
        var label = t(s.title);
        return "<li>" + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + label + "</a>" : label) + "</li>";
      }).join("") + "</ul></details>" +
      "</div>";
  }

  function parseHash() {
    var parts = window.location.hash.replace(/^#\/?/, "").split("/");
    return { seg: parts[0] || "", arg: parts[1] || "" };
  }

  function setNav(name) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-nav]"), function (link) {
      if (link.getAttribute("data-nav") === name) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function route() {
    var r = parseHash();
    var name;
    if (r.seg === "p" && byId[r.arg]) name = "p:" + r.arg;
    else if (r.seg === "test") name = "test";
    else name = "home";

    var sameView = view.name === name;
    if (!sameView) {
      if (view.observer) { view.observer.disconnect(); view.observer = null; }
      view.name = name;
      view.profile = null;
      if (name === "home") renderHome();
      else if (name === "test") renderTest();
      else renderProfile(byId[r.arg]);
    }

    setNav(name === "test" ? "test" : name === "home" && (r.seg === "directions" || r.seg === "compare") ? r.seg : "");

    var anchor = name === "home" && (r.seg === "directions" || r.seg === "compare") ? document.getElementById(r.seg) : null;
    if (anchor) {
      scrollToEl(anchor, !sameView);
      var heading = anchor.querySelector("h2");
      if (heading && !firstRender) { heading.setAttribute("tabindex", "-1"); heading.focus({ preventScroll: true }); }
    } else if (!sameView || name === "home") {
      window.scrollTo(0, 0);
      if (!firstRender) {
        var h1 = app.querySelector("h1");
        if (h1) h1.focus({ preventScroll: true });
      }
    }
    firstRender = false;
  }

  function onClick(event) {
    var target = event.target;
    var el;

    if (target.closest("#skip-link")) {
      event.preventDefault();
      app.focus();
      return;
    }

    el = target.closest("a[href^='#/']");
    if (el && el.getAttribute("href") === window.location.hash) {
      event.preventDefault();
      route();
      return;
    }

    el = target.closest("[data-goto]");
    if (el) {
      var dest = document.getElementById(el.getAttribute("data-goto"));
      scrollToEl(dest);
      var destHead = dest && dest.querySelector("h2");
      if (destHead) { destHead.setAttribute("tabindex", "-1"); destHead.focus({ preventScroll: true }); }
      return;
    }

    var p = view.profile;

    if (p) {
      el = target.closest("[data-day-variant]");
      if (el) {
        var v = Number(el.getAttribute("data-day-variant"));
        if (v !== view.day.v) {
          view.day = { v: v, i: 0 };
          document.getElementById("day-root").innerHTML = dayInnerHTML(p);
          var tab = document.querySelector('[data-day-variant="' + v + '"]');
          if (tab) tab.focus();
        }
        return;
      }

      el = target.closest("[data-day-item]");
      if (el) {
        view.day.i = Number(el.getAttribute("data-day-item"));
        updateDay(p, false);
        return;
      }

      el = target.closest("[data-day-step]");
      if (el) {
        var total = p.day[view.day.v].items.length;
        view.day.i = Math.min(total - 1, Math.max(0, view.day.i + Number(el.getAttribute("data-day-step"))));
        updateDay(p, true);
        return;
      }

      el = target.closest("[data-fit]");
      if (el) {
        var index = Number(el.getAttribute("data-fit"));
        var chosen = store.get("fit:" + p.id, []);
        var pos = chosen.indexOf(index);
        if (pos === -1) chosen.push(index); else chosen.splice(pos, 1);
        store.set("fit:" + p.id, chosen);
        el.setAttribute("aria-pressed", String(pos === -1));
        document.getElementById("fit-count").textContent = chosen.length;
        document.getElementById("fit-msg").textContent = typo(fitMessage(chosen.length, p.qualities.length));
        return;
      }

      el = target.closest("[data-myth]");
      if (el) {
        var flipped = el.getAttribute("aria-pressed") !== "true";
        el.setAttribute("aria-pressed", String(flipped));
        el.querySelector(".myth-front").setAttribute("aria-hidden", String(flipped));
        el.querySelector(".myth-back").setAttribute("aria-hidden", String(!flipped));
        return;
      }

      el = target.closest("[data-quiz-opt]");
      if (el && view.quiz.picked === null) {
        var pick = Number(el.getAttribute("data-quiz-opt"));
        view.quiz.picked = pick;
        if (pick === p.quiz[view.quiz.i].answer) view.quiz.score += 1;
        paintQuiz(p);
        return;
      }

      el = target.closest("[data-quiz-next]");
      if (el) {
        view.quiz.i += 1;
        view.quiz.picked = null;
        paintQuiz(p);
        return;
      }

      el = target.closest("[data-quiz-restart]");
      if (el) {
        view.quiz = { i: 0, score: 0, picked: null };
        paintQuiz(p);
        return;
      }
    }

    if (view.name === "test") {
      var st = view.test;

      if (target.closest("[data-test-start]") || target.closest("[data-test-restart]")) {
        view.test = { stage: "question", i: 0, answers: [], result: null };
        paintTest(true);
        return;
      }

      el = target.closest("[data-test-opt]");
      if (el) {
        st.answers[st.i] = Number(el.getAttribute("data-test-opt"));
        if (st.i < D.test.length - 1) {
          st.i += 1;
        } else {
          st.result = testResult(st.answers);
          st.stage = "result";
          store.set("test", st.result);
        }
        paintTest(true);
        return;
      }

      if (target.closest("[data-test-back]")) {
        st.i = Math.max(0, st.i - 1);
        paintTest(true);
      }
    }
  }

  function paintQuiz(p) {
    document.getElementById("quiz-root").innerHTML = quizInnerHTML(p);
    var focusEl = document.getElementById("quiz-focus");
    if (focusEl) focusEl.focus({ preventScroll: true });
  }

  function onChange(event) {
    var input = event.target;
    var p = view.profile;
    if (!p || !input.matches || !input.matches("[data-year]")) return;
    var done = store.get("year:" + p.id, {});
    done[input.getAttribute("data-year")] = input.checked;
    store.set("year:" + p.id, done);
    var total = yearCount(p);
    var count = Object.keys(done).filter(function (k) { return done[k]; }).length;
    var bar = document.getElementById("year-bar");
    bar.setAttribute("aria-valuenow", String(count));
    bar.firstElementChild.style.width = (count / total * 100) + "%";
    document.getElementById("year-count").textContent = count + " из " + total;
  }

  document.addEventListener("click", onClick);
  document.addEventListener("change", onChange);
  window.addEventListener("hashchange", route);

  renderFooter();
  route();
})();
