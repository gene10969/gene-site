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
  let notice;
  let noticeTitle;
  let lightButton;
  let darkButton;
  let noticeTimer;
  let updateNightPhoto;

  function applyTheme(){
    const dark=choice==="dark" || (choice!=="light" && systemDark.matches);
    stylesheet.media=choice==="dark" ? mobileQuery :
      choice==="light" ? "not all" : mobileQuery+" and "+systemDark.media;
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
    notice.hidden=!mobile.matches || (!until && !dark);
    noticeTitle.hidden=!until || dismissedUntil===until;
    darkButton.hidden=!until;
    lightButton.setAttribute("aria-pressed",String(!dark));
    darkButton.setAttribute("aria-pressed",String(dark));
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
    notice=document.createElement("section");
    notice.className="gene-night-notice";
    notice.hidden=true;
    notice.setAttribute("aria-labelledby","gene-display-brightness-label");
    notice.innerHTML=
      '<strong class="gene-night-notice__title" hidden>画面がまぶしく感じる方へ</strong>'+
      '<div class="gene-night-notice__actions" role="group" aria-labelledby="gene-display-brightness-label">'+
        '<span id="gene-display-brightness-label">表示の明るさ</span>'+
        '<button type="button" aria-pressed="false"><span class="gene-night-notice__check" aria-hidden="true">✓</span>明るめ</button>'+
        '<button type="button" aria-pressed="false"><span class="gene-night-notice__check" aria-hidden="true">✓</span>暗め</button>'+
      '</div>';
    header.after(notice);

    noticeTitle=notice.querySelector(".gene-night-notice__title");
    [lightButton,darkButton]=notice.querySelectorAll("button");
    lightButton.addEventListener("click",function(){ chooseTheme("light"); });
    darkButton.addEventListener("click",function(){ chooseTheme("dark"); });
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
