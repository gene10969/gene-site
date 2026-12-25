
(function(){
  const questions = [
    { id:"sleep_onset", category:"sleep", text:"寝つきが悪い、または眠りが浅いと感じることがありますか？" },
    { id:"sleep_wakeup", category:"sleep", text:"夜中に目が覚める、朝起きても疲れが残ることがありますか？" },
    { id:"fatigue", category:"fatigue", text:"休んでも疲れが抜けにくいと感じることがありますか？" },
    { id:"morning", category:"fatigue", text:"朝起きるのがつらい、午前中に身体が重いことがありますか？" },
    { id:"stress", category:"stress", text:"気持ちが休まらず、緊張や不安を感じやすいですか？" },
    { id:"irritability", category:"stress", text:"以前よりイライラしやすい、または気分の波を感じますか？" },
    { id:"dizziness", category:"nerve", text:"めまい、ふらつき、頭がぼーっとする感覚がありますか？" },
    { id:"headache", category:"nerve", text:"頭痛、頭の重さ、首肩の強いこりを感じることがありますか？" },
    { id:"stomach", category:"digestive", text:"胃の不快感、吐き気、食欲の乱れを感じることがありますか？" },
    { id:"bowel", category:"digestive", text:"便秘や下痢、お腹の張りなど、腸の不調を感じることがありますか？" },
    { id:"breath", category:"breath", text:"呼吸が浅い、深呼吸がしづらい、息苦しさを感じることがありますか？" },
    { id:"palpitation", category:"circulation", text:"動悸、胸のざわつき、手足の冷えを感じることがありますか？" },
    { id:"sensitivity", category:"sensitivity", text:"音・光・においなどに敏感になったと感じることがありますか？" },
    { id:"weather", category:"sensitivity", text:"天気や気圧の変化で、体調が変わると感じることがありますか？" },
    { id:"skin", category:"skin", text:"肌のかゆみや肌荒れ、汗のかき方が気になることがありますか？" }
  ];

  const categoryMeta = {
    sleep:{ label:"睡眠", links:[ ["insomnia.html","不眠"], ["fatigue.html","慢性疲労"] ] },
    fatigue:{ label:"疲労", links:[ ["fatigue.html","慢性疲労"], ["orthostatic-dysregulation.html","起立性調節障害"] ] },
    stress:{ label:"緊張・気分", links:[ ["panic.html","パニック症状"], ["anxiety-disorder.html","不安障害"] ] },
    nerve:{ label:"めまい・頭痛", links:[ ["dizziness.html","めまい"], ["headache.html","頭痛"], ["tinnitus.html","耳鳴り"] ] },
    digestive:{ label:"お腹の調子", links:[ ["stomach-discomfort.html","胃の不快感"], ["nausea.html","吐き気"], ["ibs.html","過敏性腸症候群"], ["chronic-constipation.html","慢性便秘"] ] },
    breath:{ label:"呼吸", links:[ ["shortness-of-breath.html","息苦しさ"], ["throat-discomfort.html","喉の違和感"] ] },
    circulation:{ label:"動悸・冷え", links:[ ["palpitations.html","動悸"], ["coldness.html","冷え性"] ] },
    sensitivity:{ label:"音・光・天気", links:[ ["autonomic.html","自律神経失調症"], ["dizziness.html","めまい"] ] },
    skin:{ label:"肌・汗", links:[ ["atopic.html","アトピー・皮膚症状"] ] }
  };

  const optionLabels = ["ほとんどない", "たまにある", "よくある", "ほぼ毎日"];
  const resultDelay = 3000;
  const state = { current:0, answers:{} };
  const measureCheck = canMeasureCheck();
  let analyticsFrame;

  function canMeasureCheck(){
    if(location.origin !== "https://gene-seitai.com") return false;
    try{
      const internal = new URLSearchParams(location.search).get("internal");
      if(internal === "true") localStorage.setItem("internalUser", "true");
      if(internal === "false") localStorage.removeItem("internalUser");
      return localStorage.getItem("internalUser") !== "true";
    }catch(error){
      return false;
    }
  }

  function reportCheckEvent(name){
    if(!measureCheck) return;
    if(!analyticsFrame){
      // Keep the tag's automatic event listeners off the check document.
      const frame = document.createElement("iframe");
      frame.hidden = true;
      frame.title = "チェックの利用状況計測";
      frame.referrerPolicy = "no-referrer";
      frame.src = "assets/gene-check-analytics.html";
      analyticsFrame = new Promise(function(resolve){
        frame.addEventListener("load", function(){ resolve(frame.contentWindow); }, {once:true});
        document.body.appendChild(frame);
      });
    }
    analyticsFrame.then(function(target){ target.postMessage(name, location.origin); });
  }

  function $(selector){ return document.querySelector(selector); }
  function $all(selector){ return Array.prototype.slice.call(document.querySelectorAll(selector)); }
  function stars(level){
    return "★".repeat(level) + "☆".repeat(5-level);
  }
  function render(){
    const root = $("[data-gene-check]");
    if(!root) return;
    const concern = root.querySelector("#gene-check-concern");
    Object.keys(categoryMeta).forEach(function(key){
      concern.add(new Option(categoryMeta[key].label, key));
    });
    concern.add(new Option("その他", "other"));
    const form = root.querySelector("[data-gene-check-form]");
    const loading = root.querySelector("[data-gene-check-loading]");
    const submit = root.querySelector("[data-gene-check-submit]");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pending = null;
    let completed = false;
    let resultCueFrame = 0;
    let resultCueAnimation = null;
    function clearResultCue(){
      window.cancelAnimationFrame(resultCueFrame);
      resultCueFrame = 0;
      if(resultCueAnimation) resultCueAnimation.cancel();
      resultCueAnimation = null;
    }
    function cueResultButton(){
      clearResultCue();
      const lessMotion = reducedMotion.matches;
      submit.scrollIntoView({block:"center", inline:"nearest", behavior:lessMotion ? "instant" : "smooth"});
      if(lessMotion || typeof submit.animate !== "function") return;
      const deadline = window.performance.now() + 950;
      function highlightWhenVisible(now){
        if(submit.hidden || submit.disabled || pending || completed || reducedMotion.matches) return;
        const rect = submit.getBoundingClientRect();
        const nav = document.querySelector(".gene-journey-mobile-nav");
        const viewport = window.visualViewport;
        const viewportTop = viewport ? viewport.offsetTop : 0;
        const viewportBottom = viewport ? viewportTop + viewport.height : window.innerHeight;
        const navTop = nav && nav.getClientRects().length ? nav.getBoundingClientRect().top : viewportBottom;
        if(rect.top >= viewportTop + 8 && rect.bottom <= Math.min(navTop, viewportBottom) - 8){
          resultCueAnimation = submit.animate([
            {outline:"3px solid transparent", outlineOffset:"2px"},
            {outline:"3px solid #416757", outlineOffset:"4px"},
            {outline:"3px solid transparent", outlineOffset:"2px"}
          ], {duration:650, iterations:2, easing:"ease-in-out"});
        }else if(now < deadline){
          resultCueFrame = window.requestAnimationFrame(highlightWhenVisible);
        }
      }
      resultCueFrame = window.requestAnimationFrame(highlightWhenVisible);
    }
    const lineLink = root.querySelector("[data-gene-check-line]");
    const consultation = root.querySelector("#gene-check-consultation");
    lineLink.href += "?" + encodeURIComponent(consultation.value);
    lineLink.addEventListener("click", function(){
      if(completed) reportCheckEvent("quick_check_line_click");
    });
    root.querySelectorAll("[data-gene-check-copy]").forEach(function(button){
      const field = document.getElementById(button.dataset.geneCheckCopy);
      const status = button.nextElementSibling;
      button.addEventListener("click", async function(){
        if(!completed || !field.value) return;
        try{
          await navigator.clipboard.writeText(field.value);
          status.textContent = "コピーしました。";
        }catch(error){
          field.focus();
          field.select();
          status.textContent = "選択した文面を、端末のコピー操作でコピーしてください。";
        }
      });
    });
    function revealResult(){
      completed = true;
      showResult(root, reducedMotion.matches);
      reportCheckEvent("quick_check_complete");
    }
    loading.style.setProperty("--gene-check-loading-duration", resultDelay + "ms");
    const questionsWrap = root.querySelector("[data-gene-check-questions]");
    questionsWrap.innerHTML = questions.map(function(q, index){
      return '<section class="gene-check-question" data-question-index="'+index+'">' +
        '<p class="gene-check-question__count">質問 '+(index+1)+' / '+questions.length+'</p>' +
        '<h2 tabindex="-1">'+q.text+'</h2>' +
        '<div class="gene-check-options">' +
          optionLabels.map(function(label, value){
            return '<button type="button" data-answer="'+value+'">'+label+'</button>';
          }).join("") +
        '</div>' +
      '</section>';
    }).join("");
    update();
    questionsWrap.addEventListener("click", function(e){
      const btn = e.target.closest("[data-answer]");
      if(!btn || pending || completed || !btn.closest(".gene-check-question.is-active")) return;
      const value = Number(btn.getAttribute("data-answer"));
      const newlyCompleting = state.current === questions.length - 1 && submit.disabled;
      state.answers[questions[state.current].id] = value;
      if(state.current < questions.length - 1){
        state.current += 1;
      }
      update();
      if(e.detail === 0){
        const next = state.current === questions.length - 1 && !submit.disabled
          ? submit
          : questionsWrap.querySelector(".gene-check-question.is-active h2");
        if(next) next.focus({preventScroll:newlyCompleting});
      }
      if(newlyCompleting && !submit.disabled) cueResultButton();
    });
    const prev = root.querySelector("[data-gene-check-prev]");
    prev.addEventListener("click", function(e){
      if(!pending && !completed && state.current > 0){
        clearResultCue();
        state.current -= 1;
        update();
        const title = questionsWrap.querySelector(".gene-check-question.is-active h2");
        if(e.detail === 0 && title) title.focus();
      }
    });

    function stopWaiting(){
      if(!pending) return;
      window.clearTimeout(pending.timer);
      pending = null;
      loading.hidden = true;
      form.hidden = false;
      update();
    }
    function finishWaiting(run){
      if(pending !== run) return;
      stopWaiting();
      if(!document.hidden) revealResult();
    }
    submit.addEventListener("click", function(){
      if(submit.disabled || pending || completed || document.hidden) return;
      clearResultCue();
      prepareResult(root);
      if(reducedMotion.matches){
        revealResult();
      }else{
        const run = { timer:0 };
        pending = run;
        submit.disabled = true;
        form.hidden = true;
        loading.hidden = false;
        loading.focus();
        run.timer = window.setTimeout(function(){ finishWaiting(run); }, resultDelay);
      }
    });
    window.addEventListener("pagehide", function(){ clearResultCue(); stopWaiting(); });
    document.addEventListener("visibilitychange", function(){
      if(document.hidden){ clearResultCue(); stopWaiting(); }
    });
    reducedMotion.addEventListener("change", function(e){
      if(e.matches){
        clearResultCue();
        if(pending) finishWaiting(pending);
      }
    });

    root.querySelector("[data-gene-check-reset]").addEventListener("click", function(){
      stopWaiting();
      state.current = 0;
      state.answers = {};
      concern.value = "";
      completed = false;
      const resultEl = root.querySelector("[data-gene-check-result]");
      resultEl.classList.remove("is-active");
      setQuestionContextHidden(root, false);
      resultEl.querySelectorAll("details").forEach(function(details){ details.open = false; });
      resultEl.querySelectorAll('[role="status"]').forEach(function(status){ status.textContent = ""; });
      resultEl.querySelector("#gene-check-share-text").value = "";
      root.querySelector("[data-gene-check-main]").style.display = "block";
      update();
      concern.focus();
    });
  }
  function update(){
    const root = $("[data-gene-check]");
    if(!root) return;
    $all(".gene-check-question").forEach(function(el){ el.classList.remove("is-active"); });
    const active = root.querySelector("[data-question-index='"+state.current+"']");
    if(active) active.classList.add("is-active");
    const q = questions[state.current];
    if(q && active){
      active.querySelectorAll("[data-answer]").forEach(function(button){
        button.classList.toggle("is-selected", Number(button.dataset.answer) === state.answers[q.id]);
      });
    }
    const progress = root.querySelector("[data-gene-check-progress]");
    const answeredCount = Object.keys(state.answers).length;
    if(progress){
      progress.setAttribute("aria-valuenow", String(answeredCount));
      progress.setAttribute("aria-valuetext", answeredCount + "問回答済み、全" + questions.length + "問");
      const bar = progress.querySelector("span");
      if(bar) bar.style.width = Math.round((answeredCount / questions.length) * 100) + "%";
    }
    const prev = root.querySelector("[data-gene-check-prev]");
    if(prev) prev.hidden = state.current === 0;
    const submit = root.querySelector("[data-gene-check-submit]");
    submit.hidden = state.current !== questions.length - 1;
    submit.disabled = submit.hidden || answeredCount !== questions.length;
  }
  // 総合は全15問を同じ重みで集計。項目別の星を足し合わせない。
  function scoreAnswers(answers, concern){
    const groups = new Map();
    let total = 0;
    questions.forEach(function(q){
      const value = answers[q.id];
      total += value;
      if(!groups.has(q.category)){
        groups.set(q.category, {key:q.category, score:0, max:0, hits:[]});
      }
      const item = groups.get(q.category);
      item.max += 3;
      item.score += value;
      if(value > 0) item.hits.push(q.id);
    });
    const ranked = Array.from(groups.values()).filter(item => item.score > 0);
    ranked.forEach(function(item){
      item.ratio = item.score / item.max;
      // 1問の項目は4通り。2問の項目と同じ回答割合には同じ星を付ける。
      item.level = item.max === 3 ? [0,2,4,5][item.score] : [0,1,2,3,4,4,5][item.score];
      item.hits.sort((a,b) => answers[b] - answers[a]);
    });
    ranked.sort((a,b) => b.ratio - a.ratio ||
      Number(b.key === concern) - Number(a.key === concern) || b.hits.length - a.hits.length);
    const top = ranked.slice(0,3);
    const ties = ranked.slice(3).filter(item => item.ratio === top[2].ratio);
    return {level:Math.ceil(total * 5 / (questions.length * 3)), top, ties, concern};
  }

  const overallComments = [
    "今回はすべて「ほとんどない」でした。普段の生活で特に困っていなければ、当院にお越しいただく必要はありません。",
    "この結果だけで、当院に急いでお越しいただく必要はありません。星が少なくても、気になることがあれば、どんなときに困るかを振り返ってみてください。",
    "この結果だけで、当院に急いでお越しいただく必要はありません。調子のよい日と気になる日の違いを、少し意識してみてください。",
    "普段の生活で、いちばん困っているのはどんなことですか？　「朝の支度に時間がかかる」など、気になることが続くなら、先延ばしにせずLINEでお聞かせください。",
    "いくつか気になることが重なっているようです。生活で困ることが続いているなら、今の体の状態を振り返る時間を作ってみませんか？　初回は、普段の姿勢や呼吸、眠りを一緒に確認します。",
    "いろいろなことが気になると、どこから話せばいいか迷いますよね。普段の生活で困ることが続いているなら、その悩みを先延ばしにせずご相談ください。初回は、82項目のチェックをもとに、一日の過ごし方と体調の変化を一緒に振り返ります。"
  ];

  // 選ばれた悩みと、実際に回答のあった別の設問を結び付ける。
  const prompts = {
    sleep_onset:"寝つきにくかったり、眠りが浅かったりする",
    sleep_wakeup:"夜中に目が覚めたり、朝まで疲れが残ったりする",
    fatigue:"休んでも疲れが抜けにくい",
    morning:"朝から体が重い",
    stress:"緊張がなかなかほぐれない",
    irritability:"気分の波を感じる",
    dizziness:"ふらついたり、頭がぼんやりしたりする",
    headache:"頭の重さや首・肩のこりを感じる",
    stomach:"胃の調子や食欲がいつもと違う",
    bowel:"お腹の張りや便通が気になる",
    breath:"呼吸が浅いと感じる",
    palpitation:"胸のドキドキや手足の冷えが気になる",
    sensitivity:"音や光、においが気になる",
    weather:"天気の変化で体調が揺らぐ",
    skin:"肌の調子や汗のかき方が気になる"
  };

  function reflection({top, concern}){
    const primary = concern || (top[0] && top[0].key);
    const other = top.find(item => item.key !== primary);
    const topic = primary === "other" ? "いちばんのお悩み" : primary && "「"+categoryMeta[primary].label+"」";
    if(!other){
      if(!concern) return "";
      if(!top.length) return topic+"について、今回の質問では拾いきれなかったことはありますか？　星の数にかかわらず、ご自身が困っていることを大切にしてください。";
      return topic+"が気になる日と、楽に過ごせた日を一日ずつ思い出してみてください。前の日の過ごし方に違いはありましたか？";
    }
    const intro = concern && top[0].key !== concern && concern !== "other"
      ? "いちばん気になる"+topic+"に加えて、「"+categoryMeta[other.key].label+"」にも目を向けてみましょう。"
      : "";
    const observation = prompts[other.hits[0]];
    if(primary === "sleep"){
      return (intro || "「睡眠」と「"+categoryMeta[other.key].label+"」を一緒に振り返ってみましょう。") + observation+"日は、前の晩の眠りに何か違いはありましたか？";
    }
    const subject = primary === "other" ? "お悩みを感じる日" : topic+"が気になる日";
    return intro + subject+"と、"+observation+"日は重なりますか？";
  }

  // 同じ項目のもう一方が0点なら、該当した質問だけを取り上げる。
  const singleComments = {
    sleep_onset:"布団に入ってから、なかなか寝つけない夜はありますか？　すっと眠れた日は、寝る前に何をしていたか思い出してみてください。",
    sleep_wakeup:"夜中に目が覚めた日や、朝すっきり起きられなかった日は、日中の眠気や疲れ方に違いがありますか？",
    fatigue:"忙しかった日のあとと、ゆっくりできた日のあとで、疲れの残り方に違いはありますか？",
    morning:"朝、目は覚めても、なかなか体が動かないことはありませんか？　何時ごろから動きやすくなるかも、振り返る手がかりになります。",
    stress:"一日の用事が終わっても、肩に力が入っていませんか？　最近、ほっとできたのはどんな時間でしたか？",
    irritability:"気持ちに余裕がなくなったとき、直前まで何をしていましたか？　予定の詰まり方や、休憩を取れたかどうかも振り返ってみてください。",
    dizziness:"ふらついたり、頭がぼんやりしたりするのは、立ち上がったときですか？　それとも、しばらく動いたあとですか？",
    headache:"頭や首、肩のあたりが気になるのは、朝起きたときですか？　それとも、長く同じ姿勢で過ごしたあとですか？",
    stomach:"胃の調子や食欲がいつもと違う日は、食事の前と後でどんな違いがありますか？",
    bowel:"お腹の張りや便通が気になるのは、朝の出かける前ですか？　それとも、外出中や食後ですか？",
    sensitivity:"いつもは平気な音や光、においが気になる日はありますか？　人混みを離れたあとにどう感じるかも、振り返ってみてください。",
    weather:"天気が崩れる前と、雨が降り始めたあとでは、どちらで体調の変化に気づくことが多いですか？"
  };

  const categoryComments = {
    sleep:{
      2:"夜中に目が覚めたあと、もう一度眠りにつくまで時間がかかることはありますか？",
      3:"「ちゃんと寝たはずなのに、もう疲れている」。そんな朝はありませんか？　寝る時間は同じでも、夜中に目が覚めた回数で、朝のすっきり感は変わりますか？",
      4:"眠れない日が重なると、翌日の予定まで心配になりますよね。寝つくまでと、夜中に目が覚めたあとでは、どちらが長く感じますか？",
      5:"夜中に目が覚めて、時計を見るたびに「あと何時間眠れるかな？」と考えていませんか？　少しでもぐっすり眠れた夜は、寝る前にどんなふうに過ごしていましたか？"
    },
    fatigue:{
      2:"いつもと同じように過ごしても、翌朝まで疲れが残る日があるようですね。忙しかった日のあとと、ゆっくりできた日のあとで違いはありますか？",
      3:"朝、目は覚めても、なかなか体が動かないことはありませんか？　「起きてから出かけるまでがしんどい」など、疲れを感じる時間帯も手がかりになります。",
      4:"休日にゆっくりしたはずなのに、週の始めから体が重い。そんな日は、仕事のある日と休みの日で、起きる時間や疲れ方がどう違うかを比べてみてください。",
      5:"買い物から帰ると、荷物を片づける前にひと休みしたくなる。そんな日はありませんか？　少し休むと楽になるか、翌朝まで疲れが残るかも振り返ってみてください。"
    },
    stress:{
      2:"忙しい日がひと段落しても、気持ちがすぐには切り替わらないことがあります。最近、ほっとできたのはどんな時間でしたか？",
      3:"家に帰っても仕事のことが頭から離れない、ちょっとしたことで気持ちが揺れる。そんな日は、ひと息つく時間を取れていましたか？",
      4:"気を張る時間が長いと、家に帰っても肩に力が入っていることがあります。ふっと力が抜けるのは、何をしているときですか？",
      5:"一日の用事が終わっても、気づくと奥歯をかみしめたり、肩に力が入ったりしていませんか？　気持ちの変化を言葉にしにくいときは、体の感覚にも目を向けてみてください。"
    },
    nerve:{
      2:"ふらつきや頭の重さが気になったとき、何をしていましたか？　立ち上がったときや、画面を長く見たあとなど、思い当たる場面はありますか？",
      3:"「ふわっと足元が揺れる」「夕方になると頭が重い」。人によって、感じ方はさまざまです。最近気になったのは、どんな感覚ですか？",
      4:"めまいや頭痛が気になって、外出や仕事の予定を変えたことはありますか？　直前に何をしていたかも、振り返る手がかりになります。",
      5:"「出かけたいけれど、途中でまたふらついたらどうしよう」と迷うことはありませんか？　めまいや頭痛が気になる日には、首や肩のこり方にも違いがありますか？"
    },
    digestive:{
      2:"食後に胃が重くなったり、出かける前にお腹が気になったりすることはありますか？",
      3:"食事のあとに胃が重い、便秘でお腹が張る。いちばん困るのはどんなときですか？",
      4:"「外食を楽しめない」「出先でまずトイレを探してしまう」。お腹の調子に合わせて予定を立てることはありますか？",
      5:"食事や外出のたびに、お腹のことが気になっていませんか？　朝なかなか家を出られない、外で食事を取りづらいなど、普段の生活で困る場面を思い出してみてください。"
    },
    breath:{
      2:"ふとしたときに、呼吸が浅いと感じることがあるようです。最近そう感じたのは、体を動かしたあとですか？　それとも、座っているときですか？",
      4:"仕事や家事に集中しているとき、肩が上がって、息が浅くなっていることはありませんか？",
      5:"呼吸のしづらさが気になるのは、一日のうちでどんなときですか？　体を動かしているときと、座っているときで違いはありますか？"
    },
    circulation:{
      2:"ときどき気になるのは、胸がドキドキする感じですか？　それとも、手足の冷えですか？",
      4:"「布団に入っても足が冷たい」「人前で話すときに胸がドキドキする」。どんな場面がいちばん気になりますか？",
      5:"手足の冷えや胸のドキドキが気になって、なかなか寝つけない夜はありませんか？　昼間と夜で、気になり方に違いはありますか？"
    },
    sensitivity:{
      2:"いつもは平気な音が気になる日や、雨の前に体が重く感じる日が、ときどきあるかもしれません。最近、そんな日はありましたか？",
      3:"「明るい店にいると疲れる」「天気が崩れる前に頭が重い」。こんなふうに、どこで何を感じたかが分かると、体調の変化を一緒に振り返りやすくなります。",
      4:"人混みや明るい場所を避けたり、天気予報を見て予定を変えたりしていませんか？　いつもより楽に過ごせる場所や時間帯はありますか？",
      5:"「雨の日でもいつもどおりに出かけたい」「にぎやかな場所で友人と食事を楽しみたい」。体調を気にせずにできたらいいなと思うことはありますか？"
    },
    skin:{
      2:"肌の調子や汗のかき方が気になった日の夜は、いつもどおり眠れましたか？",
      4:"「夜になるとかゆくて眠れない」「汗をかくと肌が気になって、運動をためらう」。肌の調子で、いつもの過ごし方が変わることはありますか？",
      5:"かゆみで何度も目が覚めたり、汗が気になって外出をためらったりしていませんか？　肌の調子が気になる日と落ち着いている日では、眠りや翌朝の疲れ方に違いがありますか？"
    }
  };

  function categoryComment(item){
    if(item.max === 6 && item.hits.length === 1) return singleComments[item.hits[0]];
    return categoryComments[item.key][item.level];
  }

  // Keep sentences together when they fit, and allow long sentences to wrap.
  function resultSentences(text){
    return text.replace(/([。！？]　?)(?![」』])/g, "$1\n").split("\n").filter(Boolean).map(sentence => {
      const span = document.createElement("span");
      span.className = "gene-result-sentence";
      span.textContent = sentence;
      return span;
    });
  }

  function prepareResult(root){
    const concern = root.querySelector("#gene-check-concern").value;
    const report = scoreAnswers(state.answers, concern);
    const {level, top, ties} = report;
    const result = root.querySelector("[data-gene-check-result]");
    result.querySelector("[data-gene-check-stars]").textContent = stars(level);
    result.querySelector("[data-gene-check-total]").textContent = level + " / 5";
    result.querySelector("[data-gene-check-summary]").replaceChildren(...resultSentences(overallComments[level]));
    const insight = result.querySelector("[data-gene-check-reflection]");
    const message = reflection(report);
    insight.hidden = !message;
    insight.querySelector("p").replaceChildren(...resultSentences(message || ""));
    const bars = result.querySelector("[data-gene-check-bars]");
    bars.hidden = !top.length;
    bars.innerHTML = top.map(function(item){
      const label = categoryMeta[item.key].label;
      return '<div class="gene-check-bar-row">' +
        '<div class="gene-check-bar-label">'+label+'</div>' +
        '<div class="gene-check-bar-track" aria-hidden="true"><div class="gene-check-bar-fill" style="width:'+Math.round(item.ratio * 100)+'%"></div></div>' +
        '<div class="gene-check-bar-stars" role="img" aria-label="5つ星のうち'+item.level+'つ">'+stars(item.level)+'</div>' +
      '</div>';
    }).join("");
    const tieMessage = ties.length ? ties.map(item => categoryMeta[item.key].label).join("、")+"も、3番目の項目と同点です。" : "";
    const tieNote = result.querySelector("[data-gene-check-ties]");
    tieNote.hidden = !ties.length;
    tieNote.replaceChildren(...ties.map((item, index) => {
      const span = document.createElement("span");
      span.className = "gene-tie-category";
      span.textContent = categoryMeta[item.key].label + (index < ties.length - 1 ? "、" : "も、");
      return span;
    }));
    if (ties.length) tieNote.append("3番目の項目と同点です。");
    const resultText = result.querySelector("[data-gene-check-result-text]");
    resultText.hidden = !top.length;
    resultText.replaceChildren(...top.map(item => {
      const p = document.createElement("p");
      const label = document.createElement("strong");
      label.textContent = categoryMeta[item.key].label;
      p.append(label, document.createElement("br"), ...resultSentences(categoryComment(item)));
      return p;
    }));
    result.querySelectorAll(".gene-check-meaning p, .gene-check-result-note").forEach(p => {
      p.replaceChildren(...resultSentences(p.textContent));
    });
    const selected = concern && (concern === "other" ? "その他" : categoryMeta[concern].label);
    result.querySelector("#gene-check-share-text").value = [
      "gene オリジナル15問チェックの結果",
      "15問の当てはまり具合 "+stars(level)+"（"+level+"/5）",
      selected && "いちばん気になること："+selected,
      ...top.map(item => categoryMeta[item.key].label+"："+stars(item.level)+"（"+item.level+"/5）"),
      tieMessage
    ].filter(Boolean).join("\n");
    const related = result.querySelector("[data-gene-check-related]");
    const keys = top.map(item => item.key);
    if(categoryMeta[concern] && !keys.includes(concern)) keys.unshift(concern);
    const seen = new Set();
    const links = keys.flatMap(key => categoryMeta[key].links).filter(function(link){
      if(seen.has(link[0])) return false;
      seen.add(link[0]);
      return true;
    }).slice(0,5);
    related.hidden = !links.length;
    related.innerHTML = links.length ? '<p class="gene-check-related-title">気になる症状について読む</p>' +
      links.map(link => '<a href="'+link[0]+'">'+link[1]+'</a>').join("") : "";
  }

  function setQuestionContextHidden(root, hide){
    root.ownerDocument.querySelectorAll("[data-gene-check-context]").forEach(function(element){
      element.hidden = hide;
    });
  }

  function showResult(root, reducedMotion){
    setQuestionContextHidden(root, true);
    root.querySelector("[data-gene-check-main]").style.display = "none";
    const resultEl = root.querySelector("[data-gene-check-result]");
    resultEl.classList.add("is-active");
    resultEl.querySelector("h2").focus({preventScroll:true});
    const header = root.ownerDocument.querySelector(".gene-global-header");
    const headerBottom = header && window.getComputedStyle(header).position === "fixed"
      ? header.getBoundingClientRect().bottom : 0;
    const viewportTop = window.visualViewport ? window.visualViewport.offsetTop : 0;
    const topInset = Math.max(headerBottom, viewportTop, 0) + 16;
    window.scrollTo({
      top: Math.max(0, resultEl.getBoundingClientRect().top + window.pageYOffset - topInset),
      behavior: reducedMotion ? "instant" : "smooth"
    });
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", render);
  }else{
    render();
  }
})();
