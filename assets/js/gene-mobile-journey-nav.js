(function(){
  "use strict";

  if(document.querySelector(".gene-journey-mobile-nav")) return;

  const LINE_URL="https://lin.ee/6bBKc67";
  const HOME_URL=location.protocol==="file:" || location.hostname.endsWith("github.io") ? "index.html" : "/";
  const sourcePage=location.pathname.split("/").pop() || "index.html";

  const symptomGroups=[
    {title:"よく見られる不調",links:[
      ["めまい","dizziness.html"],["不眠","insomnia.html"],
      ["頭痛","headache.html"],["動悸","palpitations.html"],
      ["慢性疲労","fatigue.html"],["パニック症状","panic.html"],
      ["不安障害","anxiety-disorder.html"],["吐き気","nausea.html"]
    ]},
    {title:"自律神経に関わる不調",links:[
      ["自律神経失調症","autonomic.html"],["起立性調節障害","orthostatic-dysregulation.html"],
      ["息苦しさ","shortness-of-breath.html"],["喉の違和感","throat-discomfort.html"],
      ["PMS","pms.html"],["冷え性","coldness.html"]
    ]},
    {title:"胃腸・皮膚・その他",links:[
      ["過敏性腸症候群","ibs.html"],["慢性便秘","chronic-constipation.html"],
      ["胃の不快感","stomach-discomfort.html"],["アトピー・皮膚症状","atopic.html"],
      ["耳鳴り","tinnitus.html"]
    ]},
    {title:"痛み・身体の不調",links:[
      ["顎関節症","tmj.html"],["腱鞘炎","tenosynovitis.html"],
      ["足底筋膜炎","plantar-fasciitis.html"]
    ]}
  ];

  function track(eventName,parameters){
    if(!window.geneMeasurementPolicy?.allowsMeasurement() || typeof window.gtag!=="function") return;
    window.gtag("event",eventName,Object.assign({
      event_category:"index_journey",
      source_page:sourcePage
    },parameters||{}));
  }

  const backdrop=document.createElement("div");
  backdrop.className="gene-journey-drawer-backdrop";
  backdrop.hidden=true;

  const drawer=document.createElement("section");
  drawer.className="gene-journey-drawer";
  drawer.id="gene-journey-drawer";
  drawer.hidden=true;
  drawer.setAttribute("aria-modal","true");
  drawer.setAttribute("role","dialog");

  const nav=document.createElement("nav");
  nav.className="gene-journey-mobile-nav";
  nav.setAttribute("aria-label","スマホ下部固定メニュー");
  nav.innerHTML=
    '<a href="'+HOME_URL+'"><span aria-hidden="true">⌂</span><small>ホーム</small></a>'+
    '<button type="button" aria-controls="gene-journey-drawer" aria-expanded="false"><span aria-hidden="true">＋</span><small>症状</small></button>'+
    '<a href="menu.html"><span aria-hidden="true">◇</span><small>料金</small></a>'+
    '<a href="access.html"><span aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg></span><small>アクセス</small></a>'+
    '<a href="'+LINE_URL+'" class="gene-mobile-line" target="_blank" rel="noopener"><span aria-hidden="true">↗</span><small>LINE<wbr>相談</small></a>';

  document.body.appendChild(backdrop);
  document.body.appendChild(drawer);
  document.body.appendChild(nav);

  const root=document.documentElement;
  root.classList.add("gene-journey-nav-ready");
  function updateNavHeight(){
    if(nav.offsetHeight){
      root.style.setProperty("--gene-journey-nav-height", nav.offsetHeight+"px");
    }
  }
  updateNavHeight();
  if("ResizeObserver" in window){
    new ResizeObserver(updateNavHeight).observe(nav,{box:"border-box"});
  }

  const symptomLinks=symptomGroups.map(function(group){
    const links=group.links.map(function(item){
      return '<a href="'+item[1]+'">'+item[0]+'</a>';
    }).join("");
    return '<section class="gene-drawer-symptom-group"><h3>'+group.title+'</h3><div class="gene-drawer-symptom-links">'+links+'</div></section>';
  }).join("");

  const trigger=nav.querySelector('button[aria-controls="gene-journey-drawer"]');
  const view="symptoms";
  drawer.setAttribute("aria-labelledby","gene-drawer-title");
  drawer.innerHTML=
    '<div class="gene-drawer-heading"><div><h2 id="gene-drawer-title">症状から探す</h2></div><button type="button" class="gene-drawer-close" aria-label="閉じる">×</button></div>'+
    '<div class="gene-drawer-symptom-list">'+symptomLinks+'</div>'+
    '<a href="symptoms.html" class="gene-drawer-all-link">症状別ページをすべて見る</a>';

  let closeTimer;
  const close=drawer.querySelector(".gene-drawer-close");

  function closeDrawer(restoreFocus){
    drawer.classList.remove("is-open");
    backdrop.classList.remove("is-open");
    document.body.classList.remove("gene-drawer-open");
    trigger.setAttribute("aria-expanded","false");
    clearTimeout(closeTimer);
    closeTimer=window.setTimeout(function(){
      drawer.hidden=true;
      backdrop.hidden=true;
    },240);
    if(restoreFocus!==false) trigger.focus({preventScroll:true});
  }

  function openDrawer(){
    clearTimeout(closeTimer);
    drawer.hidden=false;
    backdrop.hidden=false;
    window.requestAnimationFrame(function(){
      if(trigger.getAttribute("aria-expanded")!=="true") return;
      drawer.classList.add("is-open");
      backdrop.classList.add("is-open");
    });
    document.body.classList.add("gene-drawer-open");
    trigger.setAttribute("aria-expanded","true");
    drawer.scrollTop=0;
    track("mobile_drawer_open",{drawer_view:view});
    close.focus({preventScroll:true});
  }

  trigger.addEventListener("click",function(){
    if(trigger.getAttribute("aria-expanded")==="true") closeDrawer();
    else openDrawer();
  });
  close.addEventListener("click",closeDrawer);
  drawer.querySelectorAll("a").forEach(function(link){
    link.addEventListener("click",function(){
      track("mobile_drawer_link_click",{
        drawer_view:view,
        link_text:link.textContent.trim(),
        link_url:link.getAttribute("href")
      });
      closeDrawer(false);
    });
  });

  nav.querySelectorAll("a").forEach(function(link){
    const destination=new URL(link.href);
    if(destination.origin===location.origin &&
       (destination.pathname===location.pathname ||
        sourcePage==="index.html" && link.getAttribute("href")===HOME_URL)){
      link.setAttribute("aria-current","page");
    }
    link.addEventListener("click",function(){
      track("journey_mobile_nav_click",{
        link_text:String(link.textContent||"").replace(/\s+/g," ").trim(),
        link_url:link.getAttribute("href")
      });
    });
  });

  backdrop.addEventListener("click",closeDrawer);
  document.addEventListener("keydown",function(event){
    if(event.key==="Escape" && !drawer.hidden) closeDrawer();
  });

  document.addEventListener("click",function(event){
    const target=event.target instanceof Element ? event.target : null;
    const link=target ? target.closest('a[href^="check.html"]') : null;
    if(!link || link.closest(".gene-journey-drawer") || link.target==="_blank" || event.defaultPrevented) return;
    event.preventDefault();
    window.location.assign(link.href);
  },true);
})();
