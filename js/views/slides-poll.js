/**
 * MENTIX — Asistente de Diapositivas Interactivas en Vivo
 * Paso 1: Elegir tipo (Encuesta de Escalas o Nube de Palabras)
 * Paso 2: Título, Descripción Breve y Portada
 * Paso 3: Crear y Presentar Diapositivas en Vivo (Presentador + Votante + Tiempo Real)
 */
window.SlidesPollView = {
  pin: '',
  mode: 'wizard', // 'wizard' | 'studio' | 'fullscreen' | 'vote'
  wizardStep: 1, // 1 | 2
  selectedType: 'scales', // 'scales' | 'wordcloud'
  deckMeta: {
    title: '',
    shortDesc: '',
    coverUrl: 'assets/projects_ui/card_data_gov.png'
  },
  activeSlideIndex: 0,
  slides: [],
  votesBySlide: {}, // { [slideId]: { [voterId]: { values?, words?, ts } } }
  voterDraft: {},
  voterSkipped: {},
  hasVotedCurrentSlide: false,
  showAddMenu: false,
  showFsQr: false,
  hideFsResults: false,
  showVisibilityModal: false,
  showPublishSuccess: false,
  designExpanded: true,
  openEmojiPickerIdx: null,
  emojiPickerCat: 'faces',
  voterOnly: false,
  mqttClient: null,

  EMOJI_PICKER_CATS: [
    { id: 'faces', icon: '😀', label: 'Caras', list: ['😀','😂','😍','😎','🤩','🥳','🤔','😮','😢','😡','👍','👎','👏','🙌','🔥','⭐','💯','❤️','💡','🎉','✨','🙏','💪','👌'] },
    { id: 'transport', icon: '🚗', label: 'Transporte', list: ['🚗','🚕','🚙','🚌','🚎','🏎️','🚓','🚑','🚒','🚐','🚚','🚛','🚜','🚲','🛴','🛵','🏍️','🚂','🚆','✈️','🚀','⛵','🚢','🚁'] },
    { id: 'food', icon: '🍎', label: 'Comida', list: ['🍎','🍌','🍓','🍉','🥑','🍕','🍔','🍟','🌭','🌮','🍣','🍿','🍩','🍪','🎂','🍦','🍫','🧁','☕','🥤','🧃','🥗','🍗','🥐'] },
    { id: 'sports', icon: '⚽', label: 'Deportes', list: ['⚽','🏀','🏈','⚾','🎾','🏐','🏓','🥊','🏊','🚴','🎮','🎯','🎲','🎸','🎵','🎨','🎬','📚','💻','📱','🏆','🥇','🥈','🥉'] },
    { id: 'nature', icon: '🐶', label: 'Naturaleza', list: ['🐶','🐱','🦁','🐼','🦊','🐸','🐵','🦋','🐬','🦖','🦄','🐝','🌳','🌸','🌻','🌵','🌈','☀️','🌙','⚡','❄️','🌊','🌍','🔥'] },
    { id: 'work', icon: '💼', label: 'Estudio', list: ['📊','📈','📉','🧠','📝','📌','📎','🔑','🔒','⏰','📅','🎓','🏫','🏢','🏥','💰','💳','✅','❌','⚠️','❓','💬','📢','🧭'] }
  ],
  bc: null,

  EMOJI_3D: {
    chart: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bar%20chart/3D/bar_chart_3d.png', '📊', 'rgba(59,130,246,0.55)'],
    cloud: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Cloud/3D/cloud_3d.png', '☁️', 'rgba(236,72,153,0.55)'],
    trophy: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Trophy/3D/trophy_3d.png', '🏆', 'rgba(245,158,11,0.6)'],
    check: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Check%20mark%20button/3D/check_mark_button_3d.png', '☑️', 'rgba(16,185,129,0.55)'],
    users: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Busts%20in%20silhouette/3D/busts_in_silhouette_3d.png', '👥', 'rgba(99,102,241,0.5)'],
    link: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Link/3D/link_3d.png', '🔗', 'rgba(14,165,233,0.55)'],
    phone: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Mobile%20phone/3D/mobile_phone_3d.png', '📱', 'rgba(139,92,246,0.55)'],
    play: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Play%20button/3D/play_button_3d.png', '▶', 'rgba(59,130,246,0.55)'],
    reset: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Counterclockwise%20arrows%20button/3D/counterclockwise_arrows_button_3d.png', '🔄', 'rgba(99,102,241,0.5)'],
    save: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Floppy%20disk/3D/floppy_disk_3d.png', '💾', 'rgba(59,130,246,0.5)'],
    folder: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Open%20file%20folder/3D/open_file_folder_3d.png', '📁', 'rgba(245,158,11,0.55)'],
    pencil: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Pencil/3D/pencil_3d.png', '✏️', 'rgba(249,115,22,0.55)'],
    tv: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Television/3D/television_3d.png', '📺', 'rgba(59,130,246,0.55)'],
    target: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Direct%20hit/3D/direct_hit_3d.png', '🎯', 'rgba(239,68,68,0.55)'],
    palette: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Artist%20palette/3D/artist_palette_3d.png', '🎨', 'rgba(168,85,247,0.55)'],
    rainbow: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Rainbow/3D/rainbow_3d.png', '🌈', 'rgba(236,72,153,0.55)'],
    picture: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Framed%20picture/3D/framed_picture_3d.png', '🖼️', 'rgba(16,185,129,0.55)'],
    chat: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Speech%20balloon/3D/speech_balloon_3d.png', '💬', 'rgba(99,102,241,0.5)'],
    memo: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Memo/3D/memo_3d.png', '📝', 'rgba(59,130,246,0.5)'],
    sliders: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Control%20knobs/3D/control_knobs_3d.png', '🎛️', 'rgba(139,92,246,0.5)'],
    tag: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Label/3D/label_3d.png', '🏷️', 'rgba(245,158,11,0.5)'],
    abc: ['https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Input%20latin%20letters/3D/input_latin_letters_3d.png', '🔤', 'rgba(124,58,237,0.5)']
  },

  e3d(key, size = 18) {
    const entry = this.EMOJI_3D[key];
    if (!entry) return '';
    return `<img src="${entry[0]}" alt="${entry[1]}" width="${size}" height="${size}" class="sp-emoji-3d" style="width:${size}px; height:${size}px; filter: drop-shadow(0 2px 6px ${entry[2]});" />`;
  },

  renderRichEmoji(emojiStr, size = 50) {
    const clean = String(emojiStr || '').trim();
    if (!clean) return '';
    const hex = Array.from(clean)
      .map(ch => ch.codePointAt(0).toString(16).padStart(4, '0'))
      .filter(h => h !== 'fe0f')
      .join('-');
    if (!hex) return `<span class="sp-mc-top-emoji">${this.escapeHtml(clean)}</span>`;
    const src = `https://cdn.jsdelivr.net/npm/emoji-datasource-google/img/google/64/${hex}.png`;
    return `<img src="${src}" alt="${this.escapeHtml(clean)}" width="${size}" height="${size}" class="sp-mc-noto-emoji" style="width:${size}px; height:${size}px;" onerror="this.style.display='none'; if(this.nextElementSibling)this.nextElementSibling.style.display='inline-block';" /><span class="sp-mc-top-emoji" style="display:none;">${this.escapeHtml(clean)}</span>`;
  },

  typeKey(type) {
    if (type === 'wordcloud') return 'cloud';
    if (type === 'ranking') return 'trophy';
    if (type === 'multiple') return 'check';
    if (type === 'guess') return 'target';
    return 'chart';
  },

  FONT_MAP: {
    sans: "'Inter', 'Segoe UI', system-ui, sans-serif",
    serif: "'Georgia', 'Times New Roman', serif",
    rounded: "'Trebuchet MS', 'Nunito', 'Segoe UI', sans-serif",
    display: "'Impact', 'Arial Black', sans-serif",
    mono: "'Consolas', 'Courier New', monospace"
  },

  getSlideTheme(slide) {
    const st = (slide && slide.style) ? slide.style : {};
    const bgPreset = st.bgPreset || 'white';
    let bgCss = '#ffffff';
    let isDark = false;

    if (bgPreset === 'dark') {
      bgCss = '#0f172a';
      isDark = true;
    } else if (bgPreset === 'gradient') {
      bgCss = 'linear-gradient(135deg, #1e1b4b 0%, #581c87 48%, #be185d 100%)';
      isDark = true;
    } else if (bgPreset === 'custom' && st.bgColor) {
      bgCss = st.bgColor;
      const hex = String(st.bgColor).replace('#', '');
      if (hex.length === 6) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        isDark = (0.299 * r + 0.587 * g + 0.114 * b) < 140;
      }
    }

    if (st.bgImage) {
      bgCss = `linear-gradient(${isDark ? 'rgba(15,23,42,0.58)' : 'rgba(255,255,255,0.72)'}, ${isDark ? 'rgba(15,23,42,0.58)' : 'rgba(255,255,255,0.72)'}), url('${this.escapeHtml(st.bgImage)}') center/cover no-repeat`;
    }

    const textColor = (st.textColor && st.textColor !== 'auto') ? st.textColor : (isDark ? '#f8fafc' : '#0f172a');
    const mutedColor = isDark ? '#cbd5e1' : '#475569';
    const fontCss = this.FONT_MAP[st.fontFamily || 'sans'] || this.FONT_MAP.sans;
    const chartColor = st.chartColor || '#6366f1';

    return { bgPreset, bgCss, isDark, textColor, mutedColor, fontCss, chartColor };
  },
  _voterId: '',

  COLORS: ['#3b82f6', '#ec4899', '#ef4444', '#84cc16', '#a855f7', '#f59e0b', '#06b6d4'],
  COVER_PRESETS: [
    'assets/projects_ui/card_data_gov.png',
    'assets/projects_ui/card_ai_society.png',
    'assets/projects_ui/card_open_data.png',
    'assets/student_create_bg.jpg'
  ],

  initDefaults(customPin = null) {
    if (!this._voterId) {
      try {
        this._voterId = localStorage.getItem('mentix_slides_voter_id') || ('v_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7));
        localStorage.setItem('mentix_slides_voter_id', this._voterId);
      } catch (e) {
        this._voterId = 'v_' + Math.random().toString(36).slice(2, 9);
      }
    }
    if (customPin) {
      this.pin = String(customPin).replace(/\D/g, '').slice(0, 8);
    } else if (!this.pin) {
      this.pin = String(Math.floor(10000000 + Math.random() * 89999999));
    }

    if (customPin) {
      let loadedFromLocal = false;
      try {
        const raw = localStorage.getItem('mentix_slides_poll_' + this.pin);
        if (raw) {
          const loaded = JSON.parse(raw);
          if (loaded && Array.isArray(loaded.slides) && loaded.slides.length > 0) {
            this.slides = loaded.slides;
            this.votesBySlide = loaded.votesBySlide || {};
            this.deckMeta = loaded.deckMeta || this.deckMeta;
            this.activeSlideIndex = Math.min(Number(loaded.activeSlideIndex || 0), this.slides.length - 1);
            loadedFromLocal = true;
          }
        }
      } catch (e) {}

      if (!loadedFromLocal) {
        let loadedFromState = false;
        try {
          const list = Array.isArray(window.appState?.challenges) ? window.appState.challenges : [];
          const found = list.find(c => {
            if (!c) return false;
            if (c.id === 'slides_' + this.pin) return true;
            if ((c.category === 'slides_poll' || c.projectType === 'slides_poll') && Array.isArray(c.questions)) {
              return c.questions.some(q => q && q.type === 'slides_poll_deck' && String(q.pin) === String(this.pin));
            }
            return false;
          });
          if (found && Array.isArray(found.questions)) {
            const metaQ = found.questions.find(q => q && q.type === 'slides_poll_deck');
            if (metaQ && Array.isArray(metaQ.slides) && metaQ.slides.length > 0) {
              this.slides = metaQ.slides;
              this.deckMeta = metaQ.deckMeta || { title: found.title, shortDesc: found.description, coverUrl: found.banner, visibility: metaQ.visibility || 'public' };
              this.activeSlideIndex = 0;
              loadedFromState = true;
            }
          }
        } catch (e) {}
        if (!loadedFromState) {
          this.fetchDeckFromCloud(this.pin);
        }
      }
    }

    if (!Array.isArray(this.slides) || this.slides.length === 0) {
      this.slides = [this.createDefaultSlide(this.selectedType, 1)];
      this.votesBySlide = { [this.slides[0].id]: {} };
      this.activeSlideIndex = 0;
    }
  },

  async fetchDeckFromCloud(pin) {
    const cleanPin = String(pin || '').replace(/\D/g, '');
    if (!cleanPin) return;
    const deckId = 'slides_' + cleanPin;
    const applyFound = (found) => {
      if (!found || !Array.isArray(found.questions)) return false;
      const metaQ = found.questions.find(q => q && q.type === 'slides_poll_deck');
      if (!metaQ || !Array.isArray(metaQ.slides) || metaQ.slides.length === 0) return false;
      if (String(this.pin) !== cleanPin) return false;
      this.slides = metaQ.slides;
      this.deckMeta = metaQ.deckMeta || {
        title: found.title || 'Presentación en Vivo',
        shortDesc: found.description || '',
        coverUrl: found.banner || 'assets/projects_ui/card_data_gov.png',
        visibility: metaQ.visibility || 'public'
      };
      const hashQ = (window.location.hash || '').split('?')[1] || '';
      const usp = new URLSearchParams(hashQ);
      const reqSlide = usp.get('slide');
      if (reqSlide !== null && reqSlide !== '') {
        this.activeSlideIndex = Math.min(Math.max(0, parseInt(reqSlide, 10) || 0), this.slides.length - 1);
      } else {
        this.activeSlideIndex = Math.min(this.activeSlideIndex || 0, this.slides.length - 1);
      }
      this.saveLocalState();
      this.render();
      return true;
    };

    // 1. Intentar desde Supabase directo
    try {
      if (window.supabaseService && window.supabaseService.isConnected && window.supabaseService.client) {
        const { data } = await window.supabaseService.client
          .from('challenges')
          .select('*')
          .eq('id', deckId)
          .maybeSingle();
        if (data && applyFound(data)) return;
      }
    } catch (e) {}

    // 2. Intentar desde /api/challenges (funciona en cualquier red y dispositivo)
    try {
      const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function')
        ? window.appRouter.getApiBase()
        : 'https://mentix-beta.vercel.app';
      const res = await fetch(`${apiBase}/api/challenges?t=${Date.now()}`, { cache: 'no-store' });
      if (res && res.ok) {
        const json = await res.json();
        const arr = Array.isArray(json) ? json : (Array.isArray(json?.challenges) ? json.challenges : []);
        const found = arr.find(c => {
          if (!c) return false;
          if (c.id === deckId) return true;
          if ((c.category === 'slides_poll' || c.projectType === 'slides_poll') && Array.isArray(c.questions)) {
            return c.questions.some(q => q && q.type === 'slides_poll_deck' && String(q.pin) === cleanPin);
          }
          return false;
        });
        if (found) applyFound(found);
      }
    } catch (e) {}
  },

  createDefaultSlide(type = 'scales', num = 1) {
    const id = 'slide_' + Date.now().toString(36) + '_' + num;
    if (type === 'wordcloud') {
      return {
        id,
        type: 'wordcloud',
        question: '',
        maxWords: '',
        maxChars: 28
      };
    }
    if (type === 'ranking') {
      return {
        id,
        type: 'ranking',
        question: '',
        items: [],
        rankPoints: []
      };
    }
    if (type === 'multiple') {
      return {
        id,
        type: 'multiple',
        question: '',
        items: []
      };
    }
    if (type === 'guess') {
      return {
        id,
        type: 'guess',
        question: '',
        min: '',
        max: '',
        step: '',
        correctAnswer: ''
      };
    }
    return {
      id,
      type: 'scales',
      question: '',
      min: '',
      max: '',
      minLabel: '',
      maxLabel: '',
      items: []
    };
  },

  formatPin(p) {
    const s = String(p || '').replace(/\D/g, '');
    if (s.length === 8) return s.slice(0, 4) + ' ' + s.slice(4);
    if (s.length === 6) return s.slice(0, 3) + ' ' + s.slice(3);
    return s;
  },

  getVoteShareUrl(slideIdx = this.activeSlideIndex) {
    const idx = Math.max(0, Number(slideIdx) || 0);
    const slide = Array.isArray(this.slides) ? this.slides[idx] : null;
    const sid = (slide && slide.id) ? `&sid=${encodeURIComponent(slide.id)}` : '';
    return `https://mentix-beta.vercel.app/#slides-poll?pin=${this.pin}&vote=1&slide=${idx}${sid}`;
  },

  saveLocalState() {
    if (!this.pin) return;
    try {
      localStorage.setItem('mentix_slides_poll_' + this.pin, JSON.stringify({
        pin: this.pin,
        deckMeta: this.deckMeta,
        slides: this.slides,
        votesBySlide: this.votesBySlide,
        activeSlideIndex: this.activeSlideIndex,
        updatedAt: Date.now()
      }));
    } catch (e) {}
  },

  connectRealtime() {
    if (!this.pin) return;
    if (typeof BroadcastChannel !== 'undefined' && !this.bc) {
      try {
        this.bc = new BroadcastChannel('mentix_slides_poll_channel');
        this.bc.onmessage = (ev) => {
          const msg = ev && ev.data;
          if (!msg || String(msg.pin) !== String(this.pin)) return;
          this.handleIncomingSync(msg);
        };
      } catch (e) {}
    }

    if (typeof window.mqtt === 'undefined') return;
    if (this.mqttClient && this._mqttPin === this.pin) return;
    if (this.mqttClient) {
      try { this.mqttClient.end(true); } catch (e) {}
      this.mqttClient = null;
    }

    this._mqttPin = this.pin;
    try {
      const clientId = 'mx_slide_' + this.pin + '_' + Math.random().toString(36).slice(2, 7);
      const client = window.mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
        clientId,
        clean: true,
        connectTimeout: 5000,
        reconnectPeriod: 2500
      });
      this.mqttClient = client;

      client.on('connect', () => {
        client.subscribe(`mentix/slides_poll/${this.pin}/state`, { qos: 0 });
        client.subscribe(`mentix/slides_poll/${this.pin}/votes`, { qos: 0 });
        if (this.mode === 'studio' || this.mode === 'fullscreen') this.broadcastSlideState();
      });

      client.on('message', (topic, buf) => {
        try {
          const str = buf.toString();
          if (!str) return;
          const msg = JSON.parse(str);
          if (msg) this.handleIncomingSync(msg);
        } catch (e) {}
      });
    } catch (e) {}
  },

  broadcastSlideState() {
    if (!this.pin) return;
    const msg = {
      type: 'SLIDE_STATE',
      pin: this.pin,
      deckMeta: this.deckMeta,
      slides: this.slides,
      activeSlideIndex: this.activeSlideIndex,
      ts: Date.now()
    };
    if (this.bc) { try { this.bc.postMessage(msg); } catch (e) {} }
    if (this.mqttClient && this.mqttClient.connected) {
      try { this.mqttClient.publish(`mentix/slides_poll/${this.pin}/state`, JSON.stringify(msg), { qos: 0, retain: true }); } catch (e) {}
    }
  },

  broadcastVote(slideId, payloadObj) {
    if (!this.pin || !slideId) return;
    const msg = {
      type: 'SLIDE_VOTE',
      pin: this.pin,
      slideId,
      voterId: this._voterId,
      ...payloadObj,
      ts: Date.now()
    };
    if (this.bc) { try { this.bc.postMessage(msg); } catch (e) {} }
    if (this.mqttClient && this.mqttClient.connected) {
      try { this.mqttClient.publish(`mentix/slides_poll/${this.pin}/votes`, JSON.stringify(msg), { qos: 0, retain: false }); } catch (e) {}
    }
  },

  handleIncomingSync(msg) {
    if (!msg || String(msg.pin) !== String(this.pin)) return;
    if (msg.type === 'SLIDE_STATE' && Array.isArray(msg.slides) && msg.slides.length > 0) {
      if (this.mode === 'vote') {
        if (msg.deckMeta) this.deckMeta = msg.deckMeta;
        this.slides = msg.slides;
        const prevIdx = this.activeSlideIndex;
        this.activeSlideIndex = Math.min(Number(msg.activeSlideIndex || 0), this.slides.length - 1);
        if (prevIdx !== this.activeSlideIndex) {
          this.hasVotedCurrentSlide = false;
          this.voterDraft = {};
          this.voterSkipped = {};
          this.voterRankOrder = null;
          this.voterChoice = null;
        }
        this.saveLocalState();
        this.render();
      }
    } else if (msg.type === 'SLIDE_VOTE' && msg.slideId && msg.voterId) {
      if (!this.votesBySlide[msg.slideId]) this.votesBySlide[msg.slideId] = {};
      this.votesBySlide[msg.slideId][msg.voterId] = {
        values: msg.values || undefined,
        words: msg.words || undefined,
        ranking: msg.ranking || undefined,
        choice: msg.choice || undefined,
        guess: msg.guess !== undefined ? msg.guess : undefined,
        ts: msg.ts || Date.now()
      };
      this.saveLocalState();
      if (this.mode === 'studio' || this.mode === 'fullscreen') this.updatePresenterLive();
    } else if (msg.type === 'SLIDE_RESET_VOTES' && msg.slideId) {
      this.votesBySlide[msg.slideId] = {};
      this.saveLocalState();
      if (this.mode === 'studio' || this.mode === 'fullscreen') this.updatePresenterLive();
    }
  },

  getActiveSlide() {
    return this.slides[this.activeSlideIndex] || this.slides[0];
  },

  computeSlideStats(slide) {
    const votesObj = (slide && this.votesBySlide[slide.id]) ? this.votesBySlide[slide.id] : {};
    const voters = Object.values(votesObj);
    const totalRespondents = voters.length;

    if (slide && slide.type === 'wordcloud') {
      const freq = {};
      const displayMap = {};
      voters.forEach(v => {
        (v && Array.isArray(v.words) ? v.words : []).forEach(w => {
          const clean = String(w || '').trim();
          if (!clean) return;
          const key = clean.toLowerCase();
          freq[key] = (freq[key] || 0) + 1;
          if (!displayMap[key]) displayMap[key] = clean;
        });
      });
      const words = Object.keys(freq)
        .map((k, idx) => ({
          word: displayMap[k],
          count: freq[k],
          color: this.COLORS[idx % this.COLORS.length]
        }))
        .sort((a, b) => b.count - a.count);
      const maxCount = words.length > 0 ? words[0].count : 1;
      return { totalRespondents, words, maxCount };
    }

    if (slide && slide.type === 'guess') {
      const min = (slide.min !== '' && slide.min !== undefined && slide.min !== null) ? Number(slide.min) : 0;
      const maxRaw = (slide.max !== '' && slide.max !== undefined && slide.max !== null) ? Number(slide.max) : 10;
      const max = Math.min(100, Math.max(min + 1, maxRaw));
      const guesses = [];
      voters.forEach(v => {
        if (v && v.guess !== undefined && v.guess !== null && !Number.isNaN(Number(v.guess))) {
          guesses.push(Number(v.guess));
        }
      });
      const avg = guesses.length > 0 ? (guesses.reduce((a, b) => a + b, 0) / guesses.length) : null;
      const correctAnswer = (slide.correctAnswer !== '' && slide.correctAnswer !== undefined && slide.correctAnswer !== null && !Number.isNaN(Number(slide.correctAnswer)))
        ? Number(slide.correctAnswer)
        : null;
      return { totalRespondents, min, max, guesses, avg, correctAnswer };
    }

    if (slide && slide.type === 'multiple') {
      const baseItems = slide.items || [];
      const countMap = {};
      baseItems.forEach(it => { countMap[it.id] = 0; });
      voters.forEach(v => {
        if (v && v.choice && countMap[v.choice] !== undefined) {
          countMap[v.choice] += 1;
        }
      });
      const maxCount = Math.max(0, ...Object.values(countMap));
      const items = baseItems.map(it => {
        const count = countMap[it.id] || 0;
        const pct = (totalRespondents > 0 && maxCount > 0) ? (count / maxCount) * 100 : 0;
        const sharePct = totalRespondents > 0 ? (count / totalRespondents) * 100 : 0;
        return { ...it, count, pct, sharePct };
      });
      return { totalRespondents, items };
    }

    if (slide && slide.type === 'ranking') {
      const baseItems = slide.items || [];
      const n = baseItems.length;
      const customPts = Array.isArray(slide.rankPoints) ? slide.rankPoints : [];
      const ptsForPos = (idx) => {
        const raw = customPts[idx];
        return (raw !== undefined && raw !== '' && raw !== null && !Number.isNaN(Number(raw)))
          ? Number(raw)
          : Math.max(1, n - idx);
      };
      const scoreMap = {};
      const firstPlaceMap = {};
      baseItems.forEach(it => {
        scoreMap[it.id] = 0;
        firstPlaceMap[it.id] = 0;
      });
      voters.forEach(v => {
        const order = v && Array.isArray(v.ranking) ? v.ranking : [];
        order.forEach((id, idx) => {
          if (scoreMap[id] !== undefined) {
            scoreMap[id] += ptsForPos(idx);
            if (idx === 0) firstPlaceMap[id] += 1;
          }
        });
      });
      const maxScore = Math.max(0, ...Object.values(scoreMap));
      const hasAnyScore = totalRespondents > 0 && maxScore > 0;
      const items = baseItems.map((it, idx) => {
        const score = scoreMap[it.id] || 0;
        const pct = (hasAnyScore && score > 0) ? (score / maxScore) * 100 : 0;
        return {
          ...it,
          score,
          firstCount: firstPlaceMap[it.id] || 0,
          pct,
          origIdx: idx
        };
      });
      if (totalRespondents > 0) {
        items.sort((a, b) => (b.score - a.score) || (a.origIdx - b.origIdx));
      }
      return { totalRespondents, items, hasAnyScore };
    }

    const min = (slide?.min !== '' && slide?.min !== undefined && slide?.min !== null) ? Number(slide.min) : 0;
    const max = (slide?.max !== '' && slide?.max !== undefined && slide?.max !== null) ? Number(slide.max) : 4;
    const span = Math.max(1, max - min);
    const items = (slide?.items || []).map(it => {
      let sum = 0, count = 0;
      voters.forEach(v => {
        const val = v && v.values ? v.values[it.id] : undefined;
        if (val !== undefined && val !== null && !Number.isNaN(Number(val))) {
          sum += Number(val);
          count++;
        }
      });
      const avg = count > 0 ? (sum / count) : null;
      const pct = avg !== null ? Math.max(0, Math.min(100, ((avg - min) / span) * 100)) : 0;
      return { ...it, avg, count, pct };
    });
    return { totalRespondents, items, min, max };
  },

  updatePresenterLive() {
    const slide = this.getActiveSlide();
    if (!slide) return;
    const stats = this.computeSlideStats(slide);
    const countEl = document.getElementById('sp-total-responses-count');
    if (countEl) countEl.textContent = String(stats.totalRespondents);

    if (slide.type === 'wordcloud') {
      const box = document.getElementById('sp-wordcloud-canvas');
      if (box) box.innerHTML = this.renderWordCloudItems(stats);
      return;
    }

    if (slide.type === 'ranking') {
      const box = document.getElementById('sp-ranking-board');
      if (box) box.innerHTML = this.renderRankingBars(stats);
      return;
    }

    if (slide.type === 'multiple') {
      const box = document.getElementById('sp-mc-board');
      if (box) box.innerHTML = this.renderMultipleBars(stats);
      return;
    }

    if (slide.type === 'guess') {
      const box = document.getElementById('sp-guess-board');
      if (box) box.innerHTML = this.renderGuessChart(stats);
      return;
    }

    stats.items.forEach(it => {
      const fillEl = document.getElementById(`sp-bar-fill-${it.id}`);
      const dotEl = document.getElementById(`sp-bar-dot-${it.id}`);
      const avgEl = document.getElementById(`sp-bar-avg-${it.id}`);
      if (fillEl) fillEl.style.width = `${it.pct.toFixed(1)}%`;
      if (dotEl) {
        dotEl.style.opacity = it.avg !== null ? '1' : '0';
        dotEl.style.left = `calc(${it.pct.toFixed(1)}% - 10px)`;
      }
      if (avgEl) avgEl.textContent = it.avg !== null ? `${it.avg.toFixed(1)}` : '';
    });
  },

  render(params = {}) {
    if (params && params.pin) {
      this.initDefaults(params.pin);
    } else if (!this.pin) {
      this.initDefaults();
    }

    if (params && (params.vote === true || params.vote === '1' || params.mode === 'vote')) {
      this.mode = 'vote';
      this.voterOnly = true;
      if (params.slide !== undefined && params.slide !== null && params.slide !== '') {
        const reqIdx = Math.max(0, parseInt(params.slide, 10) || 0);
        if (Array.isArray(this.slides) && this.slides.length > 0) {
          this.activeSlideIndex = Math.min(reqIdx, this.slides.length - 1);
        }
      }
    } else if (params && (params.join === '1' || params.join === true || params.mode === 'join')) {
      this.mode = 'join';
      this.voterOnly = true;
    } else if (params && params.mode) {
      this.mode = params.mode;
      if (params.mode === 'studio' || params.mode === 'fullscreen') this.voterOnly = false;
    } else if (!params || (!params.pin && this.mode !== 'studio' && this.mode !== 'fullscreen' && this.mode !== 'vote')) {
      this.mode = this.isAnonymousUser() ? 'join' : 'wizard';
      this.voterOnly = this.isAnonymousUser();
    }

    // Los usuarios anónimos/invitados no pueden crear ni editar diapositivas: solo unirse y votar
    if (this.isAnonymousUser() && (this.mode === 'wizard' || this.mode === 'studio')) {
      this.mode = 'join';
      this.voterOnly = true;
    }

    const container = document.getElementById('view-slides-poll');
    if (!container) return;
    container.classList.remove('sp-is-fullscreen');

    if (this.mode === 'join') {
      container.innerHTML = this.renderJoinOnlyPage();
      setTimeout(() => {
        const inp = document.getElementById('sp-join-pin-input');
        if (inp) inp.focus();
      }, 60);
      return;
    }

    if (this.mode === 'wizard') {
      container.innerHTML = this.renderWizard();
      return;
    }

    this.connectRealtime();
    const slide = this.getActiveSlide();
    const stats = this.computeSlideStats(slide);

    if (this.mode === 'fullscreen') {
      container.classList.add('sp-is-fullscreen');
      const voteUrl = this.getVoteShareUrl();
      const joinUrl = 'https://mentix-beta.vercel.app/#slides-poll?join=1';
      const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=340x340&margin=10&data=${encodeURIComponent(voteUrl)}`;
      container.innerHTML = `
        <div class="sp-fullscreen-overlay">
          <div class="sp-fs-top-strip">
            <button type="button" class="sp-fs-exit-btn" onclick="window.SlidesPollView.switchMode('studio')">← Volver al Editor</button>
            <div class="sp-fs-code-pill">Entra a <strong>MENTIX</strong> · Código: <strong>${this.formatPin(this.pin)}</strong></div>
            <div class="sp-fs-nav">
              <button type="button" class="sp-fs-exit-btn" ${this.activeSlideIndex <= 0 ? 'disabled' : ''} onclick="window.SlidesPollView.prevSlide()">◀</button>
              <span>${this.activeSlideIndex + 1} / ${this.slides.length}</span>
              <button type="button" class="sp-fs-exit-btn" ${this.activeSlideIndex >= this.slides.length - 1 ? 'disabled' : ''} onclick="window.SlidesPollView.nextSlide()">▶</button>
              <button type="button" class="sp-fs-exit-btn" onclick="window.SlidesPollView.copyShareLink()">${this.e3d('link', 16)} Copiar Link</button>
            </div>
          </div>
          <div class="sp-fs-main-split ${this.showFsQr ? 'has-qr' : ''}">
            <div class="sp-fs-slide-body ${this.hideFsResults ? 'sp-fs-hide-results' : ''}">
              ${this.renderPresenterView(slide, stats)}
            </div>

            ${this.showFsQr ? `
              <aside class="sp-fs-qr-card" aria-label="Código QR para votar">
                <button type="button" class="sp-fs-qr-close" onclick="window.SlidesPollView.toggleFsQr()" title="Ocultar QR">✕</button>
                <div class="sp-fs-qr-head">
                  ${this.e3d('phone', 26)}
                  <span>Escanea para votar en vivo</span>
                </div>
                <div style="text-align:center; font-size:0.82rem; font-weight:800; color:#bae6fd; margin:-0.35rem 0 0.25rem;">Diapositiva ${this.activeSlideIndex + 1} de ${this.slides.length}</div>
                <div class="sp-fs-qr-box">
                  <img src="${qrImgUrl}" alt="Código QR para votar en diapositiva ${this.activeSlideIndex + 1}" class="sp-fs-qr-img" />
                </div>
                <div class="sp-fs-qr-footer">
                  <button type="button" class="sp-fs-qr-site-btn" onclick="window.SlidesPollView.openCodeEntryPage()" title="Abrir espacio para ingresar código">${this.escapeHtml(joinUrl)}</button>
                  <div class="sp-fs-qr-code">${this.formatPin(this.pin)}</div>
                  <div class="sp-fs-qr-hint">Al escanear el QR irás directo a votar</div>
                </div>
              </aside>
            ` : ''}
          </div>

          <div class="sp-fs-dock">
            <button type="button" class="sp-fs-dock-btn ${this.showFsQr ? 'active' : ''}" onclick="window.SlidesPollView.toggleFsQr()" title="Mostrar / Ocultar código QR">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM17 17h4v4h-4zM14 20h3"/></svg>
            </button>
          </div>
        </div>
      `;
      this.saveLocalState();
      this.broadcastSlideState();
      return;
    }

    if (this.mode === 'vote') {
      const vTheme = this.getSlideTheme(slide);
      container.innerHTML = `
        <div class="sp-shell animate-fade-in" style="--sp-voter-font:${vTheme.fontCss}; --sp-voter-bg:${vTheme.bgCss}; --sp-voter-text:${vTheme.textColor}; --sp-voter-muted:${vTheme.mutedColor};">
          ${this.voterOnly ? `
            <header class="sp-topbar" style="justify-content:space-between; background:rgba(9,13,30,0.92); border-bottom:1px solid rgba(255,255,255,0.14);">
              <div class="sp-slide-brand-mini" aria-label="MENTIX" style="gap:0.45rem;">
                <svg class="sp-brand-logo-svg" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="width:30px; height:30px;">
                  <defs>
                    <linearGradient id="spVoterMentixGrad" x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stop-color="#22d3ee"/>
                      <stop offset="48%" stop-color="#8b5cf6"/>
                      <stop offset="100%" stop-color="#ec4899"/>
                    </linearGradient>
                  </defs>
                  <path d="M30 11C25 11 21.5 13.5 20 16.5C16.2 17 13 20.2 13 24.5C10.5 26.8 9.5 30.8 11 34.5C10 38.5 12 43 16 45C17 49 21 51.5 25.5 51C27.5 51 29.2 50 30 48.5V11Z" fill="url(#spVoterMentixGrad)"/>
                  <path d="M34 11C39 11 42.5 13.5 44 16.5C47.8 17 51 20.2 51 24.5C53.5 26.8 54.5 30.8 53 34.5C54 38.5 52 43 48 45C47 49 43 51.5 38.5 51C36.5 51 34.8 50 34 48.5V11Z" fill="url(#spVoterMentixGrad)"/>
                  <path d="M35 49.5C37.5 54 41.5 56 44 55C45.5 54.4 46 51.5 45 48.5" fill="url(#spVoterMentixGrad)"/>
                  <path d="M23 19C20.5 20.5 20.5 24 23.5 25.5M18 29C21 29 23 31.5 22 34.5M18 39.5C21 41 24.5 40 26 37.5M26 22V28" stroke="#11183f" stroke-width="2.4" stroke-linecap="round"/>
                  <path d="M41 19C43.5 20.5 43.5 24 40.5 25.5M46 29C43 29 41 31.5 42 34.5M46 39.5C43 41 39.5 40 38 37.5M38 22V28" stroke="#11183f" stroke-width="2.4" stroke-linecap="round"/>
                  <line x1="32" y1="11" x2="32" y2="49" stroke="#11183f" stroke-width="2.6" stroke-linecap="round"/>
                </svg>
                <span class="sp-brand-logo-text" style="color:#ffffff !important; font-size:1.3rem;">MEN<span class="sp-brand-logo-tix">TIX</span></span>
              </div>
              <div class="sp-pin-badge" style="background:rgba(255,255,255,0.1); border-color:rgba(255,255,255,0.2); color:#f8fafc;">
                <span>Código:</span><strong style="color:#38bdf8;">${this.formatPin(this.pin)}</strong>
              </div>
            </header>
          ` : `
            <header class="sp-topbar">
              <div class="sp-topbar-left">
                <button type="button" class="sp-btn sp-btn-ghost" onclick="window.SlidesPollView.switchMode('studio')">← Volver</button>
                <div class="sp-pin-badge"><span>Código:</span><strong>${this.formatPin(this.pin)}</strong></div>
              </div>
              <div class="sp-mode-tabs">
                <button type="button" class="sp-tab-btn" onclick="window.SlidesPollView.switchMode('studio')">${this.e3d('pencil', 16)} Estudio</button>
                <button type="button" class="sp-tab-btn" onclick="window.SlidesPollView.switchMode('fullscreen')">${this.e3d('play', 16)} Presentar (Agrandar)</button>
              </div>
            </header>
          `}
          <div class="sp-stage-wrap">
            ${this.renderVoterView(slide)}
          </div>
        </div>
      `;
      this.saveLocalState();
      return;
    }

    // Modo Estudio (Igual a Mentimeter: barra superior + lista de diapositivas izquierda + lienzo centro + editor derecha)
    container.innerHTML = `
      <div class="sp-studio-shell animate-fade-in">
        <header class="sp-studio-topbar">
          <div class="sp-studio-brand">
            <button type="button" class="sp-btn sp-btn-ghost" onclick="window.SlidesPollView.backToWizard()">← Asistente</button>
            <img src="${this.escapeHtml(this.deckMeta.coverUrl || 'assets/projects_ui/card_data_gov.png')}" alt="" class="sp-deck-thumb" onerror="this.src='assets/projects_ui/card_data_gov.png';" />
            <span class="sp-studio-crumb">Mis presentaciones / <strong>${this.escapeHtml(this.deckMeta.title || 'Sin título')}</strong></span>
            <span class="sp-saved-badge">${this.e3d('check', 14)} Guardado</span>
          </div>

          <div class="sp-studio-actions">
            <div class="sp-pin-badge" title="Código de sala">
              <span>Código:</span>
              <strong>${this.formatPin(this.pin)}</strong>
            </div>
            <button type="button" class="sp-btn sp-btn-outline" onclick="window.SlidesPollView.switchMode('vote')">${this.e3d('phone', 17)} Vista Votante</button>
            <button type="button" class="sp-btn sp-btn-outline" onclick="window.SlidesPollView.copyShareLink()">${this.e3d('link', 17)} Compartir</button>
            <button type="button" class="sp-btn sp-btn-primary" onclick="window.SlidesPollView.switchMode('fullscreen')">${this.e3d('play', 16)} Presentar (Agrandar)</button>
          </div>
        </header>

        <div class="sp-studio-workspace">
          <!-- Columna izquierda: + Nueva diapositiva y miniaturas -->
          <aside class="sp-studio-sidebar">
            <div class="sp-add-slide-wrap">
              <button type="button" class="sp-add-slide-btn" onclick="window.SlidesPollView.showAddMenu = !window.SlidesPollView.showAddMenu; window.SlidesPollView.render();">
                + Agregar diapositiva
              </button>
              ${this.showAddMenu ? `
                <div class="sp-add-dropdown">
                  <button type="button" onclick="window.SlidesPollView.showAddMenu=false; window.SlidesPollView.addNewSlide('scales');">${this.e3d('chart', 18)} Encuesta de Escalas</button>
                  <button type="button" onclick="window.SlidesPollView.showAddMenu=false; window.SlidesPollView.addNewSlide('multiple');">${this.e3d('check', 18)} Opción Múltiple</button>
                  <button type="button" onclick="window.SlidesPollView.showAddMenu=false; window.SlidesPollView.addNewSlide('ranking');">${this.e3d('trophy', 18)} Ranking</button>
                  <button type="button" onclick="window.SlidesPollView.showAddMenu=false; window.SlidesPollView.addNewSlide('guess');">${this.e3d('target', 18)} Adivinar Número</button>
                  <button type="button" onclick="window.SlidesPollView.showAddMenu=false; window.SlidesPollView.addNewSlide('wordcloud');">${this.e3d('cloud', 18)} Nube de Palabras</button>
                </div>
              ` : ''}
            </div>

            <div class="sp-thumbs-list">
              ${this.slides.map((s, idx) => `
                <button type="button" class="sp-thumb-item ${idx === this.activeSlideIndex ? 'active' : ''}" onclick="window.SlidesPollView.selectSlide(${idx})">
                  <span class="sp-thumb-num">${idx + 1}</span>
                  <div class="sp-thumb-box">
                    <span class="sp-thumb-ico">${this.e3d(this.typeKey(s.type), 26)}</span>
                    <span class="sp-thumb-title">${this.escapeHtml(s.question)}</span>
                  </div>
                </button>
              `).join('')}
            </div>
          </aside>

          <!-- Centro: Vista previa en vivo de la diapositiva -->
          <main class="sp-studio-canvas-area">
            ${this.renderPresenterView(slide, stats)}
          </main>

          <!-- Derecha: Panel editor en tiempo real -->
          <aside class="sp-studio-editor">
            <div class="sp-studio-editor-head">
              <div class="sp-type-select-wrap">
                <span class="sp-type-lead-ico">${this.e3d(this.typeKey(slide.type), 19)}</span>
                <select id="sp-slide-type-select" class="sp-type-select" style="padding-left: 2.25rem;" aria-label="Tipo de diapositiva" onchange="window.SlidesPollView.changeActiveSlideType(this.value)">
                  <option value="scales" ${slide.type === 'scales' || !slide.type ? 'selected' : ''}>Escalas</option>
                  <option value="multiple" ${slide.type === 'multiple' ? 'selected' : ''}>Opción Múltiple</option>
                  <option value="ranking" ${slide.type === 'ranking' ? 'selected' : ''}>Ranking</option>
                  <option value="guess" ${slide.type === 'guess' ? 'selected' : ''}>Adivinar Número</option>
                  <option value="wordcloud" ${slide.type === 'wordcloud' ? 'selected' : ''}>Nube de Palabras</option>
                </select>
                <span class="sp-type-arrow" aria-hidden="true">▾</span>
              </div>
              <button type="button" class="sp-btn sp-btn-ghost" style="padding:0.28rem 0.6rem; font-size:0.75rem; flex-shrink:0;" onclick="window.SlidesPollView.resetVotes()">${this.e3d('reset', 15)} Reiniciar</button>
            </div>
            ${this.renderEditorPanel(slide)}
          </aside>
        </div>

        <div class="sp-studio-footer-bar">
          <div class="sp-studio-vis-status">
            Visibilidad actual: <strong>${this.getVisibilityLabel(this.deckMeta.visibility)}</strong>
          </div>
          <button type="button" class="sp-btn sp-btn-primary sp-continue-btn" onclick="window.SlidesPollView.openVisibilityStep()">
            Continuar →
          </button>
        </div>

        ${this.showVisibilityModal ? this.renderVisibilityModal() : ''}
        ${this.showPublishSuccess ? this.renderPublishSuccessStep() : ''}
      </div>
    `;
    this.saveLocalState();
  },

  renderJoinOnlyPage() {
    return `
      <div class="sp-shell sp-join-only-shell animate-fade-in">
        <div class="sp-join-only-card">
          <div class="sp-join-only-ico">${this.e3d('phone', 56)}</div>
          <div class="sp-join-only-brand">MENTIX · Diapositivas en Vivo</div>
          <h1>Ingresa el código de la diapositiva</h1>
          <p>Escribe el código de 8 dígitos que aparece en pantalla para participar y responder en tiempo real.</p>
          <div class="sp-join-only-form">
            <input type="text" id="sp-join-pin-input" class="sp-join-only-input" placeholder="Ej. 1234 5678" maxlength="12" onkeydown="if(event.key==='Enter') window.SlidesPollView.joinByPinInput();" />
            <button type="button" class="sp-btn sp-btn-primary sp-join-only-btn" onclick="window.SlidesPollView.joinByPinInput()">
              Entrar a la diapositiva →
            </button>
          </div>
        </div>
      </div>
    `;
  },

  renderWizard() {
    // Paso directo: Título, Descripción Breve y Portada -> Crear Diapositivas
    return `
      <div class="sp-shell animate-fade-in">
        <div class="sp-wizard-card">
          <div class="sp-wizard-top">
            <button type="button" class="sp-btn sp-btn-ghost" onclick="window.appRouter.navigate('home')">← Volver al Inicio</button>
            <div class="sp-wizard-steps">
              <span class="sp-step-pill active">1. Título y Portada</span>
              <span class="sp-step-sep">→</span>
              <span class="sp-step-pill">2. Crear Diapositivas</span>
              <span class="sp-step-sep">→</span>
              <span class="sp-step-pill">3. Visibilidad</span>
              <span class="sp-step-sep">→</span>
              <span class="sp-step-pill">4. Publicar</span>
            </div>
          </div>

          <div class="sp-wizard-head sp-wizard-head-pro">
            <h1>${this.e3d('chart', 38)} Crear Diapositivas</h1>
            <p>Diseña tu presentación en pocos pasos: define el título, la descripción y elige una portada.</p>
            <span class="sp-head-accent"></span>
          </div>

          <div class="sp-step2-grid">
            <div class="sp-step2-form">
              <div class="sp-wiz-row">
                <div class="sp-wiz-ico-badge" style="color:#6366f1; background:#eef2ff;">T</div>
                <div class="sp-field" style="flex:1;">
                  <label>Título de la presentación *</label>
                  <input type="text" id="sp-wiz-title" maxlength="80" placeholder="Ej. Diagnóstico de Herramientas Digitales" value="${this.escapeHtml(this.deckMeta.title)}" oninput="const el=document.getElementById('sp-wiz-preview-title'); if(el) el.textContent=this.value.trim()||'Título de tu presentación';" />
                </div>
              </div>

              <div class="sp-wiz-row">
                <div class="sp-wiz-ico-badge" style="color:#4f46e5; background:#eef2ff;">📄</div>
                <div class="sp-field" style="flex:1;">
                  <label>Descripción breve (máx. 140 caracteres)</label>
                  <textarea id="sp-wiz-desc" rows="3" maxlength="140" placeholder="Ej. Encuesta rápida en vivo para conocer el nivel del grupo." oninput="const el=document.getElementById('sp-wiz-preview-desc'); if(el) el.textContent=this.value.trim()||'Tu descripción breve aparecerá aquí.';">${this.escapeHtml(this.deckMeta.shortDesc)}</textarea>
                </div>
              </div>

              <div class="sp-wiz-row">
                <div class="sp-wiz-ico-badge" style="color:#7c3aed; background:#f3e8ff;">🖼️</div>
                <div class="sp-field" style="flex:1;">
                  <label>Portada (elige una, pega un link o sube una imagen)</label>
                  <div class="sp-cover-presets">
                    ${this.COVER_PRESETS.map(u => `
                      <button type="button" class="sp-preset-thumb ${this.deckMeta.coverUrl === u ? 'active' : ''}" onclick="window.SlidesPollView.selectWizardCover('${u}')">
                        <img src="${u}" alt="Portada" />
                      </button>
                    `).join('')}
                  </div>
                  <div style="display:flex; gap:0.55rem; margin-top:0.65rem; flex-wrap:wrap;">
                    <input type="text" id="sp-wiz-cover-url" style="flex:1; min-width:180px;" placeholder="https://... (opcional)" value="${this.escapeHtml(this.deckMeta.coverUrl)}" oninput="window.SlidesPollView.previewWizardCover(this.value)" />
                    <label class="sp-btn sp-btn-outline" style="display:inline-flex; align-items:center; gap:0.35rem; margin:0;">
                      <span>${this.e3d('folder', 16)} Subir portada</span>
                      <input type="file" accept="image/*" style="display:none;" onchange="window.SlidesPollView.handleWizardCoverUpload(this.files[0])" />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div class="sp-step2-preview">
              <div class="sp-preview-bar">👁️ Vista previa de la portada</div>
              <div class="sp-cover-preview-card">
                <img id="sp-wiz-cover-preview" referrerpolicy="no-referrer" src="${this.escapeHtml(this.normalizeBannerUrl(this.deckMeta.coverUrl) || 'assets/projects_ui/card_data_gov.png')}" alt="Vista previa de portada" onerror="this.src='assets/projects_ui/card_data_gov.png';" />
                <div class="sp-cover-preview-overlay">
                  <span class="sp-cover-badge">${this.e3d('chart', 16)} Diapositivas en Vivo</span>
                  <h3 id="sp-wiz-preview-title" style="color:#ffffff !important;">${this.escapeHtml(this.deckMeta.title || 'Título de tu presentación')}</h3>
                  <p id="sp-wiz-preview-desc" style="color:rgba(255,255,255,0.92) !important;">${this.escapeHtml(this.deckMeta.shortDesc || 'Tu descripción breve aparecerá aquí.')}</p>
                </div>
              </div>
            </div>
          </div>

          <div class="sp-wizard-footer">
            <button type="button" class="sp-btn sp-btn-ghost" onclick="window.appRouter.navigate('home')">← Volver al Inicio</button>
            <button type="button" class="sp-btn sp-btn-primary sp-btn-violet-cta" onclick="window.SlidesPollView.finishWizardToSlides()">
              Siguiente: Crear Diapositivas →
            </button>
          </div>
        </div>
      </div>
    `;
  },

  chooseWizardType(type) {
    this.selectedType = type === 'wordcloud' ? 'wordcloud' : 'scales';
    this.wizardStep = 2;
    this.render();
  },

  selectWizardCover(url) {
    this.deckMeta.coverUrl = url;
    const inp = document.getElementById('sp-wiz-cover-url');
    if (inp) inp.value = url;
    const img = document.getElementById('sp-wiz-cover-preview');
    if (img) img.src = url;
    document.querySelectorAll('.sp-preset-thumb').forEach(b => b.classList.remove('active'));
  },

  normalizeBannerUrl(rawUrl) {
    let url = String(rawUrl || '').trim();
    if (!url || url.startsWith('(')) return '';
    if (url.startsWith('data:image/') || url.startsWith('assets/') || url.startsWith('./') || url.startsWith('/')) return url;
    if (!/^https?:\/\//i.test(url) && /^[a-z0-9.-]+\.[a-z]{2,}/i.test(url)) {
      url = 'https://' + url;
    }
    if (window.CreatorView && typeof window.CreatorView.normalizeImageUrl === 'function') {
      url = window.CreatorView.normalizeImageUrl(url);
    }
    try {
      const u = new URL(url);
      const host = u.hostname.toLowerCase();
      if (host.includes('google.') && u.searchParams.get('imgurl')) {
        url = u.searchParams.get('imgurl').trim();
      } else if (host.includes('bing.') && u.searchParams.get('mediaurl')) {
        url = u.searchParams.get('mediaurl').trim();
      } else if (host.includes('drive.google.com')) {
        const m = u.pathname.match(/\/file\/d\/([^/]+)/) || [null, u.searchParams.get('id')];
        if (m && m[1]) url = `https://lh3.googleusercontent.com/d/${m[1]}`;
      } else if (host.includes('dropbox.com')) {
        u.searchParams.delete('dl');
        u.searchParams.set('raw', '1');
        url = u.toString();
      } else if ((host === 'imgur.com' || host === 'www.imgur.com') && /^\/[a-zA-Z0-9]+$/.test(u.pathname)) {
        url = `https://i.imgur.com${u.pathname}.jpg`;
      }
    } catch (e) {}
    return url;
  },

  previewWizardCover(url) {
    const clean = this.normalizeBannerUrl(url);
    if (!clean) return;
    this.deckMeta.coverUrl = clean;
    const img = document.getElementById('sp-wiz-cover-preview');
    if (img) {
      img.referrerPolicy = 'no-referrer';
      img.src = clean;
    }
  },

  handleWizardCoverUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = String(e.target?.result || '');
      if (!dataUrl) return;
      this.deckMeta.coverUrl = dataUrl;
      const img = document.getElementById('sp-wiz-cover-preview');
      if (img) img.src = dataUrl;
      const inp = document.getElementById('sp-wiz-cover-url');
      if (inp) inp.value = '(Imagen cargada desde tu equipo)';
    };
    reader.readAsDataURL(file);
  },

  finishWizardToSlides() {
    const title = (document.getElementById('sp-wiz-title')?.value || '').trim();
    const shortDesc = (document.getElementById('sp-wiz-desc')?.value || '').trim().slice(0, 140);
    const urlInp = (document.getElementById('sp-wiz-cover-url')?.value || '').trim();
    if (!title) {
      alert('Por favor escribe un título para tu presentación.');
      return;
    }
    this.deckMeta.title = title;
    this.deckMeta.shortDesc = shortDesc;
    if (urlInp && !urlInp.startsWith('(')) {
      const normalized = this.normalizeBannerUrl(urlInp);
      if (normalized) this.deckMeta.coverUrl = normalized;
    }

    this.pin = String(Math.floor(10000000 + Math.random() * 89999999));
    const firstSlide = this.createDefaultSlide(this.selectedType, 1);
    this.slides = [firstSlide];
    this.votesBySlide = { [firstSlide.id]: {} };
    this.activeSlideIndex = 0;
    this.hasVotedCurrentSlide = false;
    this.deckMeta.visibility = 'draft';
    this.mode = 'studio';
    this.saveLocalState();
    this.saveDeckToHomeIndex();
    this.persistDeckToSupabase();
    this.render();
  },

  selectSlide(idx) {
    if (idx >= 0 && idx < this.slides.length) {
      this.activeSlideIndex = idx;
      this.hasVotedCurrentSlide = false;
      this.saveLocalState();
      this.broadcastSlideState();
      this.render();
    }
  },

  backToWizard() {
    this.mode = 'wizard';
    this.wizardStep = 2;
    this.render();
  },

  renderPresenterView(slide, stats) {
    const isWC = slide && slide.type === 'wordcloud';
    const isRanking = slide && slide.type === 'ranking';
    const isMultiple = slide && slide.type === 'multiple';
    const isGuess = slide && slide.type === 'guess';
    const theme = this.getSlideTheme(slide);
    const canvasStyle = `background:${theme.bgCss}; color:${theme.textColor}; --sp-text:${theme.textColor}; --sp-muted:${theme.mutedColor};`;
    const qStyle = `font-family:${theme.fontCss}; ${!slide.question ? `color:${theme.mutedColor} !important; font-weight:700 !important;` : `color:${theme.textColor} !important;`}`;
    return `
      <div class="sp-presenter-outer">
        <div class="sp-slide-top-code sp-top-code-outside">
          Entra a <strong>MENTIX</strong> y usa el código
          <span class="sp-code-highlight">${this.formatPin(this.pin)}</span>
        </div>
        <div class="sp-slide-canvas ${theme.isDark ? 'sp-theme-dark' : ''}" style="${canvasStyle}">
          <div class="sp-slide-header-row">
            <h1 class="sp-slide-question" style="${qStyle}">${this.escapeHtml(slide.question || 'Tu pregunta aparecerá aquí')}</h1>
            <div class="sp-slide-brand-mini" aria-label="MENTIX">
              <svg class="sp-brand-logo-svg" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <defs>
                  <linearGradient id="spMentixBrainGrad" x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#22d3ee"/>
                    <stop offset="48%" stop-color="#8b5cf6"/>
                    <stop offset="100%" stop-color="#ec4899"/>
                  </linearGradient>
                </defs>
                <path d="M30 11C25 11 21.5 13.5 20 16.5C16.2 17 13 20.2 13 24.5C10.5 26.8 9.5 30.8 11 34.5C10 38.5 12 43 16 45C17 49 21 51.5 25.5 51C27.5 51 29.2 50 30 48.5V11Z" fill="url(#spMentixBrainGrad)"/>
                <path d="M34 11C39 11 42.5 13.5 44 16.5C47.8 17 51 20.2 51 24.5C53.5 26.8 54.5 30.8 53 34.5C54 38.5 52 43 48 45C47 49 43 51.5 38.5 51C36.5 51 34.8 50 34 48.5V11Z" fill="url(#spMentixBrainGrad)"/>
                <path d="M35 49.5C37.5 54 41.5 56 44 55C45.5 54.4 46 51.5 45 48.5" fill="url(#spMentixBrainGrad)"/>
                <path d="M23 19C20.5 20.5 20.5 24 23.5 25.5M18 29C21 29 23 31.5 22 34.5M18 39.5C21 41 24.5 40 26 37.5M26 22V28" stroke="#11183f" stroke-width="2.4" stroke-linecap="round"/>
                <path d="M41 19C43.5 20.5 43.5 24 40.5 25.5M46 29C43 29 41 31.5 42 34.5M46 39.5C43 41 39.5 40 38 37.5M38 22V28" stroke="#11183f" stroke-width="2.4" stroke-linecap="round"/>
                <line x1="32" y1="11" x2="32" y2="49" stroke="#11183f" stroke-width="2.6" stroke-linecap="round"/>
              </svg>
              <span class="sp-brand-logo-text" style="color:${theme.textColor} !important;">
                MEN<span class="sp-brand-logo-tix">TIX</span>
              </span>
            </div>
          </div>

        ${slide.questionImage ? `<div class="sp-slide-split"><div class="sp-question-img-box"><img src="${this.escapeHtml(slide.questionImage)}" alt="" class="sp-question-img" /></div><div class="sp-slide-stats-col">` : ''}

        ${isWC ? `
          <div id="sp-wordcloud-canvas" class="sp-wordcloud-canvas">
            ${this.renderWordCloudItems(stats)}
          </div>
        ` : (isGuess ? `
          <div id="sp-guess-board" class="sp-guess-board">
            ${this.renderGuessChart(stats, theme)}
          </div>
        ` : (isRanking ? `
          <div id="sp-ranking-board" class="sp-ranking-board">
            ${this.renderRankingBars(stats)}
          </div>
        ` : (isMultiple ? `
          <div id="sp-mc-board" class="sp-mc-board">
            ${this.renderMultipleBars(stats)}
          </div>
        ` : (stats.items.length === 0 ? `
          <div class="sp-wc-empty" style="padding: 2.5rem 1rem;">
            <p>Agrega tus elementos a la derecha y pulsa <strong>Guardar cambios</strong> para ver las barras aquí.</p>
          </div>
        ` : `
          <div class="sp-scales-board">
            <div class="sp-axis-vert sp-axis-left">
              <span>${this.escapeHtml(slide.minLabel || '')}</span>
            </div>
            <div class="sp-scales-rows">
              ${stats.items.map(it => `
                <div class="sp-scale-row">
                  <div class="sp-scale-row-top">
                    <span class="sp-scale-label">${this.escapeHtml(it.label)}</span>
                    <span class="sp-scale-avg" id="sp-bar-avg-${it.id}">${it.avg !== null ? it.avg.toFixed(1) : ''}</span>
                  </div>
                  <div class="sp-scale-track">
                    <div id="sp-bar-fill-${it.id}" class="sp-scale-fill" style="width: ${it.pct.toFixed(1)}%; background: ${it.color};"></div>
                    <div id="sp-bar-dot-${it.id}" class="sp-scale-dot" style="left: calc(${it.pct.toFixed(1)}% - 10px); background: ${it.color}; opacity: ${it.avg !== null ? '1' : '0'};"></div>
                  </div>
                </div>
              `).join('')}
            </div>
            <div class="sp-axis-vert sp-axis-right">
              <span>${this.escapeHtml(slide.maxLabel || '')}</span>
            </div>
          </div>
        `))))}

        ${slide.questionImage ? `</div></div>` : ''}

        <div class="sp-slide-footer" style="justify-content: flex-end;">
          <div class="sp-resp-counter">
            <span>${this.e3d('users', 18)}</span>
            <strong id="sp-total-responses-count">${stats.totalRespondents}</strong>
          </div>
        </div>
        </div>
      </div>
    `;
  },

  renderGuessChart(stats, theme) {
    const t = theme || this.getSlideTheme(this.getActiveSlide());
    const min = Number(stats.min ?? 0);
    const max = Math.min(100, Number(stats.max ?? 10));
    const span = Math.max(1, max - min);
    const guesses = Array.isArray(stats.guesses) ? stats.guesses : [];

    const W = span >= 40 ? 920 : 680;
    const H = 250;
    const padX = 32;
    const plotW = W - padX * 2;
    const baseY = 204;
    const steps = span >= 40 ? 300 : 220;
    const sigma = Math.max(0.16, span * 0.014);
    const correctAns = stats.correctAnswer !== undefined && stats.correctAnswer !== null ? Number(stats.correctAnswer) : null;
    const wrongGuesses = correctAns !== null ? guesses.filter(g => g !== correctAns) : guesses;
    const correctGuesses = correctAns !== null ? guesses.filter(g => g === correctAns) : [];

    const buildDensity = (arr) => {
      const out = [];
      for (let i = 0; i <= steps; i++) {
        const xVal = min + (i / steps) * span;
        let sum = 0;
        for (let g = 0; g < arr.length; g++) {
          const d = (xVal - arr[g]) / sigma;
          sum += Math.exp(-0.5 * d * d);
        }
        out.push({ i, val: sum });
      }
      return out;
    };

    const allDensities = guesses.length > 0 ? buildDensity(guesses) : [];
    const peak = allDensities.reduce((m, d) => Math.max(m, d.val), 0);

    const buildPath = (arr, fill, stroke, extraStyle = '') => {
      if (peak <= 0 || arr.length === 0) return '';
      const dens = buildDensity(arr);
      const pts = dens.map(d => {
        const x = (padX + (d.i / steps) * plotW).toFixed(1);
        const y = (baseY - (d.val / peak) * 165).toFixed(1);
        return `${x},${y}`;
      });
      return `<path d="M ${padX},${baseY} L ${pts.join(' L ')} L ${padX + plotW},${baseY} Z" fill="${fill}" stroke="${stroke}" stroke-width="2.2" style="${extraStyle}" />`;
    };

    const chartHex = t.chartColor || '#6366f1';
    const areaPathWrong = buildPath(wrongGuesses, `${chartHex}78`, chartHex);
    const areaPathCorrect = buildPath(correctGuesses, 'rgba(0, 255, 136, 0.58)', '#00ff88', 'filter: drop-shadow(0 0 8px rgba(0, 255, 136, 0.85));');
    const areaPath = areaPathWrong + areaPathCorrect;

    // Agrupar respuestas únicas para mostrar tooltip al rozar o tocar cada pico
    const freqMap = {};
    guesses.forEach(g => {
      const key = String(g);
      freqMap[key] = (freqMap[key] || 0) + 1;
    });
    const hotspots = Object.keys(freqMap).map(k => {
      const val = Number(k);
      const count = freqMap[k];
      const isCorrect = correctAns !== null && val === correctAns;
      let dAtVal = 0;
      for (let g = 0; g < guesses.length; g++) {
        const d = (val - guesses[g]) / sigma;
        dAtVal += Math.exp(-0.5 * d * d);
      }
      const xPct = (((val - min) / span) * 100);
      const cx = (padX + ((val - min) / span) * plotW).toFixed(1);
      const cy = peak > 0 ? (baseY - (dAtVal / peak) * 165).toFixed(1) : baseY;
      const dotFill = isCorrect ? '#00ff88' : chartHex;
      const dotStyle = isCorrect ? 'filter: drop-shadow(0 0 6px rgba(0, 255, 136, 0.95));' : '';
      return `
        <g class="sp-guess-hotspot"
           onmouseenter="window.SlidesPollView.showGuessTooltip(${val}, ${count}, ${xPct.toFixed(2)}, ${isCorrect})"
           ontouchstart="window.SlidesPollView.showGuessTooltip(${val}, ${count}, ${xPct.toFixed(2)}, ${isCorrect})"
           onclick="window.SlidesPollView.showGuessTooltip(${val}, ${count}, ${xPct.toFixed(2)}, ${isCorrect})"
           onmouseleave="window.SlidesPollView.hideGuessTooltip()">
          <rect x="${(Number(cx) - 18).toFixed(1)}" y="12" width="36" height="${baseY - 6}" fill="transparent" />
          <circle cx="${cx}" cy="${cy}" r="${isCorrect ? 6 : 5}" fill="${dotFill}" stroke="#ffffff" stroke-width="2" style="${dotStyle}" />
        </g>
      `;
    }).join('');

    const tickStep = span <= 10 ? 1 : (span <= 20 ? 2 : (span <= 40 ? 5 : 10));
    const tickValues = [];
    const firstTick = Math.ceil(min / tickStep) * tickStep;
    if (min < firstTick) tickValues.push(min);
    for (let v = firstTick; v <= max; v += tickStep) {
      tickValues.push(v);
    }
    if (tickValues[tickValues.length - 1] !== max) tickValues.push(max);

    const tickColor = t.isDark ? '#e2e8f0' : '#334155';
    const ticks = tickValues.map(val => {
      const ratio = (val - min) / span;
      const label = Number.isInteger(val) ? String(val) : val.toFixed(1);
      const x = (padX + plotW * ratio).toFixed(1);
      return `
        <line x1="${x}" y1="${baseY + 4}" x2="${x}" y2="${baseY + 11}" stroke="${t.isDark ? '#64748b' : '#cbd5e1'}" stroke-width="1.5" />
        <text x="${x}" y="${baseY + 29}" text-anchor="middle" fill="${tickColor}" font-size="13.5" font-weight="750">${label}</text>
      `;
    }).join('');

    return `
      <div class="sp-guess-wrap">
        ${stats.avg !== null ? `<div class="sp-guess-avg-pill">Promedio: <strong>${stats.avg.toFixed(1)}</strong></div>` : ''}
        <div class="sp-guess-stage">
          <div id="sp-guess-tooltip" class="sp-guess-tooltip" style="display:none;"></div>
          <svg viewBox="0 0 ${W} ${H}" class="sp-guess-svg" preserveAspectRatio="xMidYMid meet">
            ${areaPath}
            <rect x="${padX}" y="${baseY - 3}" width="${plotW}" height="6" rx="3" fill="${chartHex}" />
            ${ticks}
            ${hotspots}
          </svg>
        </div>
      </div>
    `;
  },

  showGuessTooltip(val, count, xPct, isCorrect = false) {
    const tip = document.getElementById('sp-guess-tooltip');
    if (!tip) return;
    const clampedPct = Math.max(8, Math.min(92, Number(xPct || 50)));
    tip.innerHTML = `${isCorrect ? '<span style="color:#00ff88;">🎯 ¡Correcto!</span> · ' : ''}Número: <strong>${val}</strong> · ${count} ${count === 1 ? 'voto' : 'votos'}`;
    tip.style.left = `${clampedPct}%`;
    tip.style.display = 'block';
  },

  hideGuessTooltip() {
    const tip = document.getElementById('sp-guess-tooltip');
    if (tip) tip.style.display = 'none';
  },

  renderMultipleBars(stats) {
    if (!stats.items || stats.items.length === 0) {
      return `
        <div class="sp-wc-empty" style="padding: 2.5rem 1rem; width: 100%;">
          <p>Agrega tus opciones a la derecha y pulsa <strong>Guardar cambios</strong> para ver las columnas aquí.</p>
        </div>
      `;
    }
    return `
      <div class="sp-mc-grid-bg" aria-hidden="true">
        <span></span><span></span><span></span><span></span>
      </div>
      ${stats.items.map(it => {
        const share = Number(it.sharePct || 0).toFixed(1);
        const hPct = it.count > 0 ? Math.max(12, Math.min(68, it.pct * 0.68)) : 4;
        const voteWord = it.count === 1 ? 'voto' : 'votos';
        const topMedia = it.image
          ? `<img src="${this.escapeHtml(it.image)}" alt="" class="sp-mc-top-img" />`
          : (it.emoji ? this.renderRichEmoji(it.emoji, 52) : '');
        return `
          <div class="sp-mc-col" style="--bar-color: ${it.color};">
            <div class="sp-mc-bar-area">
              <span class="sp-mc-pct" style="color: ${it.color};">${share}%</span>
              ${topMedia}
              <div class="sp-mc-bar-glass ${it.count === 0 ? 'is-empty' : ''}" style="height: ${hPct}%;">
                <span class="sp-mc-bar-shine"></span>
              </div>
            </div>
            <div class="sp-mc-label">${this.escapeHtml(it.label)}</div>
            <div class="sp-mc-votes">${it.count} ${voteWord}</div>
          </div>
        `;
      }).join('')}
    `;
  },

  renderRankingBars(stats) {
    if (!stats.items || stats.items.length === 0) {
      return `
        <div class="sp-wc-empty" style="padding: 2.5rem 1rem;">
          <p>Agrega tus elementos a la derecha y pulsa <strong>Guardar cambios</strong> para ver el ranking aquí.</p>
        </div>
      `;
    }
    const hasScores = !!stats.hasAnyScore || stats.totalRespondents > 0;
    return stats.items.map((it) => `
      <div class="sp-ranking-row">
        <div class="sp-ranking-row-head">
          <span class="sp-ranking-label">${this.escapeHtml(it.label)}</span>
          ${hasScores ? `<span class="sp-ranking-score">${Number.isInteger(it.score) ? it.score : it.score.toFixed(1)} ${it.score === 1 ? 'pt' : 'pts'}</span>` : ''}
        </div>
        <div class="sp-ranking-track" style="--rank-color: ${it.color};">
          <div class="sp-ranking-accent" style="background: ${it.color};"></div>
          <div class="sp-ranking-fill" style="width: ${it.pct.toFixed(1)}%; background: ${it.color};"></div>
        </div>
      </div>
    `).join('');
  },

  renderWordCloudItems(stats) {
    if (!stats.words || stats.words.length === 0) {
      return `
        <div class="sp-wc-empty">
          <div style="margin-bottom:0.4rem;">${this.e3d('cloud', 46)}</div>
          <p>Esperando palabras del público... Cambia a <strong>Vista Votante</strong> o comparte el link.</p>
        </div>
      `;
    }
    return stats.words.map((w, i) => {
      const sizeRem = Math.min(5.0, 1.25 + (w.count - 1) * 0.65).toFixed(2);
      const weight = w.count >= 3 ? 900 : (w.count === 2 ? 800 : 700);
      const rot = (i % 5 === 1) ? '-4deg' : ((i % 5 === 3) ? '4deg' : '0deg');
      return `
        <span class="sp-wc-word" style="font-size:${sizeRem}rem; font-weight:${weight}; color:${w.color}; transform: rotate(${rot}); transition: font-size 0.35s ease, transform 0.35s ease;" title="${w.count} vez/veces">
          ${this.escapeHtml(w.word)}
          ${w.count > 1 ? `<sup>${w.count}</sup>` : ''}
        </span>
      `;
    }).join('');
  },

  isAnonymousUser() {
    const u = window.appState && window.appState.currentUser;
    if (!u || u.isGuest) return true;
    const r = String(u.role || '').toLowerCase().trim();
    return r === 'guest' || r === 'anonimo' || r === 'anónimo';
  },

  hasLockedVote(slideId) {
    if (!slideId) return false;
    try {
      if (this.pin && localStorage.getItem(`mentix_voted_${this.pin}_${slideId}`) === '1') return true;
    } catch (e) {}
    return !!(this.votesBySlide && this.votesBySlide[slideId] && this._voterId && this.votesBySlide[slideId][this._voterId]);
  },

  lockVoteForSlide(slideId) {
    if (!this.pin || !slideId) return;
    try { localStorage.setItem(`mentix_voted_${this.pin}_${slideId}`, '1'); } catch (e) {}
  },

  renderVoterView(slide) {
    if (this.hasVotedCurrentSlide || (slide && this.hasLockedVote(slide.id))) {
      return `
        <div class="sp-voter-card sp-voter-done">
          <div class="sp-voter-brand">${this.e3d('chart', 18)} <strong>MENTIX</strong> · Votación en Vivo</div>
          <div style="margin: 1rem 0 0.5rem;">${this.e3d('check', 52)}</div>
          <h2 style="margin: 0 0 0.5rem; color: #0f172a; font-size: 1.5rem; font-weight: 900;">¡Tu voto quedó registrado!</h2>
          <p style="color: #64748b; margin: 0 0 1.25rem; line-height: 1.45;">Tu respuesta se envió en tiempo real y ya no se puede modificar. Espera a que el presentador avance a la siguiente diapositiva.</p>
          ${!this.voterOnly && !this.isAnonymousUser() ? `
            <div style="display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap;">
              <button type="button" class="sp-btn sp-btn-primary" onclick="window.SlidesPollView.switchMode('fullscreen')">
                ${this.e3d('tv', 17)} Ver Diapositiva en Grande
              </button>
            </div>
          ` : ''}
        </div>
      `;
    }

    if (slide && slide.type === 'wordcloud') {
      const maxW = Math.max(1, Math.min(5, Number(slide.maxWords || 3)));
      return `
        <div class="sp-voter-card">
          <div class="sp-voter-brand">${this.e3d('cloud', 18)} <strong>MENTIX</strong> · Código ${this.formatPin(this.pin)}</div>
          <h2 class="sp-voter-question">${this.escapeHtml(slide.question)}</h2>
          <div class="sp-voter-items">
            ${Array.from({ length: maxW }).map((_, idx) => `
              <div class="sp-field">
                <label>Palabra ${idx + 1}${idx === 0 ? ' *' : ' (opcional)'}</label>
                <input type="text" id="sp-wc-input-${idx}" maxlength="${Number(slide.maxChars || 28)}" placeholder="Escribe una palabra corta..." />
              </div>
            `).join('')}
          </div>
          <button type="button" class="sp-submit-btn" onclick="window.SlidesPollView.submitWordCloudVote()">
            Enviar Palabras
          </button>
        </div>
      `;
    }

    if (slide && slide.type === 'guess') {
      const min = (slide.min !== '' && slide.min !== undefined && slide.min !== null) ? Number(slide.min) : 0;
      const maxRaw = (slide.max !== '' && slide.max !== undefined && slide.max !== null) ? Number(slide.max) : 10;
      const max = Math.min(100, Math.max(min + 1, maxRaw));
      const step = (slide.step !== '' && slide.step !== undefined && slide.step !== null && Number(slide.step) > 0) ? Number(slide.step) : 1;
      const val = this.voterGuess !== undefined && this.voterGuess !== null ? Number(this.voterGuess) : min;
      return `
        <div class="sp-voter-card">
          <div class="sp-voter-brand">${this.e3d('target', 18)} <strong>MENTIX</strong> · Código ${this.formatPin(this.pin)}</div>
          <h2 class="sp-voter-question">${this.escapeHtml(slide.question || 'Adivina el número')}</h2>
          <div class="sp-voter-guess-box">
            <div class="sp-voter-guess-val">Tu respuesta: <strong id="sp-voter-guess-num">${val}</strong></div>
            <div class="sp-voter-slider-row">
              <span class="sp-bound-num">${min}</span>
              <input type="range" min="${min}" max="${max}" step="${step}" value="${val}" style="accent-color: #5b6ef5;" oninput="window.SlidesPollView.setVoterGuess(this.value)" />
              <span class="sp-bound-num">${max}</span>
            </div>
          </div>
          <button type="button" class="sp-submit-btn" onclick="window.SlidesPollView.submitGuessVote()">
            Enviar Respuesta
          </button>
        </div>
      `;
    }

    if (slide && slide.type === 'multiple') {
      const items = slide.items || [];
      return `
        <div class="sp-voter-card">
          <div class="sp-voter-brand">${this.e3d('check', 18)} <strong>MENTIX</strong> · Código ${this.formatPin(this.pin)}</div>
          <h2 class="sp-voter-question">${this.escapeHtml(slide.question || 'Elige una opción')}</h2>
          <div class="sp-voter-items">
            ${items.length === 0 ? `
              <div class="sp-wc-empty" style="padding: 1.5rem 1rem;"><p>Aún no hay opciones disponibles.</p></div>
            ` : items.map(it => {
              const selected = this.voterChoice === it.id;
              return `
                <button type="button" class="sp-voter-mc-opt ${selected ? 'selected' : ''}" style="--mc-color:${it.color};" onclick="window.SlidesPollView.selectMultipleChoice('${it.id}')">
                  <span class="sp-voter-mc-radio"></span>
                  ${it.image ? `<img src="${this.escapeHtml(it.image)}" alt="" class="sp-voter-mc-img" />` : (it.emoji ? this.renderRichEmoji(it.emoji, 28) : '')}
                  <span class="sp-voter-mc-text">${this.escapeHtml(it.label)}</span>
                </button>
              `;
            }).join('')}
          </div>
          ${items.length > 0 ? `
            <button type="button" class="sp-submit-btn" onclick="window.SlidesPollView.submitMultipleVote()">
              Enviar Respuesta
            </button>
          ` : ''}
        </div>
      `;
    }

    if (slide && slide.type === 'ranking') {
      const items = slide.items || [];
      if (!Array.isArray(this.voterRankOrder) || this.voterRankOrder.length !== items.length) {
        this.voterRankOrder = items.map(it => it.id);
      }
      const itemById = {};
      items.forEach(it => { itemById[it.id] = it; });
      const ordered = this.voterRankOrder.map(id => itemById[id]).filter(Boolean);

      return `
        <div class="sp-voter-card">
          <div class="sp-voter-brand">${this.e3d('trophy', 18)} <strong>MENTIX</strong> · Código ${this.formatPin(this.pin)}</div>
          <h2 class="sp-voter-question">${this.escapeHtml(slide.question || 'Ordena las opciones de mayor a menor preferencia')}</h2>
          <p style="margin:0 0 1rem; font-size:0.85rem; color:#64748b;">Usa las flechas ↑ ↓ para ordenar del <strong>1º</strong> al <strong>${ordered.length}º</strong> lugar.</p>
          <div class="sp-voter-items">
            ${ordered.length === 0 ? `
              <div class="sp-wc-empty" style="padding: 1.5rem 1rem;"><p>Aún no hay elementos para ordenar.</p></div>
            ` : ordered.map((it, idx) => `
              <div class="sp-voter-rank-item">
                <span class="sp-voter-rank-badge" style="background:${it.color};">${idx + 1}º</span>
                <span class="sp-voter-rank-label">${this.escapeHtml(it.label)}</span>
                <div class="sp-voter-rank-arrows">
                  <button type="button" class="sp-rank-move-btn" ${idx === 0 ? 'disabled' : ''} onclick="window.SlidesPollView.moveRankItem(${idx}, -1)" title="Subir">↑</button>
                  <button type="button" class="sp-rank-move-btn" ${idx === ordered.length - 1 ? 'disabled' : ''} onclick="window.SlidesPollView.moveRankItem(${idx}, 1)" title="Bajar">↓</button>
                </div>
              </div>
            `).join('')}
          </div>
          ${ordered.length > 0 ? `
            <button type="button" class="sp-submit-btn" onclick="window.SlidesPollView.submitRankingVote()">
              Enviar Ranking
            </button>
          ` : ''}
        </div>
      `;
    }

    const min = Number(slide.min ?? 0);
    const max = Number(slide.max ?? 4);
    const mid = Math.round((min + max) / 2);

    return `
      <div class="sp-voter-card">
        <div class="sp-voter-brand">${this.e3d('chart', 18)} <strong>MENTIX</strong> · Código ${this.formatPin(this.pin)}</div>
        <h2 class="sp-voter-question">${this.escapeHtml(slide.question)}</h2>

        <div class="sp-voter-items">
          ${slide.items.map(it => {
            const isSkipped = !!this.voterSkipped[it.id];
            const val = this.voterDraft[it.id] !== undefined ? Number(this.voterDraft[it.id]) : mid;
            return `
              <div class="sp-voter-item ${isSkipped ? 'is-skipped' : ''}">
                <div class="sp-voter-item-head">
                  <span class="sp-voter-item-title">${this.escapeHtml(it.label)}</span>
                  <button type="button" class="sp-skip-btn ${isSkipped ? 'active' : ''}" onclick="window.SlidesPollView.toggleSkip('${it.id}')">
                    ${isSkipped ? 'Omitido' : 'Omitir'}
                  </button>
                </div>
                <div class="sp-voter-val-label" id="sp-voter-val-${it.id}" style="color: ${it.color};">
                  ${isSkipped ? 'Omitido' : val}
                </div>
                <div class="sp-voter-slider-row">
                  <span class="sp-bound-num">${min}</span>
                  <input type="range" min="${min}" max="${max}" step="1" value="${val}" ${isSkipped ? 'disabled' : ''} style="accent-color: ${it.color};" oninput="window.SlidesPollView.setDraftValue('${it.id}', this.value)" />
                  <span class="sp-bound-num">${max}</span>
                </div>
                <div class="sp-voter-bounds-text">
                  <span>${this.escapeHtml(slide.minLabel || '')}</span>
                  <span>${this.escapeHtml(slide.maxLabel || '')}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <button type="button" class="sp-submit-btn" onclick="window.SlidesPollView.submitVote()">
          Enviar Respuesta
        </button>
      </div>
    `;
  },

  toggleDesignDrawer() {
    this.designExpanded = !this.designExpanded;
    this.render();
  },

  renderDesignCustomizer(slide) {
    const st = (slide && slide.style) ? slide.style : {};
    const bgPreset = st.bgPreset || 'white';
    const fontFamily = st.fontFamily || 'sans';
    const textColorVal = (st.textColor && st.textColor !== 'auto') ? st.textColor : (bgPreset === 'dark' || bgPreset === 'gradient' ? '#ffffff' : '#0B1F44');
    const items = Array.isArray(slide && slide.items) ? slide.items : [];
    const showItemColors = (slide && (slide.type === 'multiple' || slide.type === 'scales' || !slide.type || slide.type === 'ranking')) && items.length > 0;
    const expanded = this.designExpanded !== false;

    return `
      <div class="sp-design-box">
        <button type="button" class="sp-design-banner" onclick="window.SlidesPollView.toggleDesignDrawer()" aria-expanded="${expanded}">
          <span>${this.e3d('palette', 20)} Personalizar Diseño</span>
          <span class="sp-design-chevron ${expanded ? 'is-open' : ''}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </span>
        </button>

        ${expanded ? `
          <div class="sp-design-body">
            <div class="sp-field">
              <label style="display:inline-flex; align-items:center; gap:0.35rem;">${this.e3d('picture', 14)} Fondo de diapositiva</label>
              <div class="sp-bg-pills-grid">
                <button type="button" class="sp-design-pill ${bgPreset === 'white' ? 'active' : ''}" onclick="window.SlidesPollView.setSlideBgPreset('white')">Blanco ${bgPreset === 'white' ? '<span class="sp-pill-chk">✓</span>' : ''}</button>
                <button type="button" class="sp-design-pill ${bgPreset === 'dark' ? 'active' : ''}" onclick="window.SlidesPollView.setSlideBgPreset('dark')">⬛ Negro</button>
                <button type="button" class="sp-design-pill ${bgPreset === 'gradient' ? 'active' : ''}" onclick="window.SlidesPollView.setSlideBgPreset('gradient')">${this.e3d('rainbow', 14)} Color</button>
                <label class="sp-design-color-chip" title="Color personalizado">
                  <input type="color" value="${this.escapeHtml(st.bgColor || '#1e293b')}" oninput="window.SlidesPollView.setSlideBgCustomColor(this.value)" />
                </label>
              </div>
              <div class="sp-design-media-btns">
                <label class="sp-design-pill" style="cursor:pointer; margin:0; flex:1; justify-content:center;">
                  ${this.e3d('folder', 15)} Imagen fondo
                  <input type="file" accept="image/*" style="display:none;" onchange="window.SlidesPollView.handleSlideBgUpload(this.files[0])" />
                </label>
                <label class="sp-design-pill" style="cursor:pointer; margin:0; flex:1; justify-content:center;">
                  ${this.e3d('picture', 15)} Imagen pregunta
                  <input type="file" accept="image/*" style="display:none;" onchange="window.SlidesPollView.handleQuestionImageUpload(this.files[0])" />
                </label>
                ${(st.bgImage || (slide && slide.questionImage)) ? `
                  <button type="button" class="sp-design-pill" onclick="window.SlidesPollView.setSlideStyleProp('bgImage', ''); window.SlidesPollView.clearQuestionImage();">✕ Quitar img</button>
                ` : ''}
              </div>
            </div>

            <div class="sp-design-row-2">
              <div class="sp-field">
                <label>${this.e3d('abc', 15)} Tipografía título</label>
                <select class="sp-design-select" onchange="window.SlidesPollView.setSlideStyleProp('fontFamily', this.value)">
                  <option value="sans" ${fontFamily === 'sans' ? 'selected' : ''}>Moderna (Sans)</option>
                  <option value="serif" ${fontFamily === 'serif' ? 'selected' : ''}>Elegante (Serif)</option>
                  <option value="rounded" ${fontFamily === 'rounded' ? 'selected' : ''}>Suave (Rounded)</option>
                  <option value="display" ${fontFamily === 'display' ? 'selected' : ''}>Impacto (Display)</option>
                  <option value="mono" ${fontFamily === 'mono' ? 'selected' : ''}>Técnica (Mono)</option>
                </select>
              </div>
              <div class="sp-field">
                <label>${this.e3d('palette', 15)} Color texto</label>
                <div class="sp-text-color-row">
                  <label class="sp-hex-pill">
                    <input type="color" class="sp-design-color-input" value="${this.escapeHtml(textColorVal)}" oninput="window.SlidesPollView.setSlideStyleProp('textColor', this.value)" />
                    <span>${this.escapeHtml(textColorVal.toUpperCase())}</span>
                  </label>
                  <button type="button" class="sp-design-pill" onclick="window.SlidesPollView.setSlideStyleProp('textColor', 'auto')">Auto</button>
                </div>
              </div>
            </div>

            ${slide && slide.type === 'guess' ? `
              <div class="sp-field">
                <label>Color de la gráfica</label>
                <input type="color" class="sp-design-color-input" value="${this.escapeHtml(st.chartColor || '#6366f1')}" oninput="window.SlidesPollView.setSlideStyleProp('chartColor', this.value)" />
              </div>
            ` : ''}

            ${showItemColors ? `
              <div class="sp-field">
                <div class="sp-section-bar">${this.e3d('chart', 15)} Colores de las gráficas</div>
                <div id="sp-item-colors-list" class="sp-item-colors-card">
                  ${items.map((it, idx) => `
                    <label class="sp-item-color-chip" title="${this.escapeHtml(it.label)}">
                      <input type="color" value="${this.escapeHtml(it.color || this.COLORS[idx % this.COLORS.length])}" oninput="window.SlidesPollView.setItemColor(${idx}, this.value)" />
                      <span>${this.escapeHtml(it.label)}</span>
                    </label>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            ${slide && slide.type === 'multiple' && items.length > 0 ? `
              <div class="sp-field">
                <div class="sp-section-bar">${this.e3d('picture', 15)} Emoji o imagen encima de cada gráfica</div>
                <div id="sp-mc-media-list" class="sp-mc-media-card">
                  ${this.renderMcMediaRowsHtml(items)}
                </div>
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>
    `;
  },

  renderMcMediaRowsHtml(items) {
    const cats = this.EMOJI_PICKER_CATS || [];
    const activeCat = cats.find(c => c.id === this.emojiPickerCat) || cats[0];
    return (items || []).map((it, idx) => {
      const isOpen = this.openEmojiPickerIdx === idx;
      return `
        <div class="sp-mc-media-item-wrap">
          <div class="sp-mc-media-row">
            <span class="sp-mc-media-name">${this.escapeHtml(it.label)}</span>
            <div class="sp-mc-emoji-combo">
              <input type="text" class="sp-mc-emoji-inp" placeholder="😀" maxlength="8" value="${this.escapeHtml(it.emoji || '')}" oninput="window.SlidesPollView.setItemEmoji(${idx}, this.value)" title="Escribe un emoji" />
              <button type="button" class="sp-mc-emoji-arrow ${isOpen ? 'open' : ''}" onclick="window.SlidesPollView.toggleEmojiPicker(${idx})" title="Elegir emoji del teclado" aria-label="Elegir emoji del teclado">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
            </div>
            <label class="sp-design-pill" style="cursor:pointer; margin:0; padding:0.22rem 0.45rem;" title="Subir imagen">
              ${this.e3d('picture', 16)}
              <input type="file" accept="image/*" style="display:none;" onchange="window.SlidesPollView.handleItemImageUpload(${idx}, this.files[0])" />
            </label>
            ${it.image ? `<button type="button" class="sp-design-pill" style="padding:0.22rem 0.4rem;" onclick="window.SlidesPollView.clearItemImage(${idx})" title="Quitar imagen">✕</button>` : ''}
          </div>
          ${isOpen && activeCat ? `
            <div class="sp-emoji-keyboard">
              <div class="sp-emoji-kb-tabs">
                ${cats.map(c => `
                  <button type="button" class="sp-emoji-kb-tab ${c.id === activeCat.id ? 'active' : ''}" onclick="window.SlidesPollView.setEmojiPickerCat('${c.id}')" title="${c.label}">${c.icon}</button>
                `).join('')}
                <button type="button" class="sp-emoji-kb-clear" onclick="window.SlidesPollView.pickItemEmoji(${idx}, '')" title="Quitar emoji">✕</button>
              </div>
              <div class="sp-emoji-kb-grid">
                ${activeCat.list.map(em => `
                  <button type="button" class="sp-emoji-kb-btn ${it.emoji === em ? 'selected' : ''}" onclick="window.SlidesPollView.pickItemEmoji(${idx}, '${em}')">${em}</button>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  },

  toggleEmojiPicker(idx) {
    this.openEmojiPickerIdx = (this.openEmojiPickerIdx === idx) ? null : idx;
    const slide = this.getActiveSlide();
    const listBox = document.getElementById('sp-mc-media-list');
    if (listBox && slide && Array.isArray(slide.items)) {
      listBox.innerHTML = this.renderMcMediaRowsHtml(slide.items);
    } else {
      this.render();
    }
  },

  setEmojiPickerCat(catId) {
    this.emojiPickerCat = catId;
    const slide = this.getActiveSlide();
    const listBox = document.getElementById('sp-mc-media-list');
    if (listBox && slide && Array.isArray(slide.items)) {
      listBox.innerHTML = this.renderMcMediaRowsHtml(slide.items);
    }
  },

  pickItemEmoji(idx, emoji) {
    this.setItemEmoji(idx, emoji);
    this.openEmojiPickerIdx = null;
    const slide = this.getActiveSlide();
    const listBox = document.getElementById('sp-mc-media-list');
    if (listBox && slide && Array.isArray(slide.items)) {
      listBox.innerHTML = this.renderMcMediaRowsHtml(slide.items);
    }
  },

  renderEditorPanel(slide) {
    if (slide && slide.type === 'wordcloud') {
      return `
        <div class="sp-editor-panel">
          <div class="sp-editor-grid">
            <div class="sp-field" style="grid-column: 1 / -1;">
              <label>${this.e3d('chat', 15)} Pregunta para la Nube de Palabras</label>
              <input type="text" id="sp-ed-question" placeholder="Escribe tu pregunta..." value="${this.escapeHtml(slide.question)}" oninput="window.SlidesPollView.livePreviewEditor()" />
            </div>
            <div class="sp-field" style="grid-column: 1 / -1;">
              <label>${this.e3d('abc', 15)} Palabras por persona</label>
              <input type="number" id="sp-ed-maxwords" placeholder="Ej. 3" value="${slide.maxWords !== '' && slide.maxWords !== undefined ? Number(slide.maxWords) : ''}" min="1" max="5" oninput="window.SlidesPollView.livePreviewEditor()" />
            </div>
          </div>
          ${this.renderDesignCustomizer(slide)}
          <div style="display: flex; justify-content: flex-end; margin-top: 0.75rem;">
            <button type="button" id="sp-save-editor-btn" class="sp-btn sp-btn-primary" style="width:100%;" onclick="window.SlidesPollView.saveEditorChanges()">${this.e3d('save', 17)} Guardar cambios</button>
          </div>
        </div>
      `;
    }

    if (slide && slide.type === 'guess') {
      return `
        <div class="sp-editor-panel">
          <div class="sp-editor-grid">
            <div class="sp-field" style="grid-column: 1 / -1;">
              <label>${this.e3d('chat', 15)} Pregunta (Adivinar Número)</label>
              <input type="text" id="sp-ed-question" placeholder="Escribe tu pregunta..." value="${this.escapeHtml(slide.question)}" oninput="window.SlidesPollView.livePreviewEditor()" />
            </div>
            <div class="sp-field">
              <label>${this.e3d('sliders', 15)} Valor mínimo</label>
              <input type="number" id="sp-ed-min" placeholder="0" min="0" max="99" value="${slide.min !== '' && slide.min !== undefined ? Number(slide.min) : ''}" oninput="window.SlidesPollView.livePreviewEditor()" />
            </div>
            <div class="sp-field">
              <label>${this.e3d('sliders', 15)} Valor máximo (100)</label>
              <input type="number" id="sp-ed-max" placeholder="100" min="1" max="100" value="${slide.max !== '' && slide.max !== undefined ? Number(slide.max) : ''}" oninput="window.SlidesPollView.livePreviewEditor()" />
            </div>
            <div class="sp-field">
              <label>${this.e3d('tag', 15)} Incremento</label>
              <input type="number" id="sp-ed-step" placeholder="1" min="0.1" step="any" value="${slide.step !== '' && slide.step !== undefined ? Number(slide.step) : ''}" oninput="window.SlidesPollView.livePreviewEditor()" />
            </div>
            <div class="sp-field">
              <label>${this.e3d('target', 15)} Número correcto</label>
              <input type="number" id="sp-ed-correct" placeholder="Ej. 42" min="0" max="100" step="any" value="${slide.correctAnswer !== '' && slide.correctAnswer !== undefined ? Number(slide.correctAnswer) : ''}" oninput="window.SlidesPollView.livePreviewEditor()" />
            </div>
          </div>
          ${this.renderDesignCustomizer(slide)}
          <div style="display: flex; justify-content: flex-end; margin-top: 0.75rem;">
            <button type="button" id="sp-save-editor-btn" class="sp-btn sp-btn-primary" style="width:100%;" onclick="window.SlidesPollView.saveEditorChanges()">${this.e3d('save', 17)} Guardar cambios</button>
          </div>
        </div>
      `;
    }

    if (slide && slide.type === 'multiple') {
      return `
        <div class="sp-editor-panel">
          <div class="sp-editor-grid">
            <div class="sp-field" style="grid-column: 1 / -1;">
              <label>${this.e3d('chat', 15)} Pregunta de Opción Múltiple</label>
              <input type="text" id="sp-ed-question" placeholder="Escribe tu pregunta..." value="${this.escapeHtml(slide.question)}" oninput="window.SlidesPollView.livePreviewEditor()" />
            </div>
            <div class="sp-field" style="grid-column: 1 / -1;">
              <div class="sp-section-bar">${this.e3d('memo', 15)} Opciones de respuesta (una por línea)</div>
              <textarea id="sp-ed-items" rows="4" placeholder="Escribe cada opción en una línea..." oninput="window.SlidesPollView.livePreviewEditor()">${(slide.items || []).map(i => this.escapeHtml(i.label)).join('\n')}</textarea>
            </div>
          </div>
          ${this.renderDesignCustomizer(slide)}
          <div style="display: flex; justify-content: flex-end; margin-top: 0.75rem;">
            <button type="button" id="sp-save-editor-btn" class="sp-btn sp-btn-primary" style="width:100%;" onclick="window.SlidesPollView.saveEditorChanges()">${this.e3d('save', 17)} Guardar cambios</button>
          </div>
        </div>
      `;
    }

    if (slide && slide.type === 'ranking') {
      const items = slide.items || [];
      const rankPts = Array.isArray(slide.rankPoints) ? slide.rankPoints : [];
      return `
        <div class="sp-editor-panel">
          <div class="sp-editor-grid">
            <div class="sp-field" style="grid-column: 1 / -1;">
              <label>${this.e3d('chat', 15)} Título / Pregunta del Ranking</label>
              <input type="text" id="sp-ed-question" placeholder="Escribe tu pregunta..." value="${this.escapeHtml(slide.question)}" oninput="window.SlidesPollView.livePreviewEditor()" />
            </div>
            <div class="sp-field" style="grid-column: 1 / -1;">
              <div class="sp-section-bar">${this.e3d('memo', 15)} Opciones (una por línea)</div>
              <textarea id="sp-ed-items" rows="4" placeholder="Escribe cada opción en una línea..." oninput="window.SlidesPollView.livePreviewEditor()">${items.map(i => this.escapeHtml(i.label)).join('\n')}</textarea>
            </div>
            <div class="sp-field" style="grid-column: 1 / -1;">
              <div class="sp-section-bar">${this.e3d('trophy', 15)} Valor de cada puesto (ej. 1:5, 2:4)</div>
              <textarea id="sp-ed-rank-points" rows="3" placeholder="1:5&#10;2:4&#10;3:3" oninput="window.SlidesPollView.livePreviewEditor()">${this.escapeHtml(slide.rankPointsRaw !== undefined ? slide.rankPointsRaw : rankPts.map((v, i) => (v !== undefined && v !== null && v !== '') ? `${i + 1}:${v}` : '').filter(Boolean).join('\n'))}</textarea>
            </div>
          </div>
          ${this.renderDesignCustomizer(slide)}
          <div style="display: flex; justify-content: flex-end; margin-top: 0.75rem;">
            <button type="button" id="sp-save-editor-btn" class="sp-btn sp-btn-primary" style="width:100%;" onclick="window.SlidesPollView.saveEditorChanges()">${this.e3d('save', 17)} Guardar cambios</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="sp-editor-panel">
        <div class="sp-editor-grid">
          <div class="sp-field" style="grid-column: 1 / -1;">
            <label>${this.e3d('chat', 15)} Título / Pregunta de la Diapositiva</label>
            <input type="text" id="sp-ed-question" placeholder="Escribe tu pregunta..." value="${this.escapeHtml(slide.question)}" oninput="window.SlidesPollView.livePreviewEditor()" />
          </div>
          <div class="sp-field">
            <label>${this.e3d('sliders', 15)} Valor mínimo</label>
            <input type="number" id="sp-ed-min" placeholder="0" value="${slide.min !== '' && slide.min !== undefined ? Number(slide.min) : ''}" min="0" max="1" oninput="window.SlidesPollView.livePreviewEditor()" />
          </div>
          <div class="sp-field">
            <label>${this.e3d('sliders', 15)} Valor máximo</label>
            <input type="number" id="sp-ed-max" placeholder="4" value="${slide.max !== '' && slide.max !== undefined ? Number(slide.max) : ''}" min="3" max="10" oninput="window.SlidesPollView.livePreviewEditor()" />
          </div>
          <div class="sp-field">
            <label>${this.e3d('tag', 15)} Etiqueta izquierda</label>
            <input type="text" id="sp-ed-min-label" placeholder="Ej. En desacuerdo" value="${this.escapeHtml(slide.minLabel || '')}" oninput="window.SlidesPollView.livePreviewEditor()" />
          </div>
          <div class="sp-field">
            <label>${this.e3d('tag', 15)} Etiqueta derecha</label>
            <input type="text" id="sp-ed-max-label" placeholder="Ej. De acuerdo" value="${this.escapeHtml(slide.maxLabel || '')}" oninput="window.SlidesPollView.livePreviewEditor()" />
          </div>
          <div class="sp-field" style="grid-column: 1 / -1;">
            <div class="sp-section-bar">${this.e3d('memo', 15)} Elementos a valorar (uno por línea)</div>
            <textarea id="sp-ed-items" rows="3" placeholder="Escribe cada opción en una línea..." oninput="window.SlidesPollView.livePreviewEditor()">${(slide.items || []).map(i => this.escapeHtml(i.label)).join('\n')}</textarea>
          </div>
        </div>
        ${this.renderDesignCustomizer(slide)}
        <div style="display: flex; justify-content: flex-end; margin-top: 0.75rem;">
          <button type="button" id="sp-save-editor-btn" class="sp-btn sp-btn-primary" style="width:100%;" onclick="window.SlidesPollView.saveEditorChanges()">${this.e3d('save', 17)} Guardar cambios</button>
        </div>
      </div>
    `;
  },

  switchMode(nextMode) {
    this.mode = nextMode;
    if (nextMode === 'studio' || nextMode === 'fullscreen') {
      this.voterOnly = false;
    }
    if (nextMode === 'fullscreen') {
      this.broadcastSlideState();
    }
    this.render();
  },

  toggleFsQr() {
    this.showFsQr = !this.showFsQr;
    this.render();
  },

  openCodeEntryPage() {
    const origin = window.location.origin;
    const basePath = window.location.pathname.replace(/\/InnovaLab\/?$/i, '/');
    const joinUrl = `${origin}${basePath}#slides-poll?join=1`;
    window.open(joinUrl, '_blank', 'noopener');
  },

  getVisibilityLabel(vis) {
    if (vis === 'private') return '🔒 Privado';
    if (vis === 'enabled') return '✅ Habilitado';
    return '🌐 Público';
  },

  openVisibilityStep() {
    if (!this.deckMeta.visibility) this.deckMeta.visibility = 'public';
    this.showVisibilityModal = true;
    this.render();
  },

  setDeckVisibility(vis) {
    this.deckMeta.visibility = vis;
    this.render();
  },

  savePresentationVisibility() {
    this.showVisibilityModal = false;
    this.showPublishSuccess = true;
    this.saveLocalState();
    this.saveDeckToHomeIndex();
    this.persistDeckToSupabase();
    this.broadcastSlideState();
    this.render();
  },

  persistDeckToSupabase() {
    if (!this.pin) return;
    const vis = this.deckMeta.visibility || 'draft';
    const isPublic = vis === 'public';
    const user = (window.appState && window.appState.currentUser) || {};
    const deckId = 'slides_' + this.pin;
    const slideArr = Array.isArray(this.slides) ? this.slides : [];
    const filledSlides = slideArr.filter(s => s && String(s.question || '').trim().length > 0).length;
    const progressPct = slideArr.length > 0 ? Math.round((filledSlides / slideArr.length) * 100) : 0;
    const payloadObj = {
      id: deckId,
      title: this.deckMeta.title || 'Presentación en Vivo',
      description: this.deckMeta.shortDesc || 'Diapositiva interactiva en tiempo real.',
      category: 'slides_poll',
      categoryName: 'Diapositivas',
      author: user.name || user.email || 'Anfitrión',
      authorEmail: user.email || '',
      authorAvatar: user.avatar || 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bar%20chart/3D/bar_chart_3d.png',
      plays: 0,
      difficulty: 'En Vivo',
      banner: this.deckMeta.coverUrl || 'assets/projects_ui/card_data_gov.png',
      timePerQuestion: 0,
      pointsStandard: 0,
      isPublic: isPublic,
      approvalStatus: isPublic ? 'approved' : 'private',
      publicationStatus: isPublic ? 'published' : 'draft',
      visibility: vis,
      accessMode: isPublic ? 'public' : 'private',
      projectType: 'slides_poll',
      updatedAt: new Date().toISOString(),
      questions: [{
        type: 'slides_poll_deck',
        pin: this.pin,
        visibility: vis,
        ownerId: user.id || user.email || this._voterId || 'local_host',
        authorName: user.name || user.email || 'Anfitrión',
        authorEmail: user.email || '',
        filledSlides,
        progressPct,
        deckMeta: this.deckMeta,
        slides: slideArr
      }]
    };

    try {
      if (window.appState && Array.isArray(window.appState.challenges)) {
        const idx = window.appState.challenges.findIndex(c => c && c.id === deckId);
        if (idx >= 0) window.appState.challenges[idx] = payloadObj;
        else window.appState.challenges.unshift(payloadObj);
      }
      // Subir siempre (pública, privada o en proceso) para que el Admin pueda supervisar el proceso de todos
      if (window.appRouter && typeof window.appRouter.pushChallengeToCloud === 'function') {
        window.appRouter.pushChallengeToCloud(payloadObj).catch(() => {});
      }
      if (window.supabaseService && window.supabaseService.isConnected && window.supabaseService.client) {
        window.supabaseService.client.from('challenges').upsert({
          id: payloadObj.id,
          title: payloadObj.title,
          description: payloadObj.description,
          category: 'slides_poll',
          category_name: 'Diapositivas',
          author: payloadObj.author,
          author_avatar: payloadObj.authorAvatar,
          plays: 0,
          difficulty: 'En Vivo',
          banner: payloadObj.banner,
          time_per_question: 0,
          points_standard: 0,
          is_public: isPublic,
          questions: payloadObj.questions
        }).then(() => console.log('✅ Diapositiva sincronizada en Supabase')).catch(() => {});
      }
    } catch (e) {}
  },

  renderPublishSuccessStep() {
    const visLabel = this.getVisibilityLabel(this.deckMeta.visibility);
    const slideCount = Array.isArray(this.slides) ? this.slides.length : 1;
    return `
      <div class="sp-vis-backdrop">
        <div class="sp-vis-modal" style="max-width:540px; text-align:center; padding:2rem 1.75rem;">
          <div class="sp-wizard-steps" style="justify-content:center; margin-bottom:1.15rem;">
            <span class="sp-step-pill done">1. Portada</span>
            <span class="sp-step-sep">→</span>
            <span class="sp-step-pill done">2. Diapositivas</span>
            <span class="sp-step-sep">→</span>
            <span class="sp-step-pill done">3. Visibilidad</span>
            <span class="sp-step-sep">→</span>
            <span class="sp-step-pill active">4. ¡Publicado!</span>
          </div>
          <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Trophy/3D/trophy_3d.png" style="width:74px; height:74px; object-fit:contain; margin:0 auto 0.75rem; filter:drop-shadow(0 10px 18px rgba(245,158,11,0.4));" alt="🏆" />
          <h2 style="font-size:1.75rem; font-weight:950; margin:0 0 0.4rem; color:#0f172a;">¡Diapositiva Lista y Publicada!</h2>
          <p style="font-size:0.95rem; color:#475569; margin:0 0 1rem;">
            <strong>${this.escapeHtml(this.deckMeta.title || 'Presentación en Vivo')}</strong> · ${slideCount} ${slideCount === 1 ? 'diapositiva' : 'diapositivas'} · ${visLabel}
          </p>
          <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:14px; padding:0.85rem 1rem; margin-bottom:1.25rem;">
            <div style="font-size:0.78rem; font-weight:800; color:#64748b; text-transform:uppercase;">Código de sala</div>
            <div style="font-size:1.85rem; font-weight:950; color:#0f172a; letter-spacing:0.08em;">${this.formatPin(this.pin)}</div>
          </div>
          <div style="display:flex; gap:0.6rem; justify-content:center; flex-wrap:wrap;">
            <button type="button" class="sp-btn sp-btn-primary" style="padding:0.72rem 1.3rem;" onclick="window.SlidesPollView.showPublishSuccess=false; window.SlidesPollView.switchMode('fullscreen');">
              ${this.e3d('play', 16)} Presentar en Vivo
            </button>
            <button type="button" class="sp-btn sp-btn-outline" style="padding:0.72rem 1.15rem;" onclick="window.SlidesPollView.copyShareLink();">
              ${this.e3d('link', 16)} Copiar Link
            </button>
            <button type="button" class="sp-btn sp-btn-ghost" style="padding:0.72rem 1.15rem;" onclick="window.SlidesPollView.showPublishSuccess=false; window.appRouter.navigate('home');">
              🏠 Ir al Inicio
            </button>
          </div>
        </div>
      </div>
    `;
  },

  saveDeckToHomeIndex() {
    if (!this.pin) return;
    try {
      const user = (window.appState && window.appState.currentUser) || null;
      const ownerId = (user && (user.id || user.email)) ? String(user.id || user.email) : String(this._voterId || 'local_host');
      const ownerName = (user && (user.name || user.email)) ? String(user.name || user.email) : 'Anfitrión';
      const raw = localStorage.getItem('mentix_slides_decks_index');
      const list = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(list) ? list : [];
      const entry = {
        pin: this.pin,
        title: this.deckMeta.title || 'Presentación en Vivo',
        shortDesc: this.deckMeta.shortDesc || 'Encuesta o diapositiva interactiva en tiempo real.',
        coverUrl: this.deckMeta.coverUrl || 'assets/projects_ui/card_data_gov.png',
        visibility: this.deckMeta.visibility || 'public',
        ownerId,
        ownerName,
        slideCount: Array.isArray(this.slides) ? this.slides.length : 1,
        updatedAt: Date.now()
      };
      const idx = arr.findIndex(d => String(d.pin) === String(this.pin));
      if (idx >= 0) arr[idx] = entry;
      else arr.unshift(entry);
      localStorage.setItem('mentix_slides_decks_index', JSON.stringify(arr.slice(0, 40)));
      this.publishPublicCatalogEntry(entry);
    } catch (e) {}
  },

  publishPublicCatalogEntry(entry) {
    if (!entry || !entry.pin || typeof window.mqtt === 'undefined') return;
    const topic = `mentix/slides_poll/public_catalog/${entry.pin}`;
    const stateTopic = `mentix/slides_poll/${entry.pin}/state`;
    const payload = entry.visibility === 'public' ? JSON.stringify(entry) : '';
    const statePayload = JSON.stringify({
      type: 'SLIDE_STATE',
      pin: this.pin,
      deckMeta: this.deckMeta,
      slides: this.slides,
      activeSlideIndex: this.activeSlideIndex,
      ts: Date.now()
    });
    const doPublish = (cli) => {
      try {
        cli.publish(topic, payload, { qos: 0, retain: true });
        cli.publish(stateTopic, statePayload, { qos: 0, retain: true });
      } catch (e) {}
    };
    if (this.mqttClient && this.mqttClient.connected) {
      doPublish(this.mqttClient);
      return;
    }
    try {
      const cli = window.mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
        clientId: 'mx_pub_' + Math.random().toString(36).slice(2, 8),
        clean: true,
        connectTimeout: 5000
      });
      cli.on('connect', () => {
        doPublish(cli);
        setTimeout(() => { try { cli.end(true); } catch (e) {} }, 600);
      });
    } catch (e) {}
  },

  syncPublicCatalog(onUpdate) {
    if (typeof window.mqtt === 'undefined') return;
    if (this._catalogClient) {
      this._onCatalogUpdate = onUpdate;
      return;
    }
    this._onCatalogUpdate = onUpdate;
    try {
      const cli = window.mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
        clientId: 'mx_cat_' + Math.random().toString(36).slice(2, 8),
        clean: true,
        connectTimeout: 5000,
        reconnectPeriod: 4000
      });
      this._catalogClient = cli;
      cli.on('connect', () => {
        cli.subscribe('mentix/slides_poll/public_catalog/+', { qos: 0 });
      });
      cli.on('message', (topic, buf) => {
        try {
          const pin = String(topic || '').split('/').pop();
          if (!pin) return;
          const str = buf ? buf.toString() : '';
          const raw = localStorage.getItem('mentix_slides_decks_index');
          const list = raw ? JSON.parse(raw) : [];
          const arr = Array.isArray(list) ? list : [];
          const idx = arr.findIndex(d => String(d.pin) === String(pin));
          if (!str) {
            if (idx >= 0 && arr[idx].visibility === 'public') {
              arr.splice(idx, 1);
            }
          } else {
            const entry = JSON.parse(str);
            if (entry && entry.pin && entry.visibility === 'public') {
              if (idx >= 0) arr[idx] = entry;
              else arr.unshift(entry);
            }
          }
          localStorage.setItem('mentix_slides_decks_index', JSON.stringify(arr.slice(0, 40)));
          if (typeof this._onCatalogUpdate === 'function') this._onCatalogUpdate();
        } catch (e) {}
      });
    } catch (e) {}
  },

  renderVisibilityModal() {
    const vis = this.deckMeta.visibility || 'public';
    const opts = [
      { id: 'public', ico: '🌐', title: 'Público', desc: 'Visible y abierto para que cualquiera participe.' },
      { id: 'private', ico: '🔒', title: 'Privado', desc: 'Solo pueden entrar quienes tengan el código o enlace.' },
      { id: 'enabled', ico: '✅', title: 'Habilitado', desc: 'Listo y activo para recibir respuestas en vivo.' }
    ];
    return `
      <div class="sp-vis-backdrop" onclick="if(event.target===this){ window.SlidesPollView.showVisibilityModal=false; window.SlidesPollView.render(); }">
        <div class="sp-vis-modal">
          <div class="sp-vis-head">
            <h3>Configurar visibilidad de la diapositiva</h3>
            <button type="button" class="sp-vis-close" onclick="window.SlidesPollView.showVisibilityModal=false; window.SlidesPollView.render();">✕</button>
          </div>
          <p class="sp-vis-sub">Elige cómo quieres publicar o compartir tu presentación antes de guardar:</p>
          <div class="sp-vis-options">
            ${opts.map(o => `
              <button type="button" class="sp-vis-opt ${vis === o.id ? 'selected' : ''}" onclick="window.SlidesPollView.setDeckVisibility('${o.id}')">
                <span class="sp-vis-ico">${o.ico}</span>
                <div class="sp-vis-info">
                  <strong>${o.title}</strong>
                  <span>${o.desc}</span>
                </div>
              </button>
            `).join('')}
          </div>
          <div class="sp-vis-actions">
            <button type="button" class="sp-btn sp-btn-ghost" onclick="window.SlidesPollView.showVisibilityModal=false; window.SlidesPollView.render();">Cancelar</button>
            <button type="button" class="sp-btn sp-btn-primary" style="padding: 0.7rem 1.5rem;" onclick="window.SlidesPollView.savePresentationVisibility()">🚀 Publicar Diapositiva</button>
          </div>
        </div>
      </div>
    `;
  },

  toggleFsHideResults() {
    this.hideFsResults = !this.hideFsResults;
    this.render();
  },

  toggleEditPanel() {
    this.editing = !this.editing;
    this.render();
  },

  changeActiveSlideType(nextType) {
    const slide = this.getActiveSlide();
    if (!slide) return;
    const allowed = ['scales', 'multiple', 'ranking', 'guess', 'wordcloud'];
    const targetType = allowed.includes(nextType) ? nextType : 'scales';
    if (slide.type === targetType) return;

    slide.type = targetType;
    if (targetType === 'wordcloud') {
      if (slide.maxWords === undefined) slide.maxWords = '';
    } else if (targetType === 'guess') {
      if (slide.min === undefined) slide.min = '';
      if (slide.max === undefined) slide.max = '';
      if (slide.step === undefined) slide.step = '';
    } else if (targetType === 'ranking' || targetType === 'multiple') {
      if (!Array.isArray(slide.items)) slide.items = [];
    } else {
      if (slide.min === undefined) slide.min = '';
      if (slide.max === undefined) slide.max = '';
      if (slide.minLabel === undefined) slide.minLabel = '';
      if (slide.maxLabel === undefined) slide.maxLabel = '';
      if (!Array.isArray(slide.items)) slide.items = [];
    }

    this.voterDraft = {};
    this.voterSkipped = {};
    this.voterRankOrder = null;
    this.voterChoice = null;
    this.hasVotedCurrentSlide = false;
    this.saveLocalState();
    this.broadcastSlideState();
    this.render();
  },

  applyEditorInputsToSlide(slide) {
    if (!slide) return;
    const q = (document.getElementById('sp-ed-question')?.value || '').trim();
    slide.question = q;

    if (slide.type === 'wordcloud') {
      const mwRaw = (document.getElementById('sp-ed-maxwords')?.value || '').trim();
      slide.maxWords = mwRaw ? Math.max(1, Math.min(5, Number(mwRaw))) : '';
    } else if (slide.type === 'guess') {
      const minRaw = (document.getElementById('sp-ed-min')?.value || '').trim();
      const maxRaw = (document.getElementById('sp-ed-max')?.value || '').trim();
      const stepRaw = (document.getElementById('sp-ed-step')?.value || '').trim();
      const corrRaw = (document.getElementById('sp-ed-correct')?.value || '').trim();
      slide.min = minRaw !== '' ? Math.max(0, Math.min(99, Number(minRaw))) : '';
      slide.max = maxRaw !== '' ? Math.max(1, Math.min(100, Number(maxRaw))) : '';
      slide.step = stepRaw !== '' ? Number(stepRaw) : '';
      slide.correctAnswer = corrRaw !== '' ? Number(corrRaw) : '';
      this.voterGuess = null;
    } else if (slide.type === 'ranking') {
      const prevItems = Array.isArray(slide.items) ? slide.items : [];
      const rawItems = (document.getElementById('sp-ed-items')?.value || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      slide.items = rawItems.map((label, idx) => ({
        id: (prevItems[idx] && prevItems[idx].id) ? prevItems[idx].id : ('it_' + (idx + 1)),
        label,
        color: (prevItems[idx] && prevItems[idx].color) ? prevItems[idx].color : this.COLORS[idx % this.COLORS.length]
      }));
      const ptsEl = document.getElementById('sp-ed-rank-points');
      if (ptsEl) {
        slide.rankPointsRaw = ptsEl.value;
        const parsedPts = [];
        ptsEl.value.split(/\r?\n/).forEach((line, lineIdx) => {
          const clean = line.trim();
          if (!clean) return;
          const pairMatch = clean.match(/^(\d+)\s*[°º]?\s*[:=\-]\s*(-?\d+(?:[.,]\d+)?)\s*(?:pts?)?$/i);
          if (pairMatch) {
            const pos = Math.max(1, parseInt(pairMatch[1], 10));
            const val = Number(pairMatch[2].replace(',', '.'));
            if (!Number.isNaN(val)) parsedPts[pos - 1] = val;
          } else {
            const num = Number(clean.replace(',', '.'));
            if (!Number.isNaN(num)) parsedPts[lineIdx] = num;
          }
        });
        slide.rankPoints = parsedPts;
      } else if (!Array.isArray(slide.rankPoints)) {
        slide.rankPoints = [];
      }
      this.voterRankOrder = slide.items.map(i => i.id);
    } else if (slide.type === 'multiple') {
      const prevItems = Array.isArray(slide.items) ? slide.items : [];
      const rawItems = (document.getElementById('sp-ed-items')?.value || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      slide.items = rawItems.map((label, idx) => ({
        id: (prevItems[idx] && prevItems[idx].id) ? prevItems[idx].id : ('it_' + (idx + 1)),
        label,
        color: (prevItems[idx] && prevItems[idx].color) ? prevItems[idx].color : this.COLORS[idx % this.COLORS.length],
        emoji: (prevItems[idx] && prevItems[idx].emoji) ? prevItems[idx].emoji : '',
        image: (prevItems[idx] && prevItems[idx].image) ? prevItems[idx].image : ''
      }));
      this.voterChoice = null;
    } else {
      const prevItems = Array.isArray(slide.items) ? slide.items : [];
      const minRaw = (document.getElementById('sp-ed-min')?.value || '').trim();
      const maxRaw = (document.getElementById('sp-ed-max')?.value || '').trim();
      const min = minRaw !== '' ? Number(minRaw) : 0;
      const max = maxRaw !== '' ? Math.max(min + 2, Number(maxRaw)) : 4;
      const minL = (document.getElementById('sp-ed-min-label')?.value || '').trim();
      const maxL = (document.getElementById('sp-ed-max-label')?.value || '').trim();
      const rawItems = (document.getElementById('sp-ed-items')?.value || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      slide.min = minRaw !== '' ? min : '';
      slide.max = maxRaw !== '' ? max : '';
      slide.minLabel = minL;
      slide.maxLabel = maxL;
      slide.items = rawItems.map((label, idx) => ({
        id: (prevItems[idx] && prevItems[idx].id) ? prevItems[idx].id : ('it_' + (idx + 1)),
        label,
        color: (prevItems[idx] && prevItems[idx].color) ? prevItems[idx].color : this.COLORS[idx % this.COLORS.length]
      }));
    }
  },

  ensureSlideStyle(slide) {
    if (!slide.style || typeof slide.style !== 'object') {
      slide.style = { bgPreset: 'white', bgColor: '#ffffff', bgImage: '', textColor: 'auto', fontFamily: 'sans', chartColor: '#6366f1' };
    }
    return slide.style;
  },

  setSlideBgPreset(preset) {
    const slide = this.getActiveSlide();
    if (!slide) return;
    const st = this.ensureSlideStyle(slide);
    st.bgPreset = preset;
    this.saveLocalState();
    this.broadcastSlideState();
    this.render();
  },

  setSlideBgCustomColor(hex) {
    const slide = this.getActiveSlide();
    if (!slide) return;
    const st = this.ensureSlideStyle(slide);
    st.bgPreset = 'custom';
    st.bgColor = hex;
    this.saveLocalState();
    this.broadcastSlideState();
    const canvasArea = document.querySelector('.sp-studio-canvas-area');
    if (canvasArea) {
      canvasArea.innerHTML = this.renderPresenterView(slide, this.computeSlideStats(slide));
    }
  },

  setSlideStyleProp(prop, val) {
    const slide = this.getActiveSlide();
    if (!slide) return;
    const st = this.ensureSlideStyle(slide);
    st[prop] = val;
    this.saveLocalState();
    this.broadcastSlideState();
    if (prop === 'bgImage' || prop === 'textColor' && val === 'auto') {
      this.render();
    } else {
      const canvasArea = document.querySelector('.sp-studio-canvas-area');
      if (canvasArea) {
        canvasArea.innerHTML = this.renderPresenterView(slide, this.computeSlideStats(slide));
      }
    }
  },

  handleSlideBgUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = String(e.target?.result || '');
      if (!dataUrl) return;
      const slide = this.getActiveSlide();
      if (!slide) return;
      const st = this.ensureSlideStyle(slide);
      st.bgImage = dataUrl;
      this.saveLocalState();
      this.broadcastSlideState();
      this.render();
    };
    reader.readAsDataURL(file);
  },

  setItemColor(idx, hex) {
    const slide = this.getActiveSlide();
    if (!slide || !Array.isArray(slide.items) || !slide.items[idx]) return;
    slide.items[idx].color = hex;
    this.saveLocalState();
    this.broadcastSlideState();
    const canvasArea = document.querySelector('.sp-studio-canvas-area');
    if (canvasArea) {
      canvasArea.innerHTML = this.renderPresenterView(slide, this.computeSlideStats(slide));
    }
  },

  setItemEmoji(idx, val) {
    const slide = this.getActiveSlide();
    if (!slide || !Array.isArray(slide.items) || !slide.items[idx]) return;
    slide.items[idx].emoji = String(val || '').trim();
    this.saveLocalState();
    this.broadcastSlideState();
    const canvasArea = document.querySelector('.sp-studio-canvas-area');
    if (canvasArea) {
      canvasArea.innerHTML = this.renderPresenterView(slide, this.computeSlideStats(slide));
    }
  },

  handleItemImageUpload(idx, file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = String(e.target?.result || '');
      if (!dataUrl) return;
      const slide = this.getActiveSlide();
      if (!slide || !Array.isArray(slide.items) || !slide.items[idx]) return;
      slide.items[idx].image = dataUrl;
      this.saveLocalState();
      this.broadcastSlideState();
      this.render();
    };
    reader.readAsDataURL(file);
  },

  clearItemImage(idx) {
    const slide = this.getActiveSlide();
    if (!slide || !Array.isArray(slide.items) || !slide.items[idx]) return;
    slide.items[idx].image = '';
    this.saveLocalState();
    this.broadcastSlideState();
    this.render();
  },

  handleQuestionImageUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = String(e.target?.result || '');
      if (!dataUrl) return;
      const slide = this.getActiveSlide();
      if (!slide) return;
      slide.questionImage = dataUrl;
      this.saveLocalState();
      this.broadcastSlideState();
      this.render();
    };
    reader.readAsDataURL(file);
  },

  clearQuestionImage() {
    const slide = this.getActiveSlide();
    if (!slide) return;
    slide.questionImage = '';
    this.saveLocalState();
    this.broadcastSlideState();
    this.render();
  },

  setRankPositionPoints(posIdx, val) {
    const slide = this.getActiveSlide();
    if (!slide) return;
    if (!Array.isArray(slide.rankPoints)) slide.rankPoints = [];
    const clean = String(val ?? '').trim();
    slide.rankPoints[posIdx] = clean === '' ? '' : Number(clean);
    this.saveLocalState();
    this.broadcastSlideState();
    const canvasArea = document.querySelector('.sp-studio-canvas-area');
    if (canvasArea) {
      canvasArea.innerHTML = this.renderPresenterView(slide, this.computeSlideStats(slide));
    }
  },

  livePreviewEditor() {
    const slide = this.getActiveSlide();
    if (!slide) return;
    this.applyEditorInputsToSlide(slide);
    this.saveLocalState();
    this.broadcastSlideState();

    const canvasArea = document.querySelector('.sp-studio-canvas-area');
    if (canvasArea) {
      const stats = this.computeSlideStats(slide);
      canvasArea.innerHTML = this.renderPresenterView(slide, stats);
    }
    const activeThumbTitle = document.querySelector('.sp-thumb-item.active .sp-thumb-title');
    if (activeThumbTitle) {
      activeThumbTitle.textContent = slide.question || '';
    }
    const colorsList = document.getElementById('sp-item-colors-list');
    if (colorsList && Array.isArray(slide.items)) {
      colorsList.innerHTML = slide.items.map((it, idx) => `
        <label class="sp-item-color-chip" title="${this.escapeHtml(it.label)}">
          <input type="color" value="${this.escapeHtml(it.color || this.COLORS[idx % this.COLORS.length])}" oninput="window.SlidesPollView.setItemColor(${idx}, this.value)" />
          <span>${this.escapeHtml(it.label)}</span>
        </label>
      `).join('');
    }
    const mediaList = document.getElementById('sp-mc-media-list');
    if (mediaList && slide.type === 'multiple' && Array.isArray(slide.items)) {
      mediaList.innerHTML = this.renderMcMediaRowsHtml(slide.items);
    }
    if (slide.type === 'ranking') {
      const posBox = document.getElementById('sp-rank-positions-box');
      if (posBox) posBox.innerHTML = this.renderRankPositionsHtml(slide);
    }
  },

  renderRankPositionsHtml(slide) {
    const items = (slide && Array.isArray(slide.items)) ? slide.items : [];
    const n = items.length;
    if (n === 0) return '';
    const rankPts = Array.isArray(slide.rankPoints) ? slide.rankPoints : [];
    return `
      <label>Puntos por puesto (según posición que elija el votante)</label>
      <div class="sp-scale-ed-list">
        ${items.map((_, idx) => {
          const val = (rankPts[idx] !== undefined && rankPts[idx] !== null) ? rankPts[idx] : '';
          return `
            <div class="sp-scale-ed-row">
              <span class="sp-scale-ed-name">${idx + 1}º puesto</span>
              <input type="number" class="sp-scale-ed-pts" placeholder="${Math.max(1, n - idx)}" min="0" step="any" value="${val}" oninput="window.SlidesPollView.setRankPositionPoints(${idx}, this.value)" />
              <span style="font-size:0.76rem; color:#64748b; font-weight:700;">pts</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  saveEditorChanges() {
    const slide = this.getActiveSlide();
    if (!slide) return;
    this.applyEditorInputsToSlide(slide);
    if (slide.type === 'wordcloud' && !slide.maxWords) slide.maxWords = 3;
    if ((slide.type === 'scales' || !slide.type)) {
      if (slide.min === '') slide.min = 0;
      if (slide.max === '') slide.max = 4;
    }

    this.editing = false;
    this.saveLocalState();
    this.saveDeckToHomeIndex();
    this.persistDeckToSupabase();
    this.broadcastSlideState();
    this.render();

    const btn = document.getElementById('sp-save-editor-btn');
    if (btn) {
      btn.innerHTML = `${this.e3d('check', 16)} ¡Cambios guardados!`;
      setTimeout(() => {
        const b = document.getElementById('sp-save-editor-btn');
        if (b) b.innerHTML = `${this.e3d('save', 17)} Guardar cambios`;
      }, 1400);
    }
  },

  setDraftValue(itemId, val) {
    this.voterDraft[itemId] = Number(val);
    const lbl = document.getElementById(`sp-voter-val-${itemId}`);
    if (lbl) lbl.textContent = String(val);
  },

  toggleSkip(itemId) {
    this.voterSkipped[itemId] = !this.voterSkipped[itemId];
    this.render();
  },

  moveRankItem(idx, dir) {
    if (!Array.isArray(this.voterRankOrder)) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= this.voterRankOrder.length) return;
    const copy = this.voterRankOrder.slice();
    const tmp = copy[idx];
    copy[idx] = copy[nextIdx];
    copy[nextIdx] = tmp;
    this.voterRankOrder = copy;
    this.render();
  },

  setVoterGuess(val) {
    this.voterGuess = Number(val);
    const lbl = document.getElementById('sp-voter-guess-num');
    if (lbl) lbl.textContent = String(val);
  },

  submitGuessVote() {
    const slide = this.getActiveSlide();
    if (!slide) return;
    if (this.hasLockedVote(slide.id)) { this.hasVotedCurrentSlide = true; this.render(); return; }
    const min = (slide.min !== '' && slide.min !== undefined && slide.min !== null) ? Number(slide.min) : 0;
    const guess = (this.voterGuess !== undefined && this.voterGuess !== null) ? Number(this.voterGuess) : min;
    if (!this.votesBySlide[slide.id]) this.votesBySlide[slide.id] = {};
    this.votesBySlide[slide.id][this._voterId] = { guess, ts: Date.now() };
    this.hasVotedCurrentSlide = true;
    this.lockVoteForSlide(slide.id);
    this.saveLocalState();
    this.broadcastVote(slide.id, { guess });
    this.render();
  },

  selectMultipleChoice(itemId) {
    this.voterChoice = itemId;
    this.render();
  },

  submitMultipleVote() {
    const slide = this.getActiveSlide();
    if (!slide) return;
    if (this.hasLockedVote(slide.id)) { this.hasVotedCurrentSlide = true; this.render(); return; }
    if (!this.voterChoice) {
      alert('Por favor selecciona una opción.');
      return;
    }
    const choice = this.voterChoice;
    if (!this.votesBySlide[slide.id]) this.votesBySlide[slide.id] = {};
    this.votesBySlide[slide.id][this._voterId] = { choice, ts: Date.now() };
    this.hasVotedCurrentSlide = true;
    this.lockVoteForSlide(slide.id);
    this.saveLocalState();
    this.broadcastVote(slide.id, { choice });
    this.render();
  },

  submitRankingVote() {
    const slide = this.getActiveSlide();
    if (!slide || !Array.isArray(this.voterRankOrder) || this.voterRankOrder.length === 0) return;
    if (this.hasLockedVote(slide.id)) { this.hasVotedCurrentSlide = true; this.render(); return; }
    const ranking = this.voterRankOrder.slice();
    if (!this.votesBySlide[slide.id]) this.votesBySlide[slide.id] = {};
    this.votesBySlide[slide.id][this._voterId] = { ranking, ts: Date.now() };
    this.hasVotedCurrentSlide = true;
    this.lockVoteForSlide(slide.id);
    this.saveLocalState();
    this.broadcastVote(slide.id, { ranking });
    this.render();
  },

  submitVote() {
    const slide = this.getActiveSlide();
    if (!slide) return;
    if (this.hasLockedVote(slide.id)) { this.hasVotedCurrentSlide = true; this.render(); return; }
    const min = Number(slide.min ?? 0);
    const max = Number(slide.max ?? 4);
    const mid = Math.round((min + max) / 2);

    const values = {};
    slide.items.forEach(it => {
      values[it.id] = this.voterSkipped[it.id] ? null : (this.voterDraft[it.id] !== undefined ? Number(this.voterDraft[it.id]) : mid);
    });

    if (!this.votesBySlide[slide.id]) this.votesBySlide[slide.id] = {};
    this.votesBySlide[slide.id][this._voterId] = { values, ts: Date.now() };
    this.hasVotedCurrentSlide = true;
    this.lockVoteForSlide(slide.id);
    this.saveLocalState();
    this.broadcastVote(slide.id, { values });
    this.render();
  },

  submitWordCloudVote() {
    const slide = this.getActiveSlide();
    if (!slide) return;
    if (this.hasLockedVote(slide.id)) { this.hasVotedCurrentSlide = true; this.render(); return; }
    const maxW = Math.max(1, Math.min(5, Number(slide.maxWords || 3)));
    const words = [];
    for (let i = 0; i < maxW; i++) {
      const val = (document.getElementById(`sp-wc-input-${i}`)?.value || '').trim();
      if (val) words.push(val);
    }
    if (words.length === 0) {
      alert('Escribe al menos una palabra antes de enviar.');
      return;
    }
    if (!this.votesBySlide[slide.id]) this.votesBySlide[slide.id] = {};
    this.votesBySlide[slide.id][this._voterId] = { words, ts: Date.now() };
    this.hasVotedCurrentSlide = true;
    this.lockVoteForSlide(slide.id);
    this.saveLocalState();
    this.broadcastVote(slide.id, { words });
    this.render();
  },

  resetVotes() {
    const slide = this.getActiveSlide();
    if (!slide) return;
    this.votesBySlide[slide.id] = {};
    this.hasVotedCurrentSlide = false;
    try { localStorage.removeItem(`mentix_voted_${this.pin}_${slide.id}`); } catch (e) {}
    this.saveLocalState();
    if (this.bc) { try { this.bc.postMessage({ type: 'SLIDE_RESET_VOTES', pin: this.pin, slideId: slide.id }); } catch (e) {} }
    if (this.mqttClient && this.mqttClient.connected) {
      try { this.mqttClient.publish(`mentix/slides_poll/${this.pin}/votes`, JSON.stringify({ type: 'SLIDE_RESET_VOTES', pin: this.pin, slideId: slide.id }), { qos: 0 }); } catch (e) {}
    }
    this.render();
  },

  addNewSlide(type = 'scales') {
    const s = this.createDefaultSlide(type, this.slides.length + 1);
    this.slides.push(s);
    this.votesBySlide[s.id] = {};
    this.activeSlideIndex = this.slides.length - 1;
    this.editing = true;
    this.saveLocalState();
    this.broadcastSlideState();
    this.render();
  },

  prevSlide() {
    if (this.activeSlideIndex > 0) {
      this.activeSlideIndex--;
      this.hasVotedCurrentSlide = false;
      this.saveLocalState();
      this.broadcastSlideState();
      this.render();
    }
  },

  nextSlide() {
    if (this.activeSlideIndex < this.slides.length - 1) {
      this.activeSlideIndex++;
      this.hasVotedCurrentSlide = false;
      this.saveLocalState();
      this.broadcastSlideState();
      this.render();
    }
  },

  joinByPinInput() {
    const inp = document.getElementById('sp-join-pin-input');
    const clean = (inp ? inp.value : '').replace(/\D/g, '').trim();
    if (!clean || clean.length < 4) {
      alert('Ingresa el código de la diapositiva (ej. 96412472).');
      return;
    }
    this.slides = [];
    this.votesBySlide = {};
    this.hasVotedCurrentSlide = false;
    this.mode = 'vote';
    this.voterOnly = true;
    this.initDefaults(clean);
    this.connectRealtime();
    this.render();
  },

  copyShareLink() {
    const url = this.getVoteShareUrl();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        alert(`✅ Enlace copiado:\n${url}\n\nCompártelo para que voten y la diapositiva se actualice en vivo.`);
      }).catch(() => prompt('Copia este enlace para votar:', url));
    } else {
      prompt('Copia este enlace para votar:', url);
    }
  },

  escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
};
