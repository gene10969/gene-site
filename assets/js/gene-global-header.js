(function(){
  "use strict";

  const LINE_URL="https://lin.ee/6bBKc67";
  const pageToken=location.pathname.split("/").filter(Boolean).pop() || "index.html";
  const sourcePage=pageToken.includes(".") ? pageToken : pageToken+".html";
  const filePreview=location.protocol === "file:";
  const githubPages=location.hostname.endsWith("github.io");
  const HOME_URL=(filePreview || githubPages) ? "index.html" : "/";
  const CHECK_URL="check.html?from="+encodeURIComponent(sourcePage);

  function track(eventName,parameters){
    if(typeof window.gtag !== "function") return;
    window.gtag("event",eventName,Object.assign({
      event_category:"global_navigation",
      source_page:sourcePage
    },parameters || {}));
  }

  function isAccessLink(link){
    if(!(link instanceof HTMLAnchorElement)) return false;
    const rawHref=link.getAttribute("href") || "";
    try{
      const destination=new URL(rawHref,document.baseURI);
      return /(?:^|\/)access(?:\.html)?$/.test(destination.pathname);
    }catch(error){
      return false;
    }
  }

  function replaceAccessLabel(element){
    if(!(element instanceof Element)) return;
    const label=String(element.textContent || "").replace(/\s+/g," ").trim();

    if(label === "アクセス"){
      element.textContent="アクセス・営業時間";
    }else if(label === "アクセスページを見る"){
      element.textContent="アクセス・営業時間を見る";
    }
  }

  function normalizeAccessLink(link){
    if(!isAccessLink(link)) return;
    if(link.closest(".gene-journey-mobile-nav, .gene-mobile-bottom-nav")) return;

    replaceAccessLabel(link);
    link.querySelectorAll(".nav-text, small, span").forEach(function(labelElement){
      replaceAccessLabel(labelElement);
    });

    const ariaLabel=link.getAttribute("aria-label");
    if(ariaLabel === "アクセス"){
      link.setAttribute("aria-label","アクセス・営業時間");
    }
  }

  function normalizeAccessLinks(root){
    if(root instanceof HTMLAnchorElement) normalizeAccessLink(root);
    if(!(root instanceof Element || root instanceof Document)) return;
    root.querySelectorAll('a[href]').forEach(normalizeAccessLink);
  }

  function observeAccessLinks(){
    normalizeAccessLinks(document);

    const observer=new MutationObserver(function(records){
      records.forEach(function(record){
        record.addedNodes.forEach(function(node){
          if(node instanceof Element) normalizeAccessLinks(node);
        });
      });
    });

    observer.observe(document.body,{
      childList:true,
      subtree:true
    });
  }

  function updateAccessDoorGuide(){
    if(sourcePage !== "access.html") return;

    const image=document.querySelector('img[src*="gene-door-guide"]');
    if(!image) return;

    image.alt="703号室geneの玄関とドア側のインターホン案内";
    image.width=480;
    image.height=640;
    image.decoding="async";

    const parts=[
      "assets/img/gene-door-guide-v5/part-01.b64?v=20260723-5",
      "assets/img/gene-door-guide-v5/part-02.b64?v=20260723-5",
      "assets/img/gene-door-guide-v5/part-03.b64?v=20260723-5",
      "assets/img/gene-door-guide-v5/part-04.b64?v=20260723-5"
    ];

    Promise.all(parts.map(function(path){
      return fetch(path,{cache:"no-store"}).then(function(response){
        if(!response.ok) throw new Error("door guide image data load failed: "+path);
        return response.text();
      });
    })).then(function(chunks){
      const base64=chunks.join("").replace(/\s+/g,"");
      const binary=atob(base64);

      if(binary.slice(0,4)!=="RIFF" || binary.slice(8,12)!=="WEBP"){
        throw new Error("door guide image data is invalid");
      }

      const bytes=new Uint8Array(binary.length);
      for(let index=0;index<binary.length;index+=1){
        bytes[index]=binary.charCodeAt(index);
      }

      const objectUrl=URL.createObjectURL(new Blob([bytes],{type:"image/webp"}));

      image.onload=function(){
        URL.revokeObjectURL(objectUrl);
        image.onload=null;
        image.onerror=null;
      };

      image.onerror=function(){
        URL.revokeObjectURL(objectUrl);
        image.onload=null;
        image.onerror=null;
        image.src="assets/img/gene-door-guide.webp";
      };

      image.src=objectUrl;
    }).catch(function(error){
      console.error(error);
      image.src="assets/img/gene-door-guide.webp";
    });

    const figure=image.closest("figure");
    const caption=figure ? figure.querySelector("figcaption") : null;
    if(caption){
      caption.innerHTML="<strong>4. 703号室</strong><br>到着されましたら<br>ドア側のインターホンを押してください。";
    }
  }

  function createHeader(){
    const existing=document.querySelector(".gene-global-header");
    if(existing && (!existing.hasAttribute("data-gene-static-header") || existing.hasAttribute("data-gene-header-bound"))) return;

    const header=existing || document.createElement("header");
    header.className="gene-global-header";
    header.setAttribute("data-gene-header-bound","");
    if(!existing){
      const groups = [
        ["first", "はじめての方へ", HOME_URL+"#gene-first-visit-flow", [
          ["初回の料金と当日の流れ", HOME_URL+"#gene-first-visit-flow"],
          ["初めての来院について", HOME_URL+"#gene-first-time"],
          ["オリジナル15問チェック", CHECK_URL, "check"],
          ["院内・改善写真", "voice.html", "voice"]
        ]],
        ["symptoms", "症状から探す", "symptoms.html", [
          ["アトピー・皮膚症状", "atopic.html"],
          ["めまい", "dizziness.html"],
          ["不眠", "insomnia.html"],
          ["すべての症状を見る", "symptoms.html"]
        ]],
        ["menu", "施術内容・料金", "menu.html", [
          ["料金・お支払い方法", "menu.html#gene-menu-price"],
          ["施術の流れ", HOME_URL+"#gene-first-visit-flow"],
          ["施術の考え方", "menu.html#treatment"]
        ]],
        ["access", "アクセス・営業時間", "access.html", [
          ["所在地・地図", "access.html#access-location-title"],
          ["最寄駅", "access.html#access-station-title"],
          ["建物入口から院内まで", "access.html#building"],
          ["営業時間", "access.html#hours"]
        ]],
        ["faq", "よくある質問", "faq.html", [
          ["初回の所要時間", "faq.html#faq-time"],
          ["当日の予約", "faq.html#faq-booking"],
          ["来院時の服装", "faq.html#faq-clothes"],
          ["お支払い方法", "faq.html#faq-payment"]
        ]]
      ];
      function menuLabel(title) {
        return '<span class="gene-global-header__label"><span class="gene-global-header__label-track">'+title+
          '<span class="gene-global-header__label-copy" aria-hidden="true" data-label="'+title+'"></span>'+
        '</span></span>';
      }
      function menuGroup([key, title, href, links]) {
        const id = "gene-nav-"+key;
        return '<div class="gene-global-header__group">'+
          '<a href="'+href+'" data-gene-page="'+key+'">'+menuLabel(title)+'</a>'+
          '<button type="button" class="gene-global-header__group-toggle" aria-label="'+title+'の関連メニュー" aria-controls="'+id+'" aria-expanded="false">'+
            '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6h10l-5 5z" fill="currentColor"/></svg>'+
          '</button>'+
          '<div class="gene-global-header__group-links" id="'+id+'">'+
            links.map(([text, url, page]) => '<a href="'+url+'"'+(page ? ' data-gene-page="'+page+'"' : '')+'>'+text+'</a>').join("")+
          '</div></div>';
      }
      header.innerHTML=
        '<a class="gene-global-header__brand" href="'+HOME_URL+'" aria-label="大阪 自律神経専門整体院 gene ホーム">'+
          '<span class="gene-global-header__wordmark" aria-hidden="true">'+menuLabel("gene")+'</span>'+
          '<span class="gene-global-header__clinic-name">大阪 自律神経専門整体院</span>'+
        '</a>'+
        '<button type="button" class="gene-global-header__toggle" aria-label="メニュー" aria-controls="gene-global-nav" aria-expanded="false">'+
          '<span aria-hidden="true"></span>'+
        '</button>'+
        '<nav id="gene-global-nav" class="gene-global-header__nav" aria-label="サイトメニュー">'+
          '<a href="'+HOME_URL+'" data-gene-page="home" class="gene-global-header__compact-home">'+menuLabel("ホーム")+'</a>'+
          groups.map(menuGroup).join("")+
          '<a href="'+LINE_URL+'" class="gene-global-header__line" target="_blank" rel="noopener">'+menuLabel("LINEで相談する")+'</a>'+
        '</nav>';

      document.body.prepend(header);
    }else if(HOME_URL!=="/"){
      header.querySelectorAll('a[href="/"],a[href^="/#"]').forEach(link=>{
        link.setAttribute("href",HOME_URL+link.getAttribute("href").slice(1));
      });
    }
    document.dispatchEvent(new CustomEvent("gene:header-mounted",{detail:header}));

    const toggle=header.querySelector(".gene-global-header__toggle");
    const wide=matchMedia("(min-width: 1051px)");
    const groupToggles=header.querySelectorAll(".gene-global-header__group-toggle");
    const toggles=[toggle,...groupToggles];
    let pressedGroup=null;
    function opened(){
      return toggles.find(button=>button.getAttribute("aria-expanded")==="true");
    }
    function expand(button){
      if(pressedGroup!==button) pressedGroup=null;
      for(const item of toggles) item.setAttribute("aria-expanded",String(item===button));
    }
    toggle.addEventListener("click",()=>expand(opened()===toggle ? null : toggle));
    for(const button of groupToggles){
      const group=button.parentElement;
      button.addEventListener("click",event=>{
        if(opened()===button && (pressedGroup===button || event.detail===0)){
          expand(null);
        }else{
          pressedGroup=button;
          expand(button);
        }
      });
      group.addEventListener("pointerenter",event=>{
        if(wide.matches && event.pointerType==="mouse" &&
           !header.querySelector(".gene-global-header__group-links :focus")) expand(button);
      });
      group.addEventListener("pointerleave",event=>{
        if(wide.matches && event.pointerType==="mouse" && opened()===button && pressedGroup!==button &&
           !group.querySelector(".gene-global-header__group-links :focus")) expand(null);
      });
      group.addEventListener("focusout",event=>{
        if(opened()===button && !group.contains(event.relatedTarget)) expand(null);
      });
    }
    wide.addEventListener("change",()=>expand(null));
    header.addEventListener("focusout",event=>{
      if(!header.contains(event.relatedTarget)) expand(null);
    });
    document.addEventListener("click",event=>{
      if(!header.contains(event.target) || event.target.closest("a")) expand(null);
    });
    document.addEventListener("keydown",event=>{
      const button=opened();
      if(event.key==="Escape" && button){
        event.preventDefault();
        expand(null);
        button.focus();
      }
    });
    function openTarget(){
      const panel=document.getElementById(location.hash.slice(1));
      if(panel instanceof HTMLDetailsElement) panel.open=true;
    }
    openTarget();
    window.addEventListener("hashchange",openTarget);
    header.addEventListener("click",event=>{
      const link=event.target.closest("a");
      if(link && link.href===location.href) openTarget();
    });
    const currentToken=location.pathname.split("/").filter(Boolean).pop() || "index.html";
    const currentFile=currentToken.includes(".") ? currentToken : currentToken+".html";
    const activeMap={
      "index.html":"home",
      "symptoms.html":"symptoms",
      "menu.html":"menu",
      "check.html":"check",
      "faq.html":"faq",
      "voice.html":"voice",
      "case1.html":"voice",
      "case2.html":"voice",
      "case3.html":"voice",
      "access.html":"access"
    };
    const activePage=activeMap[currentFile];
    if(activePage){
      const activeLink=header.querySelector('[data-gene-page="'+activePage+'"]');
      if(activeLink) activeLink.setAttribute("aria-current","page");
    }

    header.querySelectorAll("a").forEach(function(link){
      if(link.dataset.genePage === "check") return;
      link.addEventListener("click",function(){
        track("global_header_click",{
          link_text:String(link.textContent || "").replace(/\s+/g," ").trim(),
          link_url:link.getAttribute("href")
        });
      });
    });

    const showHeader=function(){
      window.requestAnimationFrame(function(){
        header.classList.add("is-ready");
      });
    };

    if(sourcePage==="index.html" &&
       !document.documentElement.classList.contains("gene-index-page-revealed")){
      document.addEventListener("gene:index-page-revealed",showHeader,{once:true});
    }else{
      showHeader();
    }
  }

  function init(){
    updateAccessDoorGuide();
    createHeader();
    observeAccessLinks();
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded",init,{once:true});
  }else{
    init();
  }
})();

