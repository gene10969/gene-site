(function(){
  "use strict";

  const stylesheet=document.getElementById("gene-mobile-dark-styles");
  const mobileQuery="(max-width: 768px)";
  const mobile=matchMedia(mobileQuery);
  const systemDark=matchMedia("(prefers-color-scheme: dark)");
  const themeKey="gene-display-theme";
  const dismissalKey="gene-night-notice-until";
  const japanOffset=9*60*60*1000;

  function read(key){
    try { return localStorage.getItem(key); } catch(error) { return null; }
  }

  function save(key,value){
    try { localStorage.setItem(key,value); } catch(error) {}
  }

  let choice=read(themeKey);
  let dismissedUntil=Number(read(dismissalKey));
  let toggle;
  let notice;
  let noticeTimer;
  let updateNightPhoto;

  function applyTheme(){
    const dark=choice==="dark" || (choice!=="light" && systemDark.matches);
    stylesheet.media=choice==="dark" ? mobileQuery :
      choice==="light" ? "not all" : mobileQuery+" and "+systemDark.media;
    if(toggle){
      toggle.textContent=dark ? "明るく戻す" : "暗めで見る";
      toggle.style.display=mobile.matches && (dark || nextMorning()) ? "" : "none";
    }
    if(updateNightPhoto) updateNightPhoto();
    return dark;
  }

  function dateInJapan(){
    return new Date(Date.now()+japanOffset);
  }

  function nextMorning(){
    const japanTime=dateInJapan();
    const hour=japanTime.getUTCHours();
    if(hour>=6 && hour<23) return 0;
    if(hour>=23) japanTime.setUTCDate(japanTime.getUTCDate()+1);
    japanTime.setUTCHours(6,0,0,0);
    return japanTime.getTime()-japanOffset;
  }

  function nextNightStart(){
    const japanTime=dateInJapan();
    japanTime.setUTCHours(23,0,0,0);
    return japanTime.getTime()-japanOffset;
  }

  function setupNightPhoto(){
    const photo=document.querySelector("#gene-first-visit-flow img[data-gene-night-src]");
    if(!photo) return;

    const originalSrc=photo.getAttribute("src");
    const originalAlt=photo.alt;
    const {geneNightSrc, geneNightAlt}=photo.dataset;
    const nightImage=new Image();
    let photoTimer;

    function restoreOriginal(){
      if(photo.getAttribute("src")!==geneNightSrc) return;
      photo.src=originalSrc;
      photo.alt=originalAlt;
    }

    function updatePhoto(){
      clearTimeout(photoTimer);
      if(!mobile.matches || choice==="light"){
        restoreOriginal();
        return;
      }

      const until=nextMorning();
      if(choice==="dark" || until){
        if(!nightImage.src){
          nightImage.src=geneNightSrc;
        }else if(nightImage.complete && nightImage.naturalWidth && photo.getAttribute("src")!==geneNightSrc){
          photo.src=geneNightSrc;
          photo.alt=geneNightAlt;
        }
      }else{
        restoreOriginal();
      }

      if(choice!=="dark"){
        const nextChange=until || nextNightStart();
        photoTimer=setTimeout(updatePhoto,Math.max(1,nextChange-Date.now()));
      }
    }

    nightImage.addEventListener("load",updatePhoto);
    photo.addEventListener("error",restoreOriginal);
    mobile.addEventListener("change",updatePhoto);
    window.addEventListener("pageshow",updatePhoto);
    updatePhoto();
    return updatePhoto;
  }

  function refreshDisplay(){
    const dark=applyTheme();
    clearTimeout(noticeTimer);
    if(!notice) return;
    const until=nextMorning();
    notice.hidden=dark || !mobile.matches || !until || dismissedUntil===until;
    if(mobile.matches){
      const nextChange=until || nextNightStart();
      noticeTimer=setTimeout(refreshDisplay,Math.max(1,nextChange-Date.now()));
    }
  }

  function chooseTheme(theme){
    choice=theme;
    save(themeKey,theme);
    const until=nextMorning();
    if(until){
      dismissedUntil=until;
      save(dismissalKey,String(until));
    }
    refreshDisplay();
  }

  applyTheme();
  systemDark.addEventListener("change",refreshDisplay);
  mobile.addEventListener("change",refreshDisplay);

  document.addEventListener("gene:header-mounted",function(event){
    const header=event.detail;
    toggle=document.createElement("button");
    toggle.type="button";
    toggle.className="gene-theme-toggle";
    header.querySelector(".gene-global-header__toggle").before(toggle);

    notice=document.createElement("section");
    notice.className="gene-night-notice";
    notice.hidden=true;
    notice.setAttribute("aria-labelledby","gene-night-notice-title");
    notice.innerHTML=
      '<strong id="gene-night-notice-title">夜、画面がまぶしく感じる方へ</strong>'+
      '<p>端末の設定を変えずに、このサイトだけ暗めに表示できます。</p>'+
      '<div class="gene-night-notice__actions">'+
        '<button type="button">暗めで見る</button>'+
        '<button type="button">閉じる</button>'+
      '</div>';
    header.after(notice);

    toggle.addEventListener("click",function(){
      chooseTheme(applyTheme() ? "light" : "dark");
    });
    const [darkButton,closeButton]=notice.querySelectorAll("button");
    darkButton.addEventListener("click",function(){ chooseTheme("dark"); });
    closeButton.addEventListener("click",function(){
      const until=nextMorning();
      if(until){
        dismissedUntil=until;
        save(dismissalKey,String(until));
      }
      refreshDisplay();
    });
    function mountPhoto(){
      updateNightPhoto=setupNightPhoto();
      refreshDisplay();
    }
    if(document.readyState==="loading"){
      document.addEventListener("DOMContentLoaded",mountPhoto,{once:true});
      refreshDisplay();
    }else{
      mountPhoto();
    }
  },{once:true});

  window.addEventListener("pageshow",function(event){
    if(event.persisted){
      choice=read(themeKey) ?? choice;
      dismissedUntil=Number(read(dismissalKey) ?? dismissedUntil);
    }
    refreshDisplay();
  });

  window.addEventListener("focus",refreshDisplay);
  document.addEventListener("visibilitychange",function(){
    if(!document.hidden) refreshDisplay();
  });

  window.addEventListener("storage",function(event){
    if(event.key===themeKey) {
      choice=event.newValue;
      refreshDisplay();
    }
    if(event.key===dismissalKey){
      dismissedUntil=Number(event.newValue);
      refreshDisplay();
    }
  });
})();