/* Reveal cards when they enter the reading area. */
(() => {
  function setupMobileMotion(cards, lifestyle) {
    if (!window.IntersectionObserver) return;
    const mobile = matchMedia('(max-width: 768px) and (prefers-reduced-motion: no-preference)');
    const seen = new WeakSet();
    const animations = new Map();
    const panels = new Map();
    const photos = '.gene-home-room-frame img, .voice-photo-frame img, .access-photo-frame img, .gene-first-visit-image img, .menu-photo-wrap img, .menu-split-media img, .card-media img';
    const items = [
      '.gene-cvr-problem-points li', '.gene-cvr-reason-card', '.gene-cvr-safety-card',
      '.gene-cvr-env-item', '.top-atopic-focus__points li', '.faq-preview-item',
      '.gene-cvr-station-card', '.top-access-item', '.access-station-item', '.access-guide-item',
      '.access-hours-item', '.menu-symptom-card', '.symptoms-card', '.symptoms-case-link',
      '.gene-cvr-flow-card', '.gene-house-roof', '.gene-house-head', '.gene-treatment-bar',
      '.gene-house-arrow', '.gene-habit-card', '.gene-foundation-bar', '.gene-compact-life-flow > *'
    ].join(',');
    const result = document.querySelector('[data-gene-check-result]');
    const ease = 'cubic-bezier(.22,.72,.25,1)';
    function play(el, frames, duration, delay) {
      const effect = el.animate(frames, { duration, delay, easing: ease, fill: 'backwards' });
      animations.set(el, effect);
      effect.onfinish = effect.oncancel = () => {
        if (animations.get(el) === effect) animations.delete(el);
      };
    }
    // Never hide content before observation. A quick swipe must still leave it readable.
    const observer = new IntersectionObserver(entries => {
      if (!mobile.matches) return;
      const groups = new Map();
      for (const {target: el, isIntersecting} of entries) {
        if (!isIntersecting || seen.has(el)) continue;
        observer.unobserve(el);
        seen.add(el);
        if (el.matches(':focus-within')) continue;
        if (el.matches(photos)) {
          el.classList.add('gene-photo-zoomed');
          continue;
        }
        const health = el.closest('.gene-house-diagram, .gene-compact-life-flow');
        const group = health || el.parentElement;
        const interval = health ? 300 : el.matches('.gene-cvr-flow-card') ? 200 : 150;
        // A roof or arrow belongs to the next step, not a separate pause.
        const delay = Math.min(groups.get(group) || 0, health ? 1800 : 900);
        if (!el.matches('.gene-house-roof, .gene-house-arrow, .gene-compact-life-arrow')) {
          groups.set(group, delay + interval);
        }
        play(el, [
          {filter:'opacity(0)', translate:'0 15px'},
          {filter:'opacity(1)', translate:'0 0'}
        ], el.id === 'gene-home-title' ? 1200 : 800, delay);
        const bar = el.querySelector(':scope > .gene-check-bar-track > .gene-check-bar-fill');
        if (bar) play(bar, [{transform:'scaleX(0)'}, {transform:'scaleX(1)'}], 800, delay);
      }
    }, {rootMargin:'0px 0px -68px 0px'});
    function watch(el) {
      if (el && !seen.has(el)) observer.observe(el);
    }
    function watchResult() {
      if (!mobile.matches || !result?.classList.contains('is-active')) return;
      result.querySelectorAll('.gene-check-overview, .gene-check-reflection, .gene-check-bar-row, .gene-check-result-text > p').forEach(el => {
        seen.delete(el);
        watch(el);
      });
    }
    if (result) new MutationObserver(watchResult).observe(result, {attributes:true, attributeFilter:['class']});

    // Keep native details semantics, including keyboard activation and toggle events.
    function togglePanel(event) {
      const summary = event.target.closest('details > summary');
      if (!summary || event.defaultPrevented || event.target.closest('a,button,input')) return;
      const panel = summary.parentElement;
      event.preventDefault();
      const previous = panels.get(panel);
      const opening = previous ? !previous.opening : !panel.open;
      const start = panel.getBoundingClientRect().height;
      previous?.effect.cancel();
      panel.classList.add('gene-panel-moving');
      panel.open = opening;
      const end = panel.getBoundingClientRect().height;
      panel.open = true;
      const effect = panel.animate([{height:start+'px'}, {height:end+'px'}], {duration:400, easing:ease});
      panels.set(panel, {effect, opening});
      effect.onfinish = () => {
        if (panels.get(panel)?.effect !== effect) return;
        panel.open = opening;
        panel.classList.remove('gene-panel-moving');
        panels.delete(panel);
      };
    }
    function sync() {
      observer.disconnect();
      if (!mobile.matches) {
        document.removeEventListener('click', togglePanel);
        animations.forEach(effect => effect.cancel());
        for (const [panel, {effect, opening}] of panels) {
          effect.cancel();
          panel.open = opening;
          panel.classList.remove('gene-panel-moving');
        }
        panels.clear();
        return;
      }
      document.addEventListener('click', togglePanel);
      watch(document.querySelector('#gene-home-title'));
      cards.forEach(watch);
      watch(lifestyle);
      document.querySelectorAll(photos + ',' + items + ',.gene-check-invite').forEach(watch);
      watchResult();
    }
    mobile.addEventListener('change', sync);
    sync();
  }

  const init = () => {
    if (!Element.prototype.animate) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const selector = [
      '.top-hero-card', '.menu-hero-card', '.info-card', '.menu-card',
      '.dizziness-intro-card', '.gene-compact-life-card', '.gene-medical-safety-note',
      '.gene-symptom-visit', '.atopic-case1-compare', '.atopic-case-direct',
      '.gene-lifestyle-figure', '.symptoms-category', '.symptoms-case-band',
      '.symptoms-note-card', '.voice-intro-section', '.voice-wrap .case',
      '.voice-cta', '.case-detail-head', '.case-analysis', '.case-consult-card',
      '.case-block', '.case-navigation', '.case-cta', '.secret-hero-card', '.secret-card'
    ].join(',');
    const lifestyleTitle = document.querySelector('#gene-lifestyle-title, #gene-compact-life-title');
    const lifestyle = lifestyleTitle?.closest('section');
    const diagram = lifestyle?.querySelector('.gene-house-diagram');
    const compact = lifestyle?.querySelector('.gene-compact-life-flow');
    const steps = compact ? [
      [lifestyleTitle], [lifestyle.querySelector('p')],
      ...Array.from(compact.querySelectorAll('.gene-compact-life-box'), box =>
        box.previousElementSibling ? [box.previousElementSibling, box] : [box])
    ] : lifestyle && diagram ? [
      [lifestyleTitle],
      ...[...lifestyle.querySelectorAll(':scope > .gene-lifestyle-lead')].map(el => [el]),
      [diagram.querySelector('.gene-house-roof')],
      [diagram.querySelector('.gene-house-head')],
      [diagram.querySelector('.gene-treatment-bar')],
      [diagram.querySelector('.gene-house-arrow')],
      ...[...diagram.querySelectorAll('.gene-habit-grid > .gene-habit-card')].map(el => [el]),
      [diagram.querySelector('.gene-foundation-bar')]
    ].map(group => group.filter(Boolean)).filter(group => group.length) : [];
    const parts = steps.flat();
    const symptomPage = document.body.classList.contains('symptom-page');
    const cards = [...document.querySelectorAll(selector)].filter(el => el !== lifestyle && !el.parentElement?.closest(selector));
    // Long sections can span several screens. Reveal each row as it comes into view.
    if (symptomPage) {
      cards.push(...document.querySelectorAll([
        '.gene-check-invite', 'body > .dizziness-links', '.symptoms-card', '.symptoms-case-link',
        '.atopic-hero-points > li', '.atopic-case1-compare__item', '.atopic-case-direct__card'
      ].join(',')));
    }
    setupMobileMotion(cards, lifestyle);
    const armed = new WeakMap();
    if (symptomPage) cards.forEach(el => armed.set(el, 'below'));
    const active = new Map();
    const waiting = 'data-gene-reveal-waiting';
    let frame = 0;
    let wheelScene = null;
    let wheelStage = null;
    let wheelStops = [];
    let wheelTop = 84;
    let wheelControlsHeight = 40;
    const firstStep = compact ? 2 : 3;
    const stepDistance = 110;
    const wheelRange = Math.max(0, steps.length - firstStep - 1) * stepDistance;
    let shown = 0;
    let wheelSkipped = false;
    let previous, next, progressLabel;
    const openWheelDemo = new URLSearchParams(location.search).get('wheel') === 'demo';
    let wheelReady = !openWheelDemo;
    if (openWheelDemo && 'scrollRestoration' in history) history.scrollRestoration = 'manual';
    let wheelSize = '';
    const wheelMotion = matchMedia('(min-width: 769px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)');
    const clampUnit = n => Math.min(1, Math.max(0, n));
    function revealThrough(count) {
      if (count === shown) return;
      // Keep visibility tied to position even after reversing or jumping several steps.
      steps.forEach((group, i) => {
        for (const part of group) {
          part.toggleAttribute('data-gene-wheel-visible', i < count);
        }
      });
      shown = count;
      progressLabel.textContent = Math.max(1, count - firstStep) + ' / ' + (steps.length - firstStep);
      previous.disabled = count <= firstStep + 1;
      next.disabled = count === steps.length;
    }
    function moveStep(direction) {
      if (!wheelScene) return;
      const step = Math.max(0, Math.min(steps.length - 1 - firstStep, shown - 1 - firstStep + direction));
      const top = wheelScene.getBoundingClientRect().top + scrollY - wheelTop;
      window.scrollTo({top: Math.ceil(top + step * stepDistance), behavior:'instant'});
      schedule();
    }
    function skipWheel() {
      // Restore the full, unpinned card so every line can be read at once.
      const y = wheelScene.getBoundingClientRect().top + scrollY;
      wheelSkipped = true;
      resetWheel();
      window.scrollTo({ top:y - wheelTop, behavior:'instant' });
      lifestyleTitle.tabIndex = -1;
      lifestyleTitle.focus({preventScroll:true});
    }
    function resetWheel() {
      if (!wheelScene) return;
      shown = 0;
      wheelScene.before(lifestyle);
      wheelScene.remove();
      wheelScene = null;
      wheelStage = null;
      wheelStops = [];
      wheelSize = '';
      lifestyle.scrollTop = 0;
      for (const part of parts) {
        part.removeAttribute('data-gene-wheel-part');
        part.removeAttribute('data-gene-wheel-visible');
      }
    }
    function setupWheel() {
      if (!lifestyle || !wheelRange || !wheelMotion.matches || wheelSkipped) { resetWheel(); return; }
      if (!wheelScene) {
        wheelScene = document.createElement('div');
        wheelScene.className = 'gene-wheel-scene';
        wheelStage = document.createElement('div');
        wheelStage.className = 'gene-wheel-stage';
        const controls = document.createElement('div');
        controls.className = 'gene-wheel-controls';
        const note = document.createElement('span');
        note.textContent = '\u30b9\u30af\u30ed\u30fc\u30eb\u3067\u9806\u306b\u8868\u793a';
        const skip = document.createElement('button');
        skip.type = 'button';
        skip.textContent = '\u3059\u3079\u3066\u8868\u793a';
        skip.addEventListener('click', skipWheel);
        const buttons = document.createElement('div');
        buttons.className = 'gene-wheel-buttons';
        previous = document.createElement('button');
        next = document.createElement('button');
        previous.type = next.type = 'button';
        previous.textContent = '前へ';
        next.textContent = '次へ';
        previous.disabled = true;
        previous.addEventListener('click', () => moveStep(-1));
        next.addEventListener('click', () => moveStep(1));
        progressLabel = document.createElement('span');
        progressLabel.setAttribute('aria-live', 'polite');
        buttons.append(previous, progressLabel, next, skip);
        controls.append(note, buttons);
        lifestyle.before(wheelScene);
        wheelScene.append(wheelStage);
        wheelStage.append(controls, lifestyle);
        lifestyle.classList.add('show');

        wheelScene.style.setProperty('--gene-wheel-range', wheelRange + 'px');
        for (const part of parts) part.setAttribute('data-gene-wheel-part', '');
        // Establish the hidden start style before a fast forward entry.
        getComputedStyle(parts[0]).filter;
      }
      const fixedHeader = document.querySelector('.gene-global-header');
      wheelTop = fixedHeader && ['fixed','sticky'].includes(getComputedStyle(fixedHeader).position)
        ? Math.ceil(fixedHeader.getBoundingClientRect().height) + 10 : 10;

      const column = wheelScene.getBoundingClientRect();
      wheelStage.style.setProperty('--gene-wheel-left', column.left.toFixed(2) + 'px');
      wheelStage.style.setProperty('--gene-wheel-width', column.width.toFixed(2) + 'px');
      const controls = wheelStage.firstElementChild;
      const controlGap = parseFloat(getComputedStyle(controls).marginBottom) || 0;
      wheelControlsHeight = Math.ceil(controls.getBoundingClientRect().height + controlGap) + 2;
      wheelScene.style.setProperty('--gene-wheel-card-max', Math.max(280, innerHeight - wheelTop - wheelControlsHeight - 12) + 'px');
      wheelScene.style.height = (wheelRange + wheelStage.offsetHeight) + 'px';
      // Center short diagrams and keep the last step reachable near the footer.
      const spare = Math.max(0, innerHeight - wheelTop - wheelStage.offsetHeight - 12);
      wheelTop += Math.round(spare / 2);
      const lastPosition = document.documentElement.scrollHeight - innerHeight;
      wheelTop = Math.max(wheelTop, Math.ceil(column.top + scrollY + wheelRange - lastPosition) + 1);
      wheelScene.style.setProperty('--gene-wheel-top', wheelTop + 'px');
      const max = Math.max(0, lifestyle.scrollHeight - lifestyle.clientHeight);
      const bounds = lifestyle.getBoundingClientRect();
      let last = 0;
      wheelStops = steps.map(step => {
        const bottom = Math.max(...step.map(n => {
          const shift = parseFloat(getComputedStyle(n).translate.split(' ')[1]) || 0;
          return n.getBoundingClientRect().bottom - shift - bounds.top + lifestyle.scrollTop;
        }));
        last = Math.min(max, Math.max(last, bottom - lifestyle.clientHeight + 25));
        return last;
      });
      wheelStops[wheelStops.length - 1] = max;
      wheelSize = innerWidth + 'x' + innerHeight;
    }
    function syncWheel() {
      if (!wheelScene) return;
      const offset = Math.round(wheelTop - wheelScene.getBoundingClientRect().top);
      const pinned = offset >= 0 && offset < wheelRange;
      const finished = offset >= wheelRange;
      if (wheelStage.hasAttribute('data-gene-wheel-pinned') !== pinned) wheelStage.toggleAttribute('data-gene-wheel-pinned', pinned);
      if (wheelStage.hasAttribute('data-gene-wheel-finished') !== finished) wheelStage.toggleAttribute('data-gene-wheel-finished', finished);
      const approach = Math.max(1, innerHeight - wheelTop - wheelControlsHeight);
      const progress = offset < 0 ? firstStep * clampUnit(1 + offset / approach)
        : firstStep + Math.min(offset, wheelRange) / stepDistance;
      const index = Math.floor(progress);
      revealThrough(index + 1);
      const from = wheelStops[index] || 0;
      const to = wheelStops[index + 1] ?? from;
      lifestyle.scrollTop = from + (to - from) * (progress - index);
    }
    const show = el => { armed.delete(el); el.removeAttribute(waiting); };
    const refresh = () => {
      frame = 0;
      const height = window.innerHeight;
      const small = window.innerWidth <= 768;
      const reduce = motion.matches || small;
      const edge = small ? 40 : 56;
      if (wheelReady) {
        if (!wheelSkipped && lifestyle && wheelMotion.matches && wheelSize !== innerWidth + 'x' + innerHeight) setupWheel();
        syncWheel();
      }
      for (const el of cards) {
        if (reduce || el.matches(':focus-within')) {
          show(el);
          active.get(el)?.cancel();
          continue;
        }
        if (active.has(el) && !symptomPage) continue;
        const rect = el.getBoundingClientRect();
        if (!rect.height) continue;
        if (rect.top >= height || rect.bottom <= 0) {
          active.get(el)?.cancel();
          active.delete(el);
          armed.set(el, rect.top >= height ? 'below' : 'above');
          if (!el.hasAttribute(waiting)) el.setAttribute(waiting, '');
          continue;
        }
        const from = armed.get(el);
        if (!from) continue;
        if (from === 'below' ? rect.top >= height - edge : rect.bottom <= edge) {
          if (!el.hasAttribute(waiting)) el.setAttribute(waiting, '');
          continue;
        }
        show(el);
        const distance = (small ? 12 : 20) * (from === 'below' ? 1 : -1);
        const effect = el.animate([
          { translate: '0 ' + distance + 'px', filter: 'opacity(0)' },
          { translate: '0 0', filter: 'opacity(1)' }
        ], { duration: 2000, easing: 'cubic-bezier(.22,.72,.25,1)' });
        active.set(el, effect);
        const cleanup = () => {
          if (active.get(el) === effect) active.delete(el);
          schedule();
        };
        effect.addEventListener('finish', cleanup, { once: true });
        effect.addEventListener('cancel', cleanup, { once: true });
      }
    };
    function schedule() {
      if (!frame) frame = requestAnimationFrame(refresh);
    }
    // Keep normal page scrolling outside the diagram and allow small trackpad deltas.
    window.addEventListener('wheel', event => {
      if (!wheelScene || !event.cancelable || event.ctrlKey || event.altKey || event.metaKey ||
          event.defaultPrevented || event.target.closest?.('input, textarea, select, [contenteditable="true"], nav')) return;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (horizontal && !wheelScene.contains(event.target)) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      const delta = (horizontal ? event.deltaX : event.deltaY) * unit;
      const offset = Math.round(wheelTop - wheelScene.getBoundingClientRect().top);
      if (!delta || (delta > 0 ? offset >= wheelRange || offset + delta < 0 : offset <= 0 || offset + delta > wheelRange)) return;
      const advance = offset < 0 ? -offset : offset > wheelRange ? wheelRange - offset :
        Math.max(-offset, -stepDistance, Math.min(delta, stepDistance, wheelRange - offset));
      if (horizontal || advance !== delta) {
        event.preventDefault();
        window.scrollBy({top:advance,behavior:'instant'});
      }
    }, {passive:false});
    document.addEventListener('keydown', event => {
      if (!wheelScene || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.key === 'Escape' && wheelStage.getBoundingClientRect().bottom > 0 &&
          wheelStage.getBoundingClientRect().top < innerHeight) skipWheel();
    });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('hashchange', schedule);
    document.addEventListener('toggle', schedule, true);
    document.addEventListener('focusin', event => {
      for (const el of cards) {
        if (!el.contains(event.target)) continue;
        show(el);
        active.get(el)?.cancel();
      }
    });
    wheelMotion.addEventListener?.('change', () => { setupWheel(); schedule(); });
    motion.addEventListener?.('change', schedule);
    const flows = document.querySelectorAll('#gene-first-visit-flow .gene-cvr-flow-grid');
    if (flows.length && 'IntersectionObserver' in window) {
      const desktop = matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)');
      const flowEffects = new WeakMap();
      function stopFlow(flow) {
        flowEffects.get(flow)?.forEach(effect => effect.cancel());
        flowEffects.delete(flow);
      }
      const observer = new IntersectionObserver(entries => {
        if (!desktop.matches) return;
        for (const {target: flow, isIntersecting} of entries) {
          stopFlow(flow);
          if (!isIntersecting || flow.closest(".gene-wheel-scene")) continue;
          const delays = [0,100,300,500];
          flowEffects.set(flow, Array.from(flow.children, (part, i) => part.animate(
            [{opacity:0,translate:'-26px 0'}, {opacity:1,translate:'0 0'}],
            {duration:650,delay:delays[i],fill:'backwards',easing:'cubic-bezier(.22,.72,.25,1)'}
          )));
        }
      });
      flows.forEach(flow => observer.observe(flow));
      desktop.addEventListener('change', () => {
        if (!desktop.matches) flows.forEach(stopFlow);
      });
    }
    const readyWheel = () => {
      wheelReady = true;
      setupWheel();
      if (openWheelDemo && wheelScene) {
        const entry = innerHeight - wheelControlsHeight - 34;
        const start = wheelScene.getBoundingClientRect().top + scrollY - entry;
        window.scrollTo({ top: start, behavior: 'instant' });

      } else if (openWheelDemo && lifestyle) {
        lifestyle.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      schedule();
    };
    if (document.fonts) document.fonts.ready.then(readyWheel);
    else window.addEventListener('load', readyWheel, { once: true });
    refresh();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
