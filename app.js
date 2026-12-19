(() => {
  'use strict';

  // =========================================================================
  // Constants & Themes
  // =========================================================================
  const params = new URLSearchParams(location.search);
  const preview = params.get('demo') === '1';
  let storedRaw = null;
  let storageBlocked = false;
  const STORAGE_KEY = 'daypulse.pwa.state.v1';

  const THEMES = {
    coral:   { hex: '#FF6B4A', hex2: '#FFB347', soft: 'rgba(255,107,74,0.14)', zh: '珊瑚橙', en: 'Coral' },
    indigo:  { hex: '#5856D6', hex2: '#818CF8', soft: 'rgba(88,86,214,0.14)',  zh: '深邃靛', en: 'Indigo' },
    emerald: { hex: '#10B981', hex2: '#34D399', soft: 'rgba(16,185,129,0.14)', zh: '森林绿', en: 'Emerald' },
    ocean:   { hex: '#0EA5E9', hex2: '#38BDF8', soft: 'rgba(14,165,233,0.14)', zh: '海湾蓝', en: 'Ocean' },
    amber:   { hex: '#F59E0B', hex2: '#FBBF24', soft: 'rgba(245,158,11,0.14)', zh: '琥珀金', en: 'Amber' },
    rose:    { hex: '#EC4899', hex2: '#F472B6', soft: 'rgba(236,72,153,0.14)', zh: '绯樱粉', en: 'Rose' },
    violet:  { hex: '#8B5CF6', hex2: '#C084FC', soft: 'rgba(139,92,246,0.14)', zh: '极光紫', en: 'Violet' },
    gold:    { hex: '#D97706', hex2: '#FCD34D', soft: 'rgba(217,119,6,0.15)',  zh: '曜石金', en: 'Gold' }
  };

  // Creator tip configuration
  const CREATOR_CONFIG = {
    appUrl: 'https://ros-studio-dev.github.io/daypulse-app/',
    wechatQR: 'assets/wechat-pay.png',
    alipayQR: 'assets/alipay.png',
    hasAlipay: false, // Set to true after adding assets/alipay.png
    externalTipUrl: '' // e.g. https://afdian.com/a/yourname
  };

  const DAILY_QUOTES = {
    zh: [
      '微小的日常坚持，终会汇聚成不可阻挡的复利。',
      '不必追求完美的一天，只需开启专注的此刻。',
      '种一棵树最好的时间是十年前，其次是现在。',
      '真正的自由，来自持续稳定的生活节律。',
      '完成比完美更重要，先打卡，再优化。',
      '把注意力放在今天能做好的三件小事上。',
      '慢一点没关系，只要每天都在往前走。',
      '自律不是束缚，而是把时间留给真正热爱的事。',
      '每一个不曾起舞的日子，都可以从一次 25 分钟专注开始。',
      '好习惯就像呼吸，坚持过前两周就会自然发生。'
    ],
    en: [
      'Small daily actions compound into extraordinary momentum.',
      'You do not need a perfect day — just one focused session.',
      'Consistency beats intensity when building habits that last.',
      'Protect your attention; it is your most valuable rhythm.',
      'Done is better than perfect. Check it off and keep moving.',
      'Show up today, even if it is only for ten focused minutes.',
      'Your future self is built by what you repeat quietly today.',
      'Clarity comes from action, not endless planning.'
    ]
  };

  const PALETTE = ['#FF6B4A','#F59E0B','#10B981','#0EA5E9','#5856D6','#EC4899','#8B5CF6','#14B8A6','#EF4444','#6366F1'];

  // Crisp inline SVG icon dictionary (100% offline, matches iOS SF Symbols spirit)
  const ICONS = {
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c.5 3.2-1.5 5.3-1.5 5.3C14 5.5 16 8 16 10.5c0 1.4-.5 2.5-1.2 3.3.5-.6 1.2-1.8 1.2-3.3 2 1.6 3 4 3 6.2A7 7 0 0 1 5 16.7C5 12 8.2 7.2 12 2z"/></svg>',
    run: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="4" r="2"/><path d="M10 17l-2 5m5-9l4 2 2 5M9 11l3-3 4 2 3-2M7 14l4-1"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4z"/></svg>',
    laptop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/></svg>',
    dumbbell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/></svg>',
    coffee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>',
    sparkles: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.1 6.3L20.5 10l-6.4 1.7L12 18l-2.1-6.3L3.5 10l6.4-1.7z"/></svg>',
    sunrise: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M8 18a4 4 0 0 1 8 0"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16M2 14h20M22 14v6M6 14v-3a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/></svg>',
    brain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/></svg>',

    // UI system icons
    checkCircle: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm4.3 7.7-4.8 5a1 1 0 0 1-1.44 0l-2.36-2.4a1 1 0 1 1 1.43-1.4l1.64 1.68 4.08-4.26a1 1 0 0 1 1.45 1.38z"/></svg>',
    timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="12" width="4" height="9" rx="1.2"/><rect x="10" y="7" width="4" height="14" rx="1.2"/><rect x="17" y="3" width="4" height="18" rx="1.2"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4.75a1 1 0 0 1 1.52-.85l12.2 7.25a1 1 0 0 1 0 1.7L7.52 20.1A1 1 0 0 1 6 19.25V4.75z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1.2"/><rect x="14" y="4" width="4" height="16" rx="1.2"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    chevronRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="5" height="5" rx="1.2"/><rect x="9.5" y="3" width="5" height="5" rx="1.2"/><rect x="16" y="3" width="5" height="5" rx="1.2"/><rect x="3" y="9.5" width="5" height="5" rx="1.2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.2"/><rect x="16" y="9.5" width="5" height="5" rx="1.2"/><rect x="3" y="16" width="5" height="5" rx="1.2"/><rect x="9.5" y="16" width="5" height="5" rx="1.2"/><rect x="16" y="16" width="5" height="5" rx="1.2"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M12 18h.01"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>',
    volumeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
    volumeOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 19v2M12 17v4M16 19v2"/></svg>',
    waves: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>',
    crown: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18l-1.6-10-4.4 3.5L12 5 9 11.5 4.6 8 3 18zm1 2h16v2H4v-2z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H7a5 5 0 0 1-.5-9.98A7 7 0 0 1 20 11.5a4 4 0 0 1-2.5 7.5z"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>'
  };

  const HABIT_ICON_KEYS = ['book','drop','flame','run','moon','leaf','heart','pen','laptop','dumbbell','coffee','sparkles','sunrise','sun','music','globe','bed','brain'];

  // =========================================================================
  // Bilingual Dictionary (zh-Hans + en)
  // =========================================================================
  const STRINGS = {
    zh: {
      appName: '日律',
      today: '今日',
      focus: '专注',
      insights: '统计',
      settings: '设置',
      backToday: '回到今日',
      all: '全部',
      remaining: '待完成',
      done: '已完成',
      morning: '清晨',
      afternoon: '午后',
      evening: '晚间',
      anytime: '全天',
      focusShort: '专注 {n} 分钟',
      streakShort: '连续 {n} 天',
      allCompleted: '今日习惯全部达成！',
      greatMomentum: '今天状态很稳，继续保持',
      goodStart: '开了个好头，继续推进',
      keepPulse: '开启今日好节奏',
      readyFresh: '准备好建立你的每日节律了吗',
      emptyTitle: '创建你的第一个习惯',
      emptySub: '建议从 1–3 个容易坚持的小习惯起步，稳步建立正反馈。',
      newHabit: '新建习惯',
      editHabit: '编辑习惯',
      addStarters: '一键添加推荐习惯',
      loadDemo: '预览 15 周演示数据（不影响记录）',
      filterEmptyDone: '还没有已完成的习惯',
      filterEmptyPending: '这一天的任务已全部完成！',
      checkOff: '打卡完成',
      countGoal: '计次目标',
      minGoal: '时长目标',
      everyDay: '每天',
      specificDays: '每周指定日期',
      weeklyTarget: '每周固定次数',
      weekProgress: '本周 {a}/{b} 次',
      daysPerWeek: '每周 {n} 天',
      shortBreak: '短休息',
      longBreak: '长休息',
      linkHabit: '关联一个习惯（可选）',
      linkedPrefix: '已关联：{title}',
      noneFocus: '不关联（自由专注）',
      startFocus: '开始专注',
      pause: '暂停',
      resume: '继续专注',
      tapStart: '点击开始，进入心流状态',
      runningHint: '保持专注，切后台同样精准计时',
      pausedHint: '已暂停',
      minUnit: '分钟',
      todayFocus: '今日专注记录',
      totalMins: '共 {n} 分钟',
      noFocusToday: '今天还没有专注记录',
      noFocusSub: '点击上方开始按钮，积累你的深度专注时间。',
      deepFocus: '深度专注',
      loggedFocusToast: '已记录 {n} 分钟专注时长！',
      breakDoneToast: '休息结束，准备好开始下一轮了吗？',
      rate7d: '本周完成率',
      rate7dSub: '习惯达成率',
      bestStreak: '最佳连续',
      bestStreakSub: '最长连击纪录',
      weeklyFocus: '本周专注',
      weeklyFocusSub: '最近 7 天累计',
      totalCheckins: '累计打卡',
      totalCheckinsSub: '所有习惯累计',
      daysSuffix: '{n} 天',
      activityHeatmap: '活动热力图',
      weeks15: '近 15 周',
      weeks14: '近 14 周记录',
      tapSquare: '点击任意色块查看当日详情',
      less: '少',
      more: '多',
      trend14d: '近 14 天完成趋势',
      avgSuffix: '{n}% 周均',
      focus7d: '近 7 天专注时长',
      consistency30d: '30 天习惯坚持排行',
      appearance: '外观与语言',
      language: '界面语言',
      langAuto: '自动',
      themeMode: '深浅外观',
      sysMode: '跟随系统',
      lightMode: '浅色',
      darkMode: '深色',
      accentColor: '主题强调色',
      focusPrefs: '专注计时器',
      focusDur: '专注时长',
      shortDur: '短休息',
      longDur: '长休息',
      autoLog: '专注结束自动计入关联习惯',
      soundOn: '结束提示音',
      installTitle: '添加到手机主屏幕',
      installBannerSub: '像原生 App 一样全屏离线运行，完全免费',
      installBtn: '添加到桌面',
      dataBackup: '数据与备份（兼容 iOS 原生版）',
      exportJSON: '导出 JSON 完整备份',
      importJSON: '从 JSON 备份恢复',
      exportCSV: '导出 CSV 统计报表',
      manageData: '数据管理',
      eraseAll: '清空全部数据',
      about: '关于与隐私',
      privacyPolicy: '隐私政策（100% 本地存储）',
      onlineSupport: '帮助与反馈',
      cancel: '取消',
      save: '保存',
      close: '关闭',
      delete: '删除',
      edit: '编辑',
      habitNamePh: '习惯名称（例如：晨间阅读）',
      notesPh: '备注或自我激励（可选）',
      timeOfDay: '所属时段',
      goalStyle: '目标类型',
      targetLabel: '每日目标值',
      unitPh: '单位（如：杯、分钟、页）',
      frequency: '打卡频率',
      daysPerWeekLabel: '每周目标天数',
      colorIcon: '颜色与图标',
      startFocusForHabit: '为该习惯开启一次专注',
      todayNote: '今日随记',
      notePh: '记录一下今天的打卡心得...',
      saveNote: '保存随记',
      noteSaved: '随记已保存',
      currentStreak: '当前连续',
      rate30d: '30 天完成率',
      totalDays: '累计天数',
      welcomeTitle: '欢迎使用日律',
      welcomeSub: '养成持久习惯，进入深度专注。100% 本地隐私、零广告、免费离线可用。',
      pickStarters: '挑选几个初始习惯开始',
      startNow: '立即开始',
      skip: '跳过',
      demoQuickStart: '先用 15 周演示数据体验',
      confirmErase: '确定永久清空所有习惯和专注记录吗？建议先导出 JSON 备份。',
      confirmDeleteHabit: '确定永久删除该习惯及所有历史打卡吗？',
      backupExported: 'JSON 备份已导出',
      csvExported: 'CSV 报表已导出',
      backupImported: '成功导入 {h} 个习惯与 {s} 条专注记录',
      invalidBackup: '所选文件不是有效的日律备份',
      installGuideTitle: '将「日律」添加到主屏幕',
      installIosStep1: '1. 用 iPhone 自带 Safari 浏览器打开本页',
      installIosStep2: '2. 点击底部工具栏中间的「分享」图标（方框带向上箭头）',
      installIosStep3: '3. 向上滑动菜单，点击「添加到主屏幕」→ 右上角「添加」',
      installAndroidTip: '安卓 Chrome / Edge 浏览器：点击右上角菜单「⋮」→ 选择「添加到主屏幕」或「安装应用」。',
      installNowBtn: '一键安装到桌面',
      privacySummary: '所有习惯、打卡与专注数据均仅保存在您本机浏览器的本地存储中。日律无广告、无账号、零第三方追踪，随时可导出 JSON/CSV 备份或一键清空。',
      weekdaysShort: ['日','一','二','三','四','五','六'],
      cups: '杯',
      times: '次',
      sharePoster: '生成分享海报',
      posterToday: '今日打卡',
      posterHeatmap: '15 周热力图',
      styleMidnight: '暗夜流光',
      styleCoral: '珊瑚晨曦',
      stylePure: '极简素白',
      saveOrSharePoster: '保存 / 分享高清海报',
      posterLongPressTip: '提示：在 iPhone Safari 中也可直接长按上方海报保存到相册',
      posterSaved: '高清海报已生成保存',
      ambientTitle: '专注白噪音（纯本地合成，零流量）',
      ambientOff: '静音',
      ambientRain: '雨声',
      ambientOcean: '海浪',
      ambientFire: '壁炉',
      ambientCafe: '咖啡馆',
      ambientVolume: '音量',
      ambientAuto: '专注时自动播放白噪音',
      supportHeroTitle: '请作者喝杯咖啡',
      supportHeroSub: '日律完全免费且零广告，支持独立开发与未来上架 App Store',
      supportSheetTitle: '支持独立开发者',
      supportStory: '「日律」目前 100% 免费、零广告、纯本地运行。如果它帮助你养成了好习惯，欢迎请作者喝杯咖啡，助力早日凑齐苹果开发者年费正式上架 App Store！',
      wechatPay: '微信赞赏',
      alipay: '支付宝',
      qrScanHintWechat: '微信长按识别或截图扫一扫即可赞赏',
      qrScanHintAlipay: '截图后在支付宝扫一扫即可赞赏',
      qrSlotTitle: '{channel}赞赏码预留位',
      qrSlotSub: '放入 web-pwa/assets/{file} 后将自动展示你的真实收款码',
      copyShareLink: '复制应用网址，分享给朋友',
      linkCopied: '应用链接已复制，感谢分享！',
      personalization: '个性化定制',
      customAppNameLabel: '自定义应用名',
      customAppNamePh: '默认：日律',
      displayNameLabel: '海报署名/昵称',
      displayNamePh: '例如：小宇的自律日常（可选）',
      showDailyQuote: '首页显示每日一句',
      proHeroTitle: '解锁 日律 Pro（一次性买断）',
      proHeroSub: '海报去水印与白标定制 · 多音轨混音与定时渐弱',
      proActiveTitle: '已解锁 日律 Pro',
      proActiveSub: '海报与混音高级功能已解锁',
      proSheetTitle: '日律 Pro · 终身买断',
      proBuyTagline: '一次付费 · 无自动续费 · 永久本地隐私 · 支持换机恢复',
      proFeatPosterTitle: '海报去水印 & 白标品牌定制',
      proFeatPosterSub: '移除底部水印、自定义落款与二维码、解锁极光/曜黑皮肤',
      proFeatMixerTitle: '多音轨白噪音混音 & 定时渐弱',
      proFeatMixerSub: '雨声/海浪/壁炉/咖啡馆自由叠加，结束前 30 秒平滑淡出',
      proFeatSyncTitle: '端到端加密云同步（可选）',
      proFeatSyncSub: '本地 AES-GCM 加密后同步至 Cloudflare，密码永不上传',
      proBuyGlobal: '通过 Dodo Payments 购买 Pro',
      proBuySandbox: '打开 Dodo 测试结账（不会扣款）',
      proBuyDomestic: '购买兑换码（微信 / 支付宝）',
      proCheckoutUnset: 'Pro 在线购买暂未开放。已有激活码可在下方使用。',
      proPasteBtn: '一键粘贴',
      proPastedToast: '已从剪贴板粘贴激活码',
      proPasteDenied: '无法读取剪贴板，请长按输入框手动粘贴',
      proActivateTitle: '输入激活码 / 恢复购买',
      proCodePlaceholder: '粘贴 Dodo 许可证密钥或 DP1.xxx 离线激活码',
      proErrNotFound: '未找到该许可证密钥，请检查是否完整复制',
      proErrLimit: '该密钥已达设备激活上限，请先在旧设备解除激活',
      proEmailPlaceholder: '购买邮箱（可选，云端核验用）',
      proActivateBtn: '立即激活 / 恢复',
      proActivatedToast: '恭喜！日律 Pro 已激活',
      proDeactivateBtn: '解除当前设备激活',
      proDeactivateConfirm: '确定解除此设备的 Pro 激活吗？之后仍可用激活码重新恢复。',
      proDeactivateFailed: '暂时无法解除激活，请检查网络后重试。',
      proErrWrongProduct: '此许可证不适用于日律 Pro。',
      proErrInvalid: '激活码格式无效，请检查是否完整复制',
      proErrSig: '激活码签名校验失败',
      proErrExpired: '该激活码已过期',
      proErrNoKey: '尚未配置公钥（请在 license.js 填入 publicKeySpki）',
      proErrNoCloud: '在线许可证激活暂未开放。',
      proErrGeneric: '激活失败：{code}',
      mixerToggle: '多音轨混音 & 定时渐弱',
      sleepTimer: '定时渐弱关闭',
      sleepOff: '不定时',
      sleepRemaining: '剩余 {t} 后淡出',
      sleepDone: '白噪音已平滑停止',
      posterProSection: '品牌落款与水印定制',
      posterHideWatermark: '隐藏底部宣传水印',
      posterCustomTitlePh: '自定义标题（如：晨读共学营）',
      posterCustomSubPh: '副标题/落款（可选）',
      posterCustomTagPh: '底部角标（可选）',
      posterUploadQR: '上传专属二维码',
      posterResetQR: '恢复默认二维码',
      posterQRReady: '已应用专属二维码',
      posterQRTooBig: '图片请控制在 200KB 以内',
      styleAurora: '极光',
      styleObsidian: '曜黑',
      cloudSyncTitle: '端到端加密云同步',
      cloudSyncNotConfigured: '加密云同步暂未开放。',
      cloudPassPh: '设置同步加密口令（至少 6 位，仅本地记忆）',
      cloudPushBtn: '加密上传备份',
      cloudPullBtn: '从云端恢复',
      cloudPushed: '已加密上传至云端（v{v}）',
      cloudPulled: '已从云端解密并合并备份',
      cloudEmpty: '云端暂无备份',
      cloudErrPass: '口令长度至少 6 位，或解密口令不正确',
      cloudErrConflict: '云端有更新版本（v{v}），请先拉取合并',
      cloudLastSync: '上次同步：{t}',
      cnPayWechat: '微信支付',
      cnPayAlipay: '支付宝支付',
      cnPayWaiting: '请使用{ch}扫描二维码完成支付，付款后自动解锁…',
      cnPayOrderNo: '订单号：{no}',
      cnPaySuccess: '支付成功！日律 Pro 已自动解锁',
      cnPayNotReady: '尚未配置官方商户后端（apiBaseUrl）。若暂未办理营业执照，可先在 license.js 填写面包多/爱发电链接',
      cnPayOpenLink: '打开支付链接',
      termsLink: '用户协议与退款政策',
      pricingLink: '产品定价与交付说明'
    },
    en: {
      appName: 'DayPulse',
      today: 'Today',
      focus: 'Focus',
      insights: 'Insights',
      settings: 'Settings',
      backToday: 'Today',
      all: 'All',
      remaining: 'Remaining',
      done: 'Done',
      morning: 'Morning',
      afternoon: 'Afternoon',
      evening: 'Evening',
      anytime: 'Anytime',
      focusShort: '{n}m focus',
      streakShort: '{n}d streak',
      allCompleted: 'All habits completed!',
      greatMomentum: 'Great momentum today',
      goodStart: 'Off to a strong start',
      keepPulse: 'Keep your daily pulse',
      readyFresh: 'Ready for a fresh rhythm',
      emptyTitle: 'Create Your First Habit',
      emptySub: 'Start small with 1–3 daily habits you can realistically keep every day.',
      newHabit: 'New Habit',
      editHabit: 'Edit Habit',
      addStarters: 'Add 3 Starters',
      loadDemo: 'Preview 15 weeks of sample data',
      filterEmptyDone: 'No completed habits yet',
      filterEmptyPending: 'Everything done for this day!',
      checkOff: 'Check-off',
      countGoal: 'Count',
      minGoal: 'Duration',
      everyDay: 'Every Day',
      specificDays: 'Specific Days',
      weeklyTarget: 'Times / Week',
      weekProgress: '{a}/{b} this week',
      daysPerWeek: '{n} days/week',
      shortBreak: 'Short Break',
      longBreak: 'Long Break',
      linkHabit: 'Link a habit (optional)',
      linkedPrefix: 'Linked: {title}',
      noneFocus: 'None (General Focus)',
      startFocus: 'Start Focus',
      pause: 'Pause',
      resume: 'Resume',
      tapStart: 'Tap Start to enter deep focus',
      runningHint: 'Stay present — accurate even in background',
      pausedHint: 'Paused',
      minUnit: 'min',
      todayFocus: "Today's Focus",
      totalMins: '{n} min total',
      noFocusToday: 'No focus sessions yet today',
      noFocusSub: 'Start a session above to build deep-work momentum.',
      deepFocus: 'Deep Focus',
      loggedFocusToast: 'Logged {n} min focus session!',
      breakDoneToast: 'Break finished — ready to focus again?',
      rate7d: '7-Day Rate',
      rate7dSub: 'Habit completion',
      bestStreak: 'Best Streak',
      bestStreakSub: 'Personal record',
      weeklyFocus: 'Weekly Focus',
      weeklyFocusSub: 'Last 7 days',
      totalCheckins: 'Total Check-ins',
      totalCheckinsSub: 'All habits',
      daysSuffix: '{n}d',
      activityHeatmap: 'Activity Heatmap',
      weeks15: '15 Weeks',
      weeks14: '14-Week History',
      tapSquare: 'Tap any square for details',
      less: 'Less',
      more: 'More',
      trend14d: '14-Day Completion',
      avgSuffix: '{n}% avg',
      focus7d: '7-Day Focus Time',
      consistency30d: '30-Day Consistency',
      appearance: 'Appearance & Language',
      language: 'Language',
      langAuto: 'Auto',
      themeMode: 'Theme Mode',
      sysMode: 'System',
      lightMode: 'Light',
      darkMode: 'Dark',
      accentColor: 'Accent Color',
      focusPrefs: 'Focus Timer',
      focusDur: 'Focus Duration',
      shortDur: 'Short Break',
      longDur: 'Long Break',
      autoLog: 'Auto-log Linked Habit',
      soundOn: 'Completion Sound',
      installTitle: 'Add to Home Screen',
      installBannerSub: 'Full-screen native feel & offline ready — 100% free',
      installBtn: 'Install',
      dataBackup: 'Data & Backup (iOS Compatible)',
      exportJSON: 'Export JSON Backup',
      importJSON: 'Restore from JSON Backup',
      exportCSV: 'Export CSV Report',
      manageData: 'Manage Data',
      eraseAll: 'Erase All Data',
      about: 'About & Privacy',
      privacyPolicy: 'Privacy Policy (100% Local)',
      onlineSupport: 'Help & Feedback',
      cancel: 'Cancel',
      save: 'Save',
      close: 'Close',
      delete: 'Delete',
      edit: 'Edit',
      habitNamePh: 'Habit Name (e.g. Morning Reading)',
      notesPh: 'Notes or motivation (optional)',
      timeOfDay: 'Time of Day',
      goalStyle: 'Goal Style',
      targetLabel: 'Daily Target',
      unitPh: 'Unit (e.g. cups, min, pages)',
      frequency: 'Schedule',
      daysPerWeekLabel: 'Days per week',
      colorIcon: 'Color & Icon',
      startFocusForHabit: 'Start Focus Session for This Habit',
      todayNote: "Today's Note",
      notePh: 'Add a quick reflection for today...',
      saveNote: 'Save Note',
      noteSaved: 'Note saved',
      currentStreak: 'Current Streak',
      rate30d: '30-Day Rate',
      totalDays: 'Total Days',
      welcomeTitle: 'Welcome to DayPulse',
      welcomeSub: 'Build lasting habits & deep focus. 100% private on-device, zero ads, works offline.',
      pickStarters: 'Pick starter habits to begin',
      startNow: 'Get Started',
      skip: 'Skip',
      demoQuickStart: 'Try with 15-Week Sample Data',
      confirmErase: 'Permanently erase all habits and focus sessions? Export a JSON backup first.',
      confirmDeleteHabit: 'Permanently delete this habit and all its logs?',
      backupExported: 'JSON backup exported',
      csvExported: 'CSV report exported',
      backupImported: 'Imported {h} habits and {s} focus sessions',
      invalidBackup: 'Selected file is not a valid DayPulse backup',
      installGuideTitle: 'Add DayPulse to Home Screen',
      installIosStep1: '1. Open this page in iPhone Safari',
      installIosStep2: '2. Tap the Share button at the bottom center',
      installIosStep3: '3. Scroll down and tap "Add to Home Screen" → "Add"',
      installAndroidTip: 'On Android Chrome/Edge: tap menu (⋮) → "Add to Home screen" or "Install app".',
      installNowBtn: 'Install App Now',
      privacySummary: 'All habits, check-ins, and focus sessions stay strictly on your device. No account, no ads, zero tracking. Export JSON/CSV or erase anytime.',
      weekdaysShort: ['S','M','T','W','T','F','S'],
      cups: 'cups',
      times: 'times',
      sharePoster: 'Share Poster',
      posterToday: 'Today Card',
      posterHeatmap: '15-Week Heatmap',
      styleMidnight: 'Midnight',
      styleCoral: 'Coral Dawn',
      stylePure: 'Pure Light',
      saveOrSharePoster: 'Save / Share HD Poster',
      posterLongPressTip: 'Tip: On iPhone Safari you can also long-press the poster image to save.',
      posterSaved: 'HD poster downloaded',
      ambientTitle: 'Focus Ambient Sound (100% Offline)',
      ambientOff: 'Off',
      ambientRain: 'Rain',
      ambientOcean: 'Ocean',
      ambientFire: 'Fire',
      ambientCafe: 'Café',
      ambientVolume: 'Volume',
      ambientAuto: 'Auto-play sound during Focus',
      supportHeroTitle: 'Buy the Creator a Coffee',
      supportHeroSub: 'DayPulse is 100% free & ad-free. Support future iOS App Store launch!',
      supportSheetTitle: 'Support the Creator',
      supportStory: 'DayPulse is built independently — 100% free, zero ads, and private on-device. Every coffee helps keep improving it and fund the official Apple App Store launch!',
      wechatPay: 'WeChat Pay',
      alipay: 'Alipay',
      qrScanHintWechat: 'Long-press in WeChat or screenshot & scan to support',
      qrScanHintAlipay: 'Screenshot & scan with Alipay to support',
      qrSlotTitle: '{channel} QR Placeholder',
      qrSlotSub: 'Drop web-pwa/assets/{file} to display your live QR code automatically.',
      copyShareLink: 'Copy App Link & Share with Friends',
      linkCopied: 'App link copied — thank you for sharing!',
      personalization: 'Personalization',
      customAppNameLabel: 'Custom App Title',
      customAppNamePh: 'Default: DayPulse',
      displayNameLabel: 'Poster Display Name',
      displayNamePh: 'e.g. Alex (optional)',
      showDailyQuote: 'Show Daily Quote on Today',
      proHeroTitle: 'Unlock DayPulse Pro (One-Time)',
      proHeroSub: 'Watermark-free white-label posters · Audio mixer & sleep timer',
      proActiveTitle: 'DayPulse Pro Active',
      proActiveSub: 'Premium poster and audio mixer features are unlocked.',
      proSheetTitle: 'DayPulse Pro · Lifetime',
      proBuyTagline: 'One-time purchase · No subscription · 100% private · Restore anytime',
      proFeatPosterTitle: 'Watermark-Free & White-Label Posters',
      proFeatPosterSub: 'Remove footer watermark, custom brand text & QR, Aurora & Obsidian skins',
      proFeatMixerTitle: 'Multi-Track Mixer & Sleep Fade-Out',
      proFeatMixerSub: 'Blend Rain, Ocean, Fire & Café with a smooth 30s fade-out timer',
      proFeatSyncTitle: 'End-to-End Encrypted Cloud Sync',
      proFeatSyncSub: 'Local AES-GCM encryption before upload; passphrase never leaves device',
      proBuyGlobal: 'Buy Pro with Dodo Payments',
      proBuySandbox: 'Open Dodo test checkout (no charge)',
      proBuyDomestic: 'Buy Key (WeChat / Alipay)',
      proCheckoutUnset: 'Online purchases are not available yet. You can enter an existing license key below.',
      proPasteBtn: 'Paste',
      proPastedToast: 'Pasted license key from clipboard',
      proPasteDenied: 'Clipboard access blocked — please paste manually',
      proActivateTitle: 'Enter License Key / Restore Purchase',
      proCodePlaceholder: 'Paste your Dodo license key or DP1.xxx offline token',
      proErrNotFound: 'License key not found. Please check that the full key was pasted.',
      proErrLimit: 'Activation limit reached. Deactivate an older device first.',
      proEmailPlaceholder: 'Purchase email (optional, for cloud lookup)',
      proActivateBtn: 'Activate / Restore',
      proActivatedToast: 'DayPulse Pro unlocked!',
      proDeactivateBtn: 'Deactivate This Device',
      proDeactivateConfirm: 'Remove Pro license from this device? You can reactivate with your key anytime.',
      proDeactivateFailed: 'Could not deactivate this device. Check your connection and try again.',
      proErrWrongProduct: 'This license key is for a different product.',
      proErrInvalid: 'Invalid license format. Check that the full key was pasted.',
      proErrSig: 'License signature verification failed.',
      proErrExpired: 'This license key has expired.',
      proErrNoKey: 'Public key not configured yet (set publicKeySpki in license.js).',
      proErrNoCloud: 'Online license activation is not available yet.',
      proErrGeneric: 'Activation failed: {code}',
      mixerToggle: 'Multi-Track Mixer & Sleep Timer',
      sleepTimer: 'Sleep Fade-Out Timer',
      sleepOff: 'Off',
      sleepRemaining: 'Fading in {t}',
      sleepDone: 'Ambient sound faded out',
      posterProSection: 'Brand Footer & Watermark',
      posterHideWatermark: 'Hide promotional footer',
      posterCustomTitlePh: 'Custom title (e.g. Reading Club)',
      posterCustomSubPh: 'Subtitle / signature (optional)',
      posterCustomTagPh: 'Footer tagline (optional)',
      posterUploadQR: 'Upload Custom QR',
      posterResetQR: 'Reset Default QR',
      posterQRReady: 'Custom QR applied',
      posterQRTooBig: 'Please choose an image under 200KB',
      styleAurora: 'Aurora',
      styleObsidian: 'Obsidian',
      cloudSyncTitle: 'Encrypted Cloud Sync',
      cloudSyncNotConfigured: 'Encrypted cloud sync is not available yet.',
      cloudPassPh: 'Sync encryption passphrase (6+ chars, never sent)',
      cloudPushBtn: 'Encrypt & Upload',
      cloudPullBtn: 'Pull & Merge',
      cloudPushed: 'Encrypted backup uploaded (v{v})',
      cloudPulled: 'Decrypted & merged cloud backup',
      cloudEmpty: 'No backup found in cloud yet',
      cloudErrPass: 'Passphrase must be 6+ chars (or wrong passphrase)',
      cloudErrConflict: 'Newer backup on server (v{v}). Pull first.',
      cloudLastSync: 'Last sync: {t}',
      cnPayWechat: 'WeChat Pay',
      cnPayAlipay: 'Alipay',
      cnPayWaiting: 'Scan with {ch} to pay. Pro unlocks automatically after confirmation…',
      cnPayOrderNo: 'Order: {no}',
      cnPaySuccess: 'Payment confirmed! DayPulse Pro unlocked.',
      cnPayNotReady: 'Official merchant API (apiBaseUrl) not configured yet. Configure Creem/MBD/Afdian links in license.js if needed.',
      cnPayOpenLink: 'Open Payment Link',
      termsLink: 'Terms & Refund Policy',
      pricingLink: 'Pricing & Delivery'
    }
  };

  // =========================================================================
  // State & Persistence
  // =========================================================================
  function defaultState() {
    return {
      hasCompletedOnboarding: false,
      installBannerDismissed: false,
      settings: {
        lang: 'auto',
        themeMode: 'system',
        accent: 'coral',
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        autoLogLinkedHabit: true,
        soundEnabled: true,
        ambientSound: 'off',
        ambientVolume: 0.55,
        ambientAutoPlay: true,
        ambientMix: { rain: 0.6, ocean: 0, fire: 0.35, cafe: 0 },
        displayName: '',
        customAppName: '',
        showDailyQuote: true,
        posterHideWatermark: false,
        posterFooterTitle: '',
        posterFooterSubtitle: '',
        posterFooterTag: '',
        posterCustomQR: ''
      },
      habits: [],
      focusSessions: []
    };
  }

  function loadState() {
    try {
      if (preview) return defaultState();
      const raw = storedRaw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      return {
        ...base,
        ...parsed,
        settings: { ...base.settings, ...(parsed.settings || {}) },
        habits: Array.isArray(parsed.habits) ? parsed.habits : [],
        focusSessions: Array.isArray(parsed.focusSessions) ? parsed.focusSessions : []
      };
    } catch {
      storageBlocked = true;
      return defaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      if (preview) return true;
      if (storageBlocked || localStorage.getItem(STORAGE_KEY) !== storedRaw) {
        throw new Error('Storage unavailable or changed in another window');
      }
      state.activeTimer = timer.status === 'idle' ? null : { ...timer, intervalId: null };
      const raw = JSON.stringify(state);
      localStorage.setItem(STORAGE_KEY, raw);
      storedRaw = raw;
      return true;
    } catch (e) {
      showStorageWarning();
      return false;
    }
  }

  // Runtime UI state
  let activeTab = 'today';
  let selectedDayKey = toDayKey(new Date());
  let todayFilter = 'all';
  let selectedHeatmapKey = null;
  let deferredInstallPrompt = null;
  let onboardingSelected = new Set(['morning-reading', 'stay-hydrated', 'deep-work']);
  let quoteOffset = 0;
  let ambientMixerOpen = false;
  let sleepRemainSec = 0;
  let customQRCallback = null;
  let payPollTimer = null;

  function isProActive() {
    return !!(window.DayPulseLicense && window.DayPulseLicense.isPro());
  }

  function hasProFeature(feat) {
    return !!(window.DayPulseLicense && window.DayPulseLicense.hasFeature(feat));
  }

  function proBadgeHTML(unlocked = false) {
    return `<span class="pro-badge ${unlocked ? 'unlocked' : ''}">${unlocked ? '✓ PRO' : 'PRO'}</span>`;
  }

  function formatSleepClock(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function effectiveAppName() {
    const custom = (state.settings.customAppName || '').trim();
    return custom || t('appName');
  }

  function getDailyQuote() {
    const list = DAILY_QUOTES[currentLang()] || DAILY_QUOTES.zh;
    const now = new Date();
    const dayIndex = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    return list[(dayIndex + quoteOffset) % list.length];
  }

  // Focus Timer runtime state (wall-clock driven)
  const timer = {
    mode: 'focus', // focus | shortBreak | longBreak
    status: 'idle', // idle | running | paused
    plannedSec: state.settings.focusMinutes * 60,
    remainingSec: state.settings.focusMinutes * 60,
    startedAt: null,
    targetEndMs: null,
    accumulatedSec: 0,
    segmentStartMs: null,
    linkedHabitId: null,
    intervalId: null
  };

  // =========================================================================
  // Helpers: i18n, Dates, UUID, Audio, Haptics
  // =========================================================================
  function currentLang() {
    if (state.settings.lang === 'zh' || state.settings.lang === 'en') return state.settings.lang;
    return (navigator.language || 'zh').toLowerCase().startsWith('zh') ? 'zh' : 'en';
  }

  function t(key, vars = {}) {
    const lang = currentLang();
    let str = (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key;
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
    return str;
  }

  function uuid() {
    if (crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
  }

  function toDayKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function fromDayKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }

  function addDays(date, delta) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + delta);
    return d;
  }

  function startOfWeekMonday(date) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = d.getDay(); // 0=Sun..6=Sat
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return d;
  }

  function iosWeekday(date) {
    // Matches Apple Calendar.component(.weekday): 1=Sun .. 7=Sat
    return date.getDay() + 1;
  }

  function esc(str) {
    return String(str ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function hexAlpha(hex, alpha) {
    const clean = (hex || '#FF6B4A').replace('#', '');
    const n = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function haptic(ms = 12) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch {}
    }
  }

  function playChime(kind = 'complete') {
    if (!state.settings.soundEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const now = ctx.currentTime;
      const freqs = kind === 'complete' ? [523.25, 659.25, 783.99] : [660];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.001, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(kind === 'complete' ? 0.14 : 0.05, now + idx * 0.11 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + (kind === 'complete' ? 0.55 : 0.12));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.6);
      });
    } catch {}
  }

  let toastTimer = null;
  function showStorageWarning() {
    const warning = document.getElementById('storage-warning');
    warning.hidden = false;
    warning.textContent = currentLang() === 'zh'
      ? '未能保存，存储不可用或其他窗口已修改记录。请先导出备份，再刷新。'
      : 'Unsaved changes. Storage unavailable or changed elsewhere. Export a backup before reloading.';
  }

  function showToast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function formatDuration(mins) {
    if (mins < 60) return currentLang() === 'zh' ? `${mins} 分钟` : `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (currentLang() === 'zh') return m ? `${h} 小时 ${m} 分` : `${h} 小时`;
    return m ? `${h}h ${m}m` : `${h}h`;
  }

  // =========================================================================
  // Domain Analytics (1:1 parity with HabitAnalytics.swift)
  // =========================================================================
  function effectiveTarget(habit) {
    return habit.goalType === 'checkOff' ? 1 : Math.max(1, Number(habit.targetValue) || 1);
  }

  function habitUnit(habit) {
    if (habit.unitLabel && habit.unitLabel.trim()) return habit.unitLabel.trim();
    if (habit.goalType === 'minutes') return t('minUnit');
    if (habit.goalType === 'count') return t('times');
    return '';
  }

  function isScheduled(habit, date) {
    if (habit.isArchived) return false;
    if (habit.scheduleType === 'weekdays') {
      const wds = Array.isArray(habit.scheduledWeekdays) ? habit.scheduledWeekdays : [1,2,3,4,5,6,7];
      return wds.includes(iosWeekday(date));
    }
    return true;
  }

  function logValue(habit, dayKey) {
    return (habit.logs || []).filter(l => l.dayKey === dayKey).reduce((s, l) => s + (Number(l.value) || 0), 0);
  }

  function isCompleted(habit, dayKey) {
    return logValue(habit, dayKey) >= effectiveTarget(habit);
  }

  function habitProgress(habit, dayKey) {
    return Math.min(1, logValue(habit, dayKey) / effectiveTarget(habit));
  }

  function completedDaySet(habit) {
    const map = {};
    for (const l of (habit.logs || [])) {
      map[l.dayKey] = (map[l.dayKey] || 0) + (Number(l.value) || 0);
    }
    const target = effectiveTarget(habit);
    return new Set(Object.keys(map).filter(k => map[k] >= target));
  }

  function currentStreak(habit, refDate = new Date()) {
    const done = completedDaySet(habit);
    if (done.size === 0) return 0;
    const today = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());

    if (habit.scheduleType === 'weeklyTarget') {
      let streakDays = 0;
      let weekStart = startOfWeekMonday(today);
      const targetDays = habit.weeklyTargetDays || 5;
      for (let w = 0; w < 104; w++) {
        let count = 0;
        for (let d = 0; d < 7; d++) {
          const day = addDays(weekStart, d);
          if (day > today) continue;
          if (done.has(toDayKey(day))) count++;
        }
        if (w === 0) {
          streakDays += count;
          const weekEnd = addDays(weekStart, 6);
          const rem = Math.max(0, Math.round((weekEnd - today) / 86400000));
          if (count + rem < targetDays && count === 0) return 0;
        } else if (count >= targetDays) {
          streakDays += count;
        } else {
          break;
        }
        weekStart = addDays(weekStart, -7);
      }
      return streakDays;
    }

    let streak = 0;
    for (let offset = 0; offset < 730; offset++) {
      const day = addDays(today, -offset);
      const key = toDayKey(day);
      const sched = habit.scheduleType === 'daily' || (habit.scheduledWeekdays || []).includes(iosWeekday(day));
      if (done.has(key)) {
        streak++;
      } else if (offset === 0) {
        continue;
      } else if (!sched) {
        continue;
      } else {
        break;
      }
    }
    return streak;
  }

  function longestStreak(habit, refDate = new Date()) {
    const done = completedDaySet(habit);
    if (done.size === 0) return 0;
    const sortedKeys = Array.from(done).sort();
    const first = fromDayKey(sortedKeys[0]);
    const today = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    const last = fromDayKey(sortedKeys[sortedKeys.length - 1]);
    const end = last > today ? last : today;

    if (habit.scheduleType === 'weeklyTarget') {
      const targetDays = habit.weeklyTargetDays || 5;
      let weekStart = startOfWeekMonday(first);
      const endWeek = startOfWeekMonday(end);
      let best = 0, running = 0;
      while (weekStart <= endWeek) {
        let count = 0;
        for (let d = 0; d < 7; d++) {
          if (done.has(toDayKey(addDays(weekStart, d)))) count++;
        }
        if (count >= targetDays) {
          running += count;
          best = Math.max(best, running);
        } else if (weekStart.getTime() === endWeek.getTime()) {
          best = Math.max(best, running + count);
        } else {
          best = Math.max(best, count);
          running = 0;
        }
        weekStart = addDays(weekStart, 7);
      }
      return best;
    }

    let best = 0, cur = 0;
    let cursor = first;
    while (cursor <= end) {
      const key = toDayKey(cursor);
      const sched = habit.scheduleType === 'daily' || (habit.scheduledWeekdays || []).includes(iosWeekday(cursor));
      if (done.has(key)) {
        cur++;
        best = Math.max(best, cur);
      } else if (sched) {
        cur = 0;
      }
      cursor = addDays(cursor, 1);
    }
    return best;
  }

  function completionRate(habit, days = 30, refDate = new Date()) {
    const today = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    const done = completedDaySet(habit);
    const created = habit.createdAt ? new Date(habit.createdAt) : today;
    const createdDay = new Date(created.getFullYear(), created.getMonth(), created.getDate());
    const since = Math.max(1, Math.round((today - createdDay) / 86400000) + 1);
    const win = Math.min(days, since);

    let scheduledCount = 0, completedCount = 0;
    for (let i = 0; i < win; i++) {
      const day = addDays(today, -i);
      if (done.has(toDayKey(day))) completedCount++;
      if (habit.scheduleType === 'daily' || (habit.scheduledWeekdays || []).includes(iosWeekday(day))) {
        scheduledCount++;
      }
    }
    if (habit.scheduleType === 'weeklyTarget') {
      const expected = Math.max(1, (win / 7) * (habit.weeklyTargetDays || 5));
      return Math.min(1, completedCount / expected);
    }
    return scheduledCount > 0 ? Math.min(1, completedCount / scheduledCount) : 0;
  }

  function completedThisWeek(habit, refDate = new Date()) {
    const done = completedDaySet(habit);
    const start = startOfWeekMonday(refDate);
    let c = 0;
    for (let i = 0; i < 7; i++) {
      if (done.has(toDayKey(addDays(start, i)))) c++;
    }
    return c;
  }

  function focusMinutesOn(dayKey) {
    const secs = state.focusSessions
      .filter(s => s.mode === 'focus' && s.dayKey === dayKey)
      .reduce((acc, s) => acc + (Number(s.actualSeconds) || 0), 0);
    return Math.round(secs / 60);
  }

  function dailySummary(date) {
    const key = toDayKey(date);
    const active = state.habits.filter(h => !h.isArchived && isScheduled(h, date));
    const done = active.filter(h => isCompleted(h, key)).length;
    return {
      date,
      dayKey: key,
      completed: done,
      scheduled: active.length,
      ratio: active.length > 0 ? Math.min(1, done / active.length) : 0,
      focusMinutes: focusMinutesOn(key)
    };
  }

  function buildHeatmap(weeks = 15, singleHabit = null) {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const curWeekStart = startOfWeekMonday(todayStart);
    const gridStart = addDays(curWeekStart, -(weeks - 1) * 7);
    const activeHabits = singleHabit ? [singleHabit] : state.habits.filter(h => !h.isArchived);

    const focusByDay = {};
    for (const s of state.focusSessions) {
      if (s.mode === 'focus') focusByDay[s.dayKey] = (focusByDay[s.dayKey] || 0) + (s.actualSeconds || 0);
    }

    const cells = [];
    for (let i = 0; i < weeks * 7; i++) {
      const day = addDays(gridStart, i);
      const key = toDayKey(day);
      const isFuture = day > todayStart;
      if (isFuture) {
        cells.push({ date: day, dayKey: key, completed: 0, scheduled: 0, focusMinutes: 0, intensity: 0, isFuture: true });
        continue;
      }
      if (singleHabit) {
        const ratio = habitProgress(singleHabit, key);
        const done = isCompleted(singleHabit, key) ? 1 : 0;
        cells.push({ date: day, dayKey: key, completed: done, scheduled: 1, focusMinutes: 0, intensity: ratio, isFuture: false });
      } else {
        const sched = activeHabits.filter(h => isScheduled(h, day));
        const done = sched.filter(h => isCompleted(h, key)).length;
        const focusMin = Math.round((focusByDay[key] || 0) / 60);
        const ratio = sched.length > 0 ? done / sched.length : (focusMin > 0 ? Math.min(1, focusMin / 60) : 0);
        cells.push({ date: day, dayKey: key, completed: done, scheduled: sched.length, focusMinutes: focusMin, intensity: Math.min(1, ratio), isFuture: false });
      }
    }
    return cells;
  }

  // =========================================================================
  // Starter Templates & Rich 15-Week Sample Data
  // =========================================================================
  function getStarterTemplates() {
    const zh = currentLang() === 'zh';
    return [
      {
        id: 'morning-reading',
        title: zh ? '晨间阅读' : 'Morning Reading',
        notes: zh ? '看手机消息前先安静阅读 20–30 分钟。' : 'Read 20–30 minutes before checking messages.',
        iconName: 'book',
        colorHex: '#5856D6',
        timeOfDay: 'morning',
        goalType: 'minutes',
        targetValue: 25,
        unitLabel: zh ? '分钟' : 'min',
        scheduleType: 'daily',
        weeklyTargetDays: 7
      },
      {
        id: 'stay-hydrated',
        title: zh ? '每日喝水' : 'Stay Hydrated',
        notes: zh ? '全天分次喝满 8 杯水，保持充沛活力。' : 'Drink 8 glasses of water throughout the day.',
        iconName: 'drop',
        colorHex: '#0EA5E9',
        timeOfDay: 'anytime',
        goalType: 'count',
        targetValue: 8,
        unitLabel: zh ? '杯' : 'cups',
        scheduleType: 'daily',
        weeklyTargetDays: 7
      },
      {
        id: 'deep-work',
        title: zh ? '深度专注时段' : 'Deep Focus Block',
        notes: zh ? '每天至少完成一次无干扰的深度番茄钟专注。' : 'Complete at least one distraction-free Pomodoro session.',
        iconName: 'flame',
        colorHex: '#FF6B4A',
        timeOfDay: 'afternoon',
        goalType: 'minutes',
        targetValue: 50,
        unitLabel: zh ? '分钟' : 'min',
        scheduleType: 'daily',
        weeklyTargetDays: 7
      },
      {
        id: 'daily-workout',
        title: zh ? '活力运动' : 'Active Movement',
        notes: zh ? '跑步、拉伸或力量训练 30 分钟。' : 'Run, stretch, or lift for 30 minutes.',
        iconName: 'run',
        colorHex: '#10B981',
        timeOfDay: 'afternoon',
        goalType: 'checkOff',
        targetValue: 1,
        unitLabel: '',
        scheduleType: 'weeklyTarget',
        weeklyTargetDays: 5
      },
      {
        id: 'evening-journal',
        title: zh ? '晚间复盘日记' : 'Evening Reflection',
        notes: zh ? '写下今日 3 件小收获与明日最重要的一件事。' : "Write down 3 wins and tomorrow's top priority.",
        iconName: 'moon',
        colorHex: '#8B5CF6',
        timeOfDay: 'evening',
        goalType: 'checkOff',
        targetValue: 1,
        unitLabel: '',
        scheduleType: 'daily',
        weeklyTargetDays: 7
      }
    ];
  }

  function createStarters(ids) {
    const templates = getStarterTemplates().filter(tpl => ids.has(tpl.id));
    const nowIso = new Date().toISOString();
    templates.forEach((tpl, idx) => {
      state.habits.push({
        id: uuid(),
        title: tpl.title,
        notes: tpl.notes,
        iconName: tpl.iconName,
        colorHex: tpl.colorHex,
        timeOfDay: tpl.timeOfDay,
        goalType: tpl.goalType,
        targetValue: tpl.targetValue,
        unitLabel: tpl.unitLabel,
        scheduleType: tpl.scheduleType,
        scheduledWeekdays: [1,2,3,4,5,6,7],
        weeklyTargetDays: tpl.weeklyTargetDays,
        sortOrder: state.habits.length + idx,
        isArchived: false,
        createdAt: nowIso,
        logs: []
      });
    });
    saveState();
  }

  function seedDemoData() {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const createdIso = addDays(todayStart, -105).toISOString();
    const templates = getStarterTemplates();
    const recentPatterns = [
      [0,1,2,3,4,5,6,7,8,9,10,12,13,14,16,17,18,19,21,22,24,25,26,28,29,30],
      [1,2,3,4,5,6,7,8,9,11,12,13,14,15,17,18,20,21,22,23,25,26,27,29,31],
      [0,1,2,3,4,5,7,8,10,11,12,14,15,16,18,19,20,22,23,25,26,28,30],
      [0,2,3,5,6,8,9,11,13,14,16,18,20,21,23,25,27,29,31],
      [1,2,3,4,5,6,7,8,10,11,13,14,15,17,18,19,21,23,24,26,28,30]
    ];

    state.habits = templates.map((tpl, hIdx) => {
      const offsets = new Set(recentPatterns[hIdx]);
      for (let off = 32; off <= 104; off++) {
        const hash = (off * 31 + hIdx * 17 + Math.floor(off / 7) * 13) % 10;
        if (hash < (hIdx === 3 ? 6 : 7)) offsets.add(off);
      }
      const logs = Array.from(offsets).sort((a,b) => a - b).map(off => {
        const day = addDays(todayStart, -off);
        return {
          id: uuid(),
          dayKey: toDayKey(day),
          date: day.toISOString(),
          value: tpl.goalType === 'checkOff' ? 1 : tpl.targetValue,
          note: ''
        };
      });
      if (hIdx === 1) {
        logs.push({ id: uuid(), dayKey: toDayKey(todayStart), date: today.toISOString(), value: 6, note: '' });
      }
      return {
        id: uuid(),
        title: tpl.title,
        notes: tpl.notes,
        iconName: tpl.iconName,
        colorHex: tpl.colorHex,
        timeOfDay: tpl.timeOfDay,
        goalType: tpl.goalType,
        targetValue: tpl.targetValue,
        unitLabel: tpl.unitLabel,
        scheduleType: tpl.scheduleType,
        scheduledWeekdays: [1,2,3,4,5,6,7],
        weeklyTargetDays: tpl.weeklyTargetDays,
        sortOrder: hIdx,
        isArchived: false,
        createdAt: createdIso,
        logs
      };
    });

    const plan = [
      [0, [25, 25], 2], [1, [45, 25], 2], [2, [25, 25, 25], 0], [3, [30], 2],
      [4, [25, 45], 2], [5, [25, 25], 0], [6, [45], 2], [7, [25, 25, 25], 2],
      [8, [25], 0], [9, [45, 25], 2], [10, [25, 25], 0], [11, [30, 25], 2],
      [12, [45], 2], [13, [25, 25], 0]
    ];
    state.focusSessions = [];
    for (const [off, durs, hIdx] of plan) {
      const day = addDays(todayStart, -off);
      const key = toDayKey(day);
      const linked = state.habits[hIdx];
      durs.forEach((mins, idx) => {
        const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9 + idx * 3, 15, 0);
        const end = new Date(start.getTime() + mins * 60000);
        state.focusSessions.push({
          id: uuid(),
          startedAt: start.toISOString(),
          endedAt: end.toISOString(),
          plannedMinutes: mins,
          actualSeconds: mins * 60,
          mode: 'focus',
          completed: true,
          linkedHabitID: linked ? linked.id : null,
          linkedHabitTitle: linked ? linked.title : null,
          note: '',
          dayKey: key
        });
      });
    }
    state.focusSessions.sort((a,b) => b.startedAt.localeCompare(a.startedAt));
    state.hasCompletedOnboarding = true;
    saveState();
  }

  // =========================================================================
  // Theme Application
  // =========================================================================
  function applyTheme() {
    const root = document.documentElement;
    const theme = THEMES[state.settings.accent] || THEMES.coral;
    root.style.setProperty('--accent', theme.hex);
    root.style.setProperty('--accent-2', theme.hex2);
    root.style.setProperty('--accent-soft', theme.soft);
    if (state.settings.themeMode === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', state.settings.themeMode);
    }
    document.title = `${effectiveAppName()} · DayPulse`;
  }

  // =========================================================================
  // Focus Timer Engine (Wall-clock accurate)
  // =========================================================================
  function modeMinutes(mode) {
    if (mode === 'shortBreak') return state.settings.shortBreakMinutes;
    if (mode === 'longBreak') return state.settings.longBreakMinutes;
    return state.settings.focusMinutes;
  }

  function configureTimer(mode, minutes = modeMinutes(mode)) {
    clearInterval(timer.intervalId);
    timer.intervalId = null;
    timer.mode = mode;
    timer.status = 'idle';
    timer.plannedSec = Math.max(60, minutes * 60);
    timer.remainingSec = timer.plannedSec;
    timer.startedAt = null;
    timer.targetEndMs = null;
    timer.accumulatedSec = 0;
    timer.segmentStartMs = null;
  }

  function restoreTimer() {
    const saved = state.activeTimer;
    if (!saved || !['running','paused'].includes(saved.status) ||
        !['focus','shortBreak','longBreak'].includes(saved.mode) ||
        !Number.isFinite(saved.plannedSec) || saved.plannedSec < 60 ||
        !Number.isFinite(saved.remainingSec) || saved.remainingSec <= 0 ||
        !Number.isFinite(saved.accumulatedSec) ||
        (saved.status === 'running' && !Number.isFinite(saved.targetEndMs))) return;
    Object.assign(timer, saved, { intervalId: null });
    activeTab = 'focus';
    if (timer.status === 'running') {
      timer.intervalId = setInterval(syncTimerFromClock, 250);
      syncTimerFromClock();
    }
  }

  function timerElapsedSec() {
    if (timer.status === 'idle') return 0;
    if (timer.status === 'paused') return timer.accumulatedSec;
    const seg = timer.segmentStartMs ? Math.max(0, Math.floor((Date.now() - timer.segmentStartMs) / 1000)) : 0;
    return timer.accumulatedSec + seg;
  }

  function startTimer() {
    const now = Date.now();
    if (timer.status === 'idle') {
      timer.startedAt = new Date(now).toISOString();
      timer.accumulatedSec = 0;
      timer.remainingSec = timer.plannedSec;
    }
    timer.status = 'running';
    timer.segmentStartMs = now;
    timer.targetEndMs = now + timer.remainingSec * 1000;
    saveState();
    haptic(18);
    if (window.DayPulseAmbient && state.settings.ambientAutoPlay && state.settings.ambientSound !== 'off' && timer.mode === 'focus') {
      window.DayPulseAmbient.setVolume(state.settings.ambientVolume);
      if (state.settings.ambientSound === 'mix' && hasProFeature('ambient_mixer')) {
        window.DayPulseAmbient.setMix(state.settings.ambientMix || { rain: 0.6, ocean: 0, fire: 0.35, cafe: 0 });
      } else if (state.settings.ambientSound !== 'mix') {
        window.DayPulseAmbient.play(state.settings.ambientSound);
      }
    }
    clearInterval(timer.intervalId);
    timer.intervalId = setInterval(() => syncTimerFromClock(), 250);
    render();
  }

  function pauseTimer() {
    if (timer.status !== 'running') return;
    syncTimerFromClock();
    if (timer.status !== 'running') return;
    if (timer.segmentStartMs) {
      timer.accumulatedSec += Math.max(0, Math.floor((Date.now() - timer.segmentStartMs) / 1000));
    }
    timer.segmentStartMs = null;
    timer.targetEndMs = null;
    timer.status = 'paused';
    saveState();
    clearInterval(timer.intervalId);
    timer.intervalId = null;
    if (window.DayPulseAmbient && state.settings.ambientAutoPlay) {
      window.DayPulseAmbient.stop();
    }
    haptic(10);
    render();
  }

  function resetTimer() {
    configureTimer(timer.mode, Math.round(timer.plannedSec / 60));
    saveState();
    if (window.DayPulseAmbient && state.settings.ambientAutoPlay) {
      window.DayPulseAmbient.stop();
    }
    haptic(10);
    render();
  }

  function finishTimerEarly() {
    syncTimerFromClock();
    if (timer.status === 'idle') return;
    const elapsed = Math.max(timerElapsedSec(), timer.plannedSec - timer.remainingSec);
    if (elapsed < 60) {
      resetTimer();
      return;
    }
    completeTimerSession(elapsed, new Date());
  }

  function syncTimerFromClock() {
    if (timer.status !== 'running' || !timer.targetEndMs) return;
    const rem = Math.min(timer.remainingSec, Math.ceil((timer.targetEndMs - Date.now()) / 1000));
    if (rem <= 0) {
      completeTimerSession(timer.plannedSec, new Date(timer.targetEndMs));
    } else if (rem !== timer.remainingSec) {
      timer.remainingSec = rem;
      updateFocusDialOnly();
    }
  }

  function completeTimerSession(actualSec, endDate) {
    const mode = timer.mode;
    const plannedMinutes = Math.max(1, Math.round(timer.plannedSec / 60));
    const startedAt = timer.startedAt || new Date(endDate.getTime() - actualSec * 1000).toISOString();
    const linked = state.habits.find(h => h.id === timer.linkedHabitId && !h.isArchived);
    const dayKey = toDayKey(endDate);

    state.focusSessions.unshift({
      id: uuid(),
      startedAt,
      endedAt: endDate.toISOString(),
      plannedMinutes,
      actualSeconds: actualSec,
      mode,
      completed: true,
      linkedHabitID: linked ? linked.id : null,
      linkedHabitTitle: linked ? linked.title : null,
      note: '',
      dayKey
    });

    if (mode === 'focus' && state.settings.autoLogLinkedHabit && linked) {
      const earnedMins = Math.max(1, Math.round(actualSec / 60));
      const delta = linked.goalType === 'minutes' ? earnedMins : 1;
      const existing = linked.logs.find(l => l.dayKey === dayKey);
      if (existing) {
        existing.value += delta;
        existing.date = endDate.toISOString();
      } else {
        linked.logs.push({
          id: uuid(),
          dayKey,
          date: endDate.toISOString(),
          value: linked.goalType === 'checkOff' ? effectiveTarget(linked) : delta,
          note: ''
        });
      }
    }

    configureTimer(mode, plannedMinutes);
    saveState();
    if (window.DayPulseAmbient && state.settings.ambientAutoPlay) {
      window.DayPulseAmbient.stop();
    }
    playChime('complete');
    haptic([20, 40, 30]);

    const mins = Math.max(1, Math.round(actualSec / 60));
    showToast(mode === 'focus' ? t('loggedFocusToast', { n: mins }) : t('breakDoneToast'));
    render();
  }

  function updateFocusDialOnly() {
    if (activeTab !== 'focus') return;
    const timeEl = document.getElementById('dial-time-text');
    const arcEl = document.getElementById('dial-progress-arc');
    if (timeEl) timeEl.textContent = formatCountdown(timer.remainingSec);
    if (arcEl) {
      const r = 104, c = 2 * Math.PI * r;
      const prog = timer.status === 'idle' ? 0 : Math.min(1, Math.max(0, 1 - timer.remainingSec / timer.plannedSec));
      arcEl.setAttribute('stroke-dashoffset', String(c * (1 - prog)));
    }
    const finishBtn = document.getElementById('focus-finish-btn');
    if (finishBtn) {
      finishBtn.classList.toggle('hidden', timerElapsedSec() < 60);
    }
  }

  function formatCountdown(sec) {
    const s = Math.max(0, sec);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  // =========================================================================
  // Habit Mutations
  // =========================================================================
  function toggleHabit(habitId) {
    const habit = state.habits.find(h => h.id === habitId);
    if (!habit) return;
    const target = effectiveTarget(habit);
    const idx = habit.logs.findIndex(l => l.dayKey === selectedDayKey);
    if (idx >= 0) {
      if (habit.logs[idx].value >= target) {
        habit.logs.splice(idx, 1);
        haptic(8);
      } else {
        habit.logs[idx].value = target;
        habit.logs[idx].date = new Date().toISOString();
        playChime('tick');
        haptic(18);
      }
    } else {
      habit.logs.push({ id: uuid(), dayKey: selectedDayKey, date: new Date().toISOString(), value: target, note: '' });
      playChime('tick');
      haptic(18);
    }
    saveState();
    render();
  }

  function stepHabit(habitId, direction) {
    const habit = state.habits.find(h => h.id === habitId);
    if (!habit) return;
    const target = effectiveTarget(habit);
    const step = habit.goalType === 'minutes' ? Math.min(5, Math.max(1, Math.floor(target / 5))) : 1;
    const idx = habit.logs.findIndex(l => l.dayKey === selectedDayKey);
    if (direction > 0) {
      if (idx >= 0) {
        const wasDone = habit.logs[idx].value >= target;
        habit.logs[idx].value += step;
        habit.logs[idx].date = new Date().toISOString();
        if (!wasDone && habit.logs[idx].value >= target) playChime('tick');
      } else {
        habit.logs.push({ id: uuid(), dayKey: selectedDayKey, date: new Date().toISOString(), value: step, note: '' });
        if (step >= target) playChime('tick');
      }
      haptic(12);
    } else if (idx >= 0) {
      if (habit.logs[idx].value <= step) {
        habit.logs.splice(idx, 1);
      } else {
        habit.logs[idx].value -= step;
      }
      haptic(8);
    }
    saveState();
    render();
  }

  // =========================================================================
  // Backup Export / Import (100% compatible with iOS DayPulseBackupDTO v1)
  // =========================================================================
  function buildBackupDTO() {
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      appVersion: '1.3.0-pwa',
      habits: state.habits.map(h => ({
        id: h.id,
        title: h.title,
        notes: h.notes || '',
        iconName: h.iconName || 'book',
        colorHex: h.colorHex || '#FF6B4A',
        timeOfDayRaw: h.timeOfDay || 'anytime',
        goalTypeRaw: h.goalType || 'checkOff',
        targetValue: effectiveTarget(h),
        unitLabel: h.unitLabel || '',
        scheduleTypeRaw: h.scheduleType || 'daily',
        scheduledWeekdays: h.scheduledWeekdays || [1,2,3,4,5,6,7],
        weeklyTargetDays: h.weeklyTargetDays || 5,
        reminderEnabled: false,
        reminderHour: 9,
        reminderMinute: 0,
        sortOrder: h.sortOrder || 0,
        isArchived: !!h.isArchived,
        createdAt: h.createdAt || new Date().toISOString(),
        logs: (h.logs || []).map(l => ({
          id: l.id || uuid(),
          dayKey: l.dayKey,
          date: l.date || new Date().toISOString(),
          value: Number(l.value) || 0,
          note: l.note || ''
        }))
      })),
      focusSessions: state.focusSessions.map(s => ({
        id: s.id || uuid(),
        startedAt: s.startedAt,
        endedAt: s.endedAt,
        plannedMinutes: s.plannedMinutes || 25,
        actualSeconds: s.actualSeconds || 0,
        modeRaw: s.mode || 'focus',
        completed: s.completed !== false,
        linkedHabitID: s.linkedHabitID || null,
        linkedHabitTitle: s.linkedHabitTitle || null,
        note: s.note || '',
        dayKey: s.dayKey
      }))
    };
  }

  function exportJSON() {
    const dto = buildBackupDTO();
    downloadBlob(JSON.stringify(dto, null, 2), `DayPulse-Backup-${toDayKey(new Date())}.json`, 'application/json');
    state.lastExport = Date.now();
    if (saveState()) showToast(t('backupExported'));
    render();
  }

  function exportCSV() {
    const csvEsc = (v) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    };
    const rows = ['Type,Date,Title,Value,Target,Unit,Status,Notes'];
    for (const h of state.habits) {
      const target = effectiveTarget(h);
      for (const l of (h.logs || [])) {
        rows.push([
          'Habit', csvEsc(l.dayKey), csvEsc(h.title), l.value, target,
          csvEsc(habitUnit(h)), l.value >= target ? 'Completed' : 'Partial', csvEsc(l.note)
        ].join(','));
      }
    }
    for (const s of state.focusSessions) {
      rows.push([
        'Focus', csvEsc(s.dayKey), csvEsc(s.linkedHabitTitle || t('deepFocus')),
        Math.max(1, Math.round((s.actualSeconds || 0) / 60)), s.plannedMinutes,
        'min', s.completed ? 'Completed' : 'Stopped', csvEsc(s.note)
      ].join(','));
    }
    downloadBlob('\uFEFF' + rows.join('\n'), `DayPulse-Report-${toDayKey(new Date())}.csv`, 'text/csv;charset=utf-8');
    showToast(t('csvExported'));
  }

  function downloadBlob(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function applyBackupDTO(dto) {
    if (!dto || !Array.isArray(dto.habits)) throw new Error('Invalid');
    if (dto.focusSessions != null && !Array.isArray(dto.focusSessions)) throw new Error('Invalid sessions');
    const next = { ...state, habits: [...state.habits], focusSessions: [...state.focusSessions] };
    const habitIndex = new Map(next.habits.map((h, i) => [h.id, i]));
    const existingSessionIds = new Set(next.focusSessions.map(s => s.id));
    let hCount = 0, sCount = 0, logCount = 0;

    for (const item of dto.habits) {
      if (typeof item.id !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(item.id) ||
          typeof item.title !== 'string' || (item.colorHex && !/^#?[a-fA-F0-9]{6}$/.test(item.colorHex)) ||
          (item.logs != null && (!Array.isArray(item.logs) || item.logs.some(l =>
            !l || !Number.isFinite(l.value) || typeof l.dayKey !== 'string'))) ||
          (item.scheduledWeekdays != null && !Array.isArray(item.scheduledWeekdays))) throw new Error('Invalid habit');
      if (habitIndex.has(item.id)) {
        const index = habitIndex.get(item.id);
        const current = next.habits[index];
        const days = new Set(current.logs.map(log => log.dayKey));
        const missing = [];
        for (const log of item.logs || []) {
          if (days.has(log.dayKey)) continue;
          days.add(log.dayKey);
          missing.push(log);
        }
        logCount += missing.length;
        next.habits[index] = { ...current, logs: [...current.logs, ...missing] };
        continue;
      }
      habitIndex.set(item.id, next.habits.length);
      const mappedIcon = ICONS[item.iconName] ? item.iconName : mapSFSymbolToIcon(item.iconName);
      next.habits.push({
        id: item.id || uuid(),
        title: item.title || 'Habit',
        notes: item.notes || '',
        iconName: mappedIcon,
        colorHex: item.colorHex || '#FF6B4A',
        timeOfDay: item.timeOfDayRaw || item.timeOfDay || 'anytime',
        goalType: item.goalTypeRaw || item.goalType || 'checkOff',
        targetValue: item.targetValue || 1,
        unitLabel: item.unitLabel || '',
        scheduleType: item.scheduleTypeRaw || item.scheduleType || 'daily',
        scheduledWeekdays: item.scheduledWeekdays || [1,2,3,4,5,6,7],
        weeklyTargetDays: item.weeklyTargetDays || 5,
        sortOrder: item.sortOrder ?? next.habits.length,
        isArchived: !!item.isArchived,
        createdAt: item.createdAt || new Date().toISOString(),
        logs: Array.isArray(item.logs) ? item.logs : []
      });
      hCount++;
    }

    for (const s of (dto.focusSessions || [])) {
      if (existingSessionIds.has(s.id)) continue;
      if (typeof s.id !== 'string' || typeof s.startedAt !== 'string' || !Number.isFinite(Date.parse(s.startedAt)) ||
          !Number.isFinite(s.actualSeconds)) throw new Error('Invalid session');
      existingSessionIds.add(s.id);
      next.focusSessions.push({
        id: s.id || uuid(),
        startedAt: s.startedAt,
        endedAt: s.endedAt,
        plannedMinutes: s.plannedMinutes || 25,
        actualSeconds: s.actualSeconds || 0,
        mode: s.modeRaw || s.mode || 'focus',
        completed: s.completed !== false,
        linkedHabitID: s.linkedHabitID || null,
        linkedHabitTitle: s.linkedHabitTitle || null,
        note: s.note || '',
        dayKey: s.dayKey || toDayKey(new Date(s.startedAt || Date.now()))
      });
      sCount++;
    }

    next.focusSessions.sort((a,b) => (b.startedAt || '').localeCompare(a.startedAt || ''));
    next.hasCompletedOnboarding = true;
    const original = state;
    state = next;
    if (!saveState()) { state = original; return null; }
    return { hCount, sCount, logCount };
  }

  function handleJSONImport(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const dto = JSON.parse(String(reader.result));
        const res = applyBackupDTO(dto);
        if (!res) return;
        showToast(t('backupImported', { h: res.hCount, s: res.sCount }) +
          (res.logCount ? (currentLang() === 'zh' ? '，补回 ' + res.logCount + ' 条打卡' : ', restored ' + res.logCount + ' check-ins') : ''));
        render();
      } catch {
        showToast(t('invalidBackup'));
      }
    };
    reader.onerror = () => showToast(t('invalidBackup'));
    reader.readAsText(file);
  }

  function mapSFSymbolToIcon(sf = '') {
    if (sf.includes('book')) return 'book';
    if (sf.includes('drop')) return 'drop';
    if (sf.includes('flame')) return 'flame';
    if (sf.includes('run')) return 'run';
    if (sf.includes('moon')) return 'moon';
    if (sf.includes('leaf')) return 'leaf';
    if (sf.includes('heart')) return 'heart';
    if (sf.includes('pencil')) return 'pen';
    if (sf.includes('laptop')) return 'laptop';
    if (sf.includes('dumbbell')) return 'dumbbell';
    if (sf.includes('cup')) return 'coffee';
    if (sf.includes('sun')) return 'sun';
    if (sf.includes('music')) return 'music';
    if (sf.includes('globe')) return 'globe';
    if (sf.includes('bed')) return 'bed';
    if (sf.includes('brain')) return 'brain';
    return 'sparkles';
  }

  // =========================================================================
  // Rendering
  // =========================================================================
  function isStandalonePWA() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  function render() {
    applyTheme();
    const obRoot = document.getElementById('onboarding-root');
    const mainShell = document.getElementById('main-shell');

    if (!state.hasCompletedOnboarding) {
      obRoot.classList.remove('hidden');
      mainShell.classList.add('hidden');
      renderOnboarding(obRoot);
      return;
    }

    obRoot.classList.add('hidden');
    mainShell.classList.remove('hidden');
    const banner = document.getElementById('demo-banner');
    banner.hidden = !preview;
    if (preview) {
      banner.textContent = currentLang() === 'zh' ? '演示模式 · 更改不会保存　退出演示 ↗' : 'Demo · Changes are temporary　Exit ↗';
      banner.onclick = () => location.assign(location.pathname);
    }
    renderTopBar();
    renderInstallBanner();
    renderTabBar();

    const content = document.getElementById('tab-content');
    if (activeTab === 'today') renderTodayTab(content);
    else if (activeTab === 'focus') renderFocusTab(content);
    else if (activeTab === 'insights') renderInsightsTab(content);
    else renderSettingsTab(content);
  }

  function renderOnboarding(root) {
    const starters = getStarterTemplates();
    const theme = THEMES[state.settings.accent] || THEMES.coral;
    root.innerHTML = `
      <div class="ob-top">
        <button class="pill-link-btn" id="ob-skip">${esc(t('skip'))}</button>
      </div>
      <div class="ob-hero">
        <img class="ob-icon" src="icons/icon-192.png" alt="DayPulse" />
        <h1 class="ob-title">${esc(t('welcomeTitle'))}</h1>
        <p class="ob-sub">${esc(t('welcomeSub'))}</p>
      </div>
      <div class="section-header" style="margin-top:4px;">${esc(t('pickStarters'))}</div>
      <div class="ob-list">
        ${starters.map(tpl => {
          const sel = onboardingSelected.has(tpl.id);
          return `
            <button class="ob-starter ${sel ? 'selected' : ''}" data-tpl="${tpl.id}">
              <div class="habit-icon" style="background:${hexAlpha(tpl.colorHex, 0.14)};color:${tpl.colorHex};">${ICONS[tpl.iconName]}</div>
              <div style="flex:1;min-width:0;">
                <div style="font-size:15px;font-weight:700;margin-bottom:2px;">${esc(tpl.title)}</div>
                <div style="font-size:12px;color:var(--muted);line-height:1.35;">${esc(tpl.notes)}</div>
              </div>
              <div style="color:${sel ? theme.hex : 'var(--subtle)'};width:24px;height:24px;">
                ${sel ? ICONS.checkCircle : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/></svg>'}
              </div>
            </button>
          `;
        }).join('')}
      </div>
      <div style="margin-top:auto;display:flex;flex-direction:column;gap:10px;padding-top:10px;">
        <button class="primary-cta" id="ob-continue" style="background:linear-gradient(135deg,var(--accent),var(--accent-2));">
          ${esc(t('startNow'))}
        </button>
        <button class="pill-link-btn" id="ob-demo" style="padding:12px;font-size:14px;">
          ${esc(t('demoQuickStart'))}
        </button>
      </div>
    `;

    root.querySelectorAll('[data-tpl]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.tpl;
        if (onboardingSelected.has(id)) onboardingSelected.delete(id);
        else onboardingSelected.add(id);
        haptic(8);
        renderOnboarding(root);
      };
    });
    document.getElementById('ob-skip').onclick = () => {
      state.hasCompletedOnboarding = true;
      saveState();
      render();
    };
    document.getElementById('ob-continue').onclick = () => {
      if (onboardingSelected.size > 0) createStarters(onboardingSelected);
      state.hasCompletedOnboarding = true;
      saveState();
      playChime('complete');
      render();
    };
    document.getElementById('ob-demo').onclick = () => {
      seedDemoData();
      playChime('complete');
      render();
    };
  }

  function renderTopBar() {
    const bar = document.getElementById('top-bar');
    const isToday = selectedDayKey === toDayKey(new Date());
    let title = t(activeTab);
    if (activeTab === 'today' && !isToday) {
      const d = fromDayKey(selectedDayKey);
      title = d.toLocaleDateString(currentLang() === 'zh' ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric' });
    }

    bar.innerHTML = `
      <div class="top-bar-left">
        <h1 class="page-title">${esc(title)}</h1>
        ${activeTab === 'today' && !isToday ? `<button class="pill-link-btn" id="btn-back-today">${esc(t('backToday'))}</button>` : ''}
      </div>
      <div class="top-bar-actions">
        ${(activeTab === 'today' || activeTab === 'insights') ? `<button class="icon-circle-btn" id="btn-share-poster" aria-label="${esc(t('sharePoster'))}"><span style="width:18px;height:18px;display:inline-flex;">${ICONS.share}</span></button>` : ''}
        ${activeTab === 'today' ? `<button class="icon-circle-btn" id="btn-add-habit" aria-label="${esc(t('newHabit'))}"><span style="width:19px;height:19px;display:inline-flex;">${ICONS.plus}</span></button>` : ''}
      </div>
    `;

    const backBtn = document.getElementById('btn-back-today');
    if (backBtn) backBtn.onclick = () => { selectedDayKey = toDayKey(new Date()); render(); };
    const shareBtn = document.getElementById('btn-share-poster');
    if (shareBtn) shareBtn.onclick = () => openSharePosterSheet(activeTab === 'insights' ? 'heatmap' : 'today');
    const addBtn = document.getElementById('btn-add-habit');
    if (addBtn) addBtn.onclick = () => openHabitEditor(null);
  }

  function renderInstallBanner() {
    const el = document.getElementById('install-banner');
    if (isStandalonePWA() || state.installBannerDismissed || activeTab !== 'today') {
      el.classList.add('hidden');
      return;
    }
    el.classList.remove('hidden');
    el.innerHTML = `
      <img src="icons/icon-192.png" alt="DayPulse" />
      <div class="install-banner-text">
        <div class="install-banner-title">${esc(t('installTitle'))}</div>
        <div class="install-banner-sub">${esc(t('installBannerSub'))}</div>
      </div>
      <button class="install-banner-cta" id="banner-install-btn">${esc(t('installBtn'))}</button>
      <button class="install-banner-close" id="banner-dismiss-btn" aria-label="Close">${ICONS.x}</button>
    `;
    document.getElementById('banner-install-btn').onclick = () => openInstallGuide();
    document.getElementById('banner-dismiss-btn').onclick = () => {
      state.installBannerDismissed = true;
      saveState();
      el.classList.add('hidden');
    };
  }

  function renderTabBar() {
    const bar = document.getElementById('tab-bar');
    const items = [
      { id: 'today',    label: t('today'),    icon: ICONS.checkCircle },
      { id: 'focus',    label: t('focus'),    icon: ICONS.timer },
      { id: 'insights', label: t('insights'), icon: ICONS.chart },
      { id: 'settings', label: t('settings'), icon: ICONS.gear }
    ];
    bar.innerHTML = items.map(it => `
      <button class="tab-btn ${activeTab === it.id ? 'active' : ''}" data-tab="${it.id}">
        ${it.icon}
        <span>${esc(it.label)}</span>
      </button>
    `).join('');

    bar.querySelectorAll('[data-tab]').forEach(btn => {
      btn.onclick = () => {
        activeTab = btn.dataset.tab;
        haptic(6);
        render();
        window.scrollTo({ top: 0, behavior: 'instant' });
      };
    });
  }

  // -------------------------------------------------------------------------
  // Tab 1: Today
  // -------------------------------------------------------------------------
  function renderTodayTab(container) {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const selDate = fromDayKey(selectedDayKey);
    const activeHabits = state.habits.filter(h => !h.isArchived);
    const summary = dailySummary(selDate);
    const bestStreak = activeHabits.reduce((m, h) => Math.max(m, currentStreak(h, today)), 0);

    // 7-day strip
    const days = [];
    for (let i = 6; i >= 0; i--) days.push(addDays(todayStart, -i));
    const wdLabels = STRINGS[currentLang()].weekdaysShort;

    const ribbonHTML = `
      <div class="week-ribbon">
        ${days.map(day => {
          const key = toDayKey(day);
          const isSel = key === selectedDayKey;
          const isTd = key === toDayKey(todayStart);
          const ds = dailySummary(day);
          let dot = 'transparent';
          if (ds.scheduled > 0) {
            if (ds.ratio >= 1) dot = isSel ? '#fff' : '#10B981';
            else if (ds.completed > 0) dot = isSel ? 'rgba(255,255,255,0.75)' : 'var(--accent)';
            else dot = isSel ? 'rgba(255,255,255,0.3)' : 'var(--track)';
          }
          return `
            <button class="day-pill ${isSel ? 'selected' : ''} ${isTd ? 'today' : ''}" data-day="${key}">
              <span class="day-wd">${wdLabels[day.getDay()]}</span>
              <span class="day-num tabular">${day.getDate()}</span>
              <span class="day-dot" style="background:${dot};"></span>
            </button>
          `;
        }).join('')}
      </div>
    `;

    // Hero ring
    const r = 34, circ = 2 * Math.PI * r;
    const dashOffset = circ * (1 - summary.ratio);
    const headline = summary.scheduled === 0 ? t('readyFresh')
      : summary.ratio >= 1 ? t('allCompleted')
      : summary.ratio >= 0.5 ? t('greatMomentum')
      : summary.completed > 0 ? t('goodStart')
      : t('keepPulse');
    const formattedDate = selDate.toLocaleDateString(
      currentLang() === 'zh' ? 'zh-CN' : 'en-US',
      { month: 'short', day: 'numeric', weekday: 'long' }
    );

    const heroHTML = `
      <div class="card hero-card">
        <div class="ring-wrap">
          <svg viewBox="0 0 82 82" width="82" height="82">
            <defs>
              <linearGradient id="heroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="var(--accent)"/>
                <stop offset="100%" stop-color="var(--accent-2)"/>
              </linearGradient>
            </defs>
            <circle cx="41" cy="41" r="${r}" fill="none" stroke="var(--track)" stroke-width="9"/>
            <circle cx="41" cy="41" r="${r}" fill="none" stroke="url(#heroGrad)" stroke-width="9"
              stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}"
              transform="rotate(-90 41 41)" style="transition:stroke-dashoffset 0.4s ease;"/>
          </svg>
          <div class="ring-center">
            <span class="ring-pct tabular">${Math.round(summary.ratio * 100)}%</span>
            <span class="ring-frac tabular">${summary.completed}/${summary.scheduled}</span>
          </div>
        </div>
        <div class="hero-meta">
          <h2 class="hero-title">${esc(headline)}</h2>
          <p class="hero-date">${esc(formattedDate)}</p>
          <div class="hero-badges">
            <span class="stat-chip accent tabular">
              <span style="width:13px;height:13px;display:inline-flex;">${ICONS.timer}</span>
              ${esc(t('focusShort', { n: summary.focusMinutes }))}
            </span>
            ${bestStreak > 0 ? `
              <span class="stat-chip amber tabular">
                <span style="width:13px;height:13px;display:inline-flex;">${ICONS.flame}</span>
                ${esc(t('streakShort', { n: bestStreak }))}
              </span>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    // Empty state
    if (activeHabits.length === 0) {
      container.innerHTML = ribbonHTML + heroHTML + `
        <div class="card empty-card">
          <div style="width:46px;height:46px;color:var(--accent);">${ICONS.sun}</div>
          <div style="font-size:18px;font-weight:800;">${esc(t('emptyTitle'))}</div>
          <div style="font-size:13.5px;color:var(--muted);max-width:280px;line-height:1.5;">${esc(t('emptySub'))}</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:8px;">
            <button class="install-banner-cta" style="padding:10px 18px;font-size:13.5px;" id="empty-new">${esc(t('newHabit'))}</button>
            <button class="pill-link-btn" style="padding:10px 16px;font-size:13.5px;" id="empty-starters">${esc(t('addStarters'))}</button>
          </div>
        </div>
      `;
      bindDayRibbon(container);
      document.getElementById('empty-new').onclick = () => openHabitEditor(null);
      document.getElementById('empty-starters').onclick = () => {
        createStarters(new Set(['morning-reading','stay-hydrated','deep-work']));
        render();
      };
      return;
    }

    // Filter pills
    const filterHTML = `
      <div class="filter-row">
        ${['all','remaining','done'].map(f => `
          <button class="filter-chip ${todayFilter === f ? 'active' : ''}" data-filter="${f}">${esc(t(f))}</button>
        `).join('')}
      </div>
    `;

    const scheduled = activeHabits.filter(h => isScheduled(h, selDate));
    const filtered = scheduled.filter(h => {
      const done = isCompleted(h, selectedDayKey);
      if (todayFilter === 'remaining') return !done;
      if (todayFilter === 'done') return done;
      return true;
    });

    const slots = [
      { id: 'morning',   icon: ICONS.sunrise },
      { id: 'afternoon', icon: ICONS.sun },
      { id: 'evening',   icon: ICONS.moon },
      { id: 'anytime',   icon: ICONS.sparkles }
    ];

    let groupsHTML = '';
    if (filtered.length === 0) {
      groupsHTML = `
        <div class="card empty-card">
          <div style="width:40px;height:40px;color:var(--accent);">${ICONS.sparkles}</div>
          <div style="font-size:16px;font-weight:700;">${esc(todayFilter === 'remaining' ? t('filterEmptyPending') : t('filterEmptyDone'))}</div>
        </div>
      `;
    } else {
      for (const slot of slots) {
        const items = filtered.filter(h => (h.timeOfDay || 'anytime') === slot.id);
        if (items.length === 0) continue;
        const slotDone = items.filter(h => isCompleted(h, selectedDayKey)).length;
        groupsHTML += `
          <section class="habit-group">
            <div class="section-header">
              <span class="section-header-left">${slot.icon}<span>${esc(t(slot.id))}</span></span>
              <span class="tabular">${slotDone}/${items.length}</span>
            </div>
            ${items.map(h => renderHabitCardHTML(h, selDate)).join('')}
          </section>
        `;
      }
    }

    const quoteHTML = state.settings.showDailyQuote ? `
      <button class="quote-bar" id="daily-quote-btn" aria-label="Next Quote">
        <span class="quote-mark">“</span>
        <span style="flex:1;">${esc(getDailyQuote())}</span>
      </button>
    ` : '';

    container.innerHTML = ribbonHTML + heroHTML + quoteHTML + filterHTML + groupsHTML;
    bindDayRibbon(container);
    const qBtn = document.getElementById('daily-quote-btn');
    if (qBtn) qBtn.onclick = () => { quoteOffset++; haptic(6); render(); };
    container.querySelectorAll('[data-filter]').forEach(btn => {
      btn.onclick = () => { todayFilter = btn.dataset.filter; haptic(6); render(); };
    });
    container.querySelectorAll('[data-toggle]').forEach(btn => {
      btn.onclick = (e) => { e.stopPropagation(); toggleHabit(btn.dataset.toggle); };
    });
    container.querySelectorAll('[data-inc]').forEach(btn => {
      btn.onclick = (e) => { e.stopPropagation(); stepHabit(btn.dataset.inc, 1); };
    });
    container.querySelectorAll('[data-dec]').forEach(btn => {
      btn.onclick = (e) => { e.stopPropagation(); stepHabit(btn.dataset.dec, -1); };
    });
    container.querySelectorAll('[data-detail]').forEach(el => {
      el.onclick = () => openHabitDetail(el.dataset.detail);
    });
  }

  function bindDayRibbon(container) {
    container.querySelectorAll('[data-day]').forEach(btn => {
      btn.onclick = () => { selectedDayKey = btn.dataset.day; haptic(6); render(); };
    });
  }

  function renderHabitCardHTML(habit, selDate) {
    const val = logValue(habit, selectedDayKey);
    const target = effectiveTarget(habit);
    const done = val >= target;
    const prog = Math.min(100, Math.round((val / target) * 100));
    const streak = currentStreak(habit, new Date());
    const col = habit.colorHex || '#FF6B4A';
    const iconSvg = ICONS[habit.iconName] || ICONS.sparkles;

    let subtitleHTML = '';
    if (habit.goalType === 'checkOff') {
      let schedLabel = t(habit.timeOfDay || 'anytime');
      if (habit.scheduleType === 'weekdays') schedLabel = t('daysPerWeek', { n: (habit.scheduledWeekdays || []).length });
      else if (habit.scheduleType === 'weeklyTarget') schedLabel = t('weekProgress', { a: completedThisWeek(habit, selDate), b: habit.weeklyTargetDays || 5 });
      subtitleHTML = `<div class="habit-sub">${esc(schedLabel)}</div>`;
    } else {
      subtitleHTML = `
        <div class="habit-sub tabular" style="color:${done ? col : 'var(--muted)'};font-weight:600;">
          ${val} / ${target} ${esc(habitUnit(habit))}
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${prog}%;background:${col};"></div>
        </div>
      `;
    }

    const actionsHTML = habit.goalType === 'checkOff'
      ? `
        <button class="check-btn" data-toggle="${habit.id}"
          style="background:${done ? col : 'var(--track)'};color:${done ? '#fff' : col};"
          aria-label="Toggle">
          <span style="width:18px;height:18px;display:inline-flex;">${done ? ICONS.check : ICONS.plus}</span>
        </button>
      `
      : `
        ${val > 0 ? `<button class="step-btn minus" data-dec="${habit.id}" aria-label="Minus"><span style="width:14px;height:14px;display:inline-flex;">${ICONS.minus}</span></button>` : ''}
        <button class="step-btn" data-inc="${habit.id}"
          style="background:${done ? col : hexAlpha(col, 0.16)};color:${done ? '#fff' : col};"
          aria-label="Add">
          <span style="width:17px;height:17px;display:inline-flex;">${done ? ICONS.check : ICONS.plus}</span>
        </button>
      `;

    return `
      <div class="habit-card" style="border-color:${done ? hexAlpha(col, 0.30) : 'var(--card-border)'};">
        <div class="habit-icon" data-detail="${habit.id}" style="background:${hexAlpha(col, done ? 0.22 : 0.13)};color:${col};cursor:pointer;">
          ${iconSvg}
        </div>
        <div class="habit-body" data-detail="${habit.id}">
          <div class="habit-top">
            <span class="habit-title ${done ? 'done' : ''} ${done && habit.goalType === 'checkOff' ? 'strike' : ''}">${esc(habit.title)}</span>
            ${streak > 0 ? `
              <span class="streak-pill tabular" style="background:${hexAlpha(col, 0.14)};color:${col};">
                <span style="width:11px;height:11px;display:inline-flex;">${ICONS.flame}</span>${streak}
              </span>
            ` : ''}
          </div>
          ${subtitleHTML}
        </div>
        <div class="habit-actions">${actionsHTML}</div>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // Tab 2: Focus
  // -------------------------------------------------------------------------
  function renderFocusTab(container) {
    const modeColors = {
      focus:      { c1: 'var(--accent)', c2: 'var(--accent-2)', accent: 'var(--accent)' },
      shortBreak: { c1: '#10B981',       c2: '#34D399',         accent: '#10B981' },
      longBreak:  { c1: '#0EA5E9',       c2: '#38BDF8',         accent: '#0EA5E9' }
    };
    const mc = modeColors[timer.mode];
    const linked = state.habits.find(h => h.id === timer.linkedHabitId && !h.isArchived);
    const todayKey = toDayKey(new Date());
    const todaySessions = state.focusSessions.filter(s => s.dayKey === todayKey && s.mode === 'focus');
    const todayMins = focusMinutesOn(todayKey);

    const r = 104, circ = 2 * Math.PI * r;
    const prog = timer.status === 'idle' ? 0 : Math.min(1, Math.max(0, 1 - timer.remainingSec / timer.plannedSec));
    const dashOffset = circ * (1 - prog);

    let ticks = '';
    for (let i = 0; i < 36; i++) {
      const major = i % 3 === 0;
      const deg = i * 10;
      ticks += `<line x1="128" y1="${major ? 6 : 9}" x2="128" y2="${major ? 15 : 14}" stroke="currentColor" stroke-width="${major ? 2 : 1.2}" opacity="${major ? 0.18 : 0.08}" transform="rotate(${deg} 128 128)"/>`;
    }

    const modeLabel = timer.mode === 'focus' ? t('focus') : timer.mode === 'shortBreak' ? t('shortBreak') : t('longBreak');
    const caption = timer.status === 'idle' ? t('tapStart') : timer.status === 'running' ? t('runningHint') : t('pausedHint');
    const primaryLabel = timer.status === 'idle' ? t('startFocus') : timer.status === 'running' ? t('pause') : t('resume');

    container.innerHTML = `
      <div class="segmented-3">
        ${[
          { id: 'focus',      label: t('focus'),      icon: ICONS.flame },
          { id: 'shortBreak', label: t('shortBreak'), icon: ICONS.coffee },
          { id: 'longBreak',  label: t('longBreak'),  icon: ICONS.leaf }
        ].map(m => `
          <button class="seg-btn ${timer.mode === m.id ? 'active' : ''}" data-fmode="${m.id}"
            ${timer.status !== 'idle' && timer.mode !== m.id ? 'disabled' : ''}
            style="${timer.mode === m.id ? `background:${mc.accent};` : ''}">
            <span style="width:14px;height:14px;display:inline-flex;">${m.icon}</span>
            <span>${esc(m.label)}</span>
          </button>
        `).join('')}
      </div>

      <div class="link-habit-wrap">
        <button class="link-habit-pill ${linked ? 'linked' : ''}" id="btn-link-habit">
          <span style="width:16px;height:16px;display:inline-flex;color:${mc.accent};">${ICONS.link}</span>
          <span>${esc(linked ? t('linkedPrefix', { title: linked.title }) : t('linkHabit'))}</span>
        </button>
      </div>

      <div class="card timer-card">
        <div class="dial-box">
          <svg viewBox="0 0 256 256" width="256" height="256">
            <defs>
              <linearGradient id="focusGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="${mc.c1}"/>
                <stop offset="100%" stop-color="${mc.c2}"/>
              </linearGradient>
            </defs>
            ${ticks}
            <circle cx="128" cy="128" r="${r}" fill="none" stroke="${mc.accent}" opacity="0.14" stroke-width="14"/>
            <circle id="dial-progress-arc" cx="128" cy="128" r="${r}" fill="none" stroke="url(#focusGrad)" stroke-width="14"
              stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}"
              transform="rotate(-90 128 128)" style="transition:stroke-dashoffset 0.25s linear;"/>
          </svg>
          <div class="dial-center">
            <div class="dial-mode" style="color:${mc.accent};">${esc(modeLabel)}</div>
            <div class="dial-time tabular" id="dial-time-text">${formatCountdown(timer.remainingSec)}</div>
            <div class="dial-caption">${esc(caption)}</div>
          </div>
        </div>
      </div>

      ${timer.status === 'idle' && timer.mode === 'focus' ? `
        <div class="preset-grid">
          ${[15, 25, 45, 60].map(m => `
            <button class="preset-btn tabular ${timer.plannedSec === m * 60 ? 'active' : ''}" data-preset="${m}">
              ${m} ${esc(t('minUnit'))}
            </button>
          `).join('')}
        </div>
      ` : ''}

      <div class="focus-controls">
        ${timer.status !== 'idle' ? `
          <button class="secondary-round-btn" id="focus-reset-btn" aria-label="Reset">
            <span style="width:20px;height:20px;display:inline-flex;">${ICONS.reset}</span>
          </button>
        ` : ''}
        <button class="primary-cta" id="focus-primary-btn" style="background:linear-gradient(135deg,${mc.c1},${mc.c2});">
          <span style="width:18px;height:18px;display:inline-flex;">${timer.status === 'running' ? ICONS.pause : ICONS.play}</span>
          <span>${esc(primaryLabel)}</span>
        </button>
        ${timer.status !== 'idle' ? `
          <button class="secondary-round-btn finish ${timerElapsedSec() < 60 ? 'hidden' : ''}" id="focus-finish-btn" aria-label="Finish">
            <span style="width:22px;height:22px;display:inline-flex;">${ICONS.check}</span>
          </button>
        ` : ''}
      </div>

      <div class="card ambient-card">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <span style="font-size:13.5px;font-weight:700;display:inline-flex;align-items:center;gap:6px;">
            <span style="width:16px;height:16px;display:inline-flex;color:var(--accent);">${state.settings.ambientSound === 'off' ? ICONS.volumeOff : ICONS.volumeOn}</span>
            <span>${esc(t('ambientTitle'))}</span>
          </span>
        </div>
        <div class="ambient-grid">
          ${[
            { id: 'off',   label: t('ambientOff'),   icon: ICONS.volumeOff },
            { id: 'rain',  label: t('ambientRain'),  icon: ICONS.rain },
            { id: 'ocean', label: t('ambientOcean'), icon: ICONS.waves },
            { id: 'fire',  label: t('ambientFire'),  icon: ICONS.flame },
            { id: 'cafe',  label: t('ambientCafe'),  icon: ICONS.coffee }
          ].map(a => `
            <button class="ambient-btn ${state.settings.ambientSound === a.id ? 'active' : ''}" data-ambient="${a.id}">
              ${a.icon}
              <span>${esc(a.label)}</span>
            </button>
          `).join('')}
        </div>
        ${state.settings.ambientSound !== 'off' ? `
          <div class="volume-row">
            <span>${esc(t('ambientVolume'))}</span>
            <input type="range" id="ambient-vol-slider" class="volume-slider" min="0.05" max="1" step="0.05" value="${state.settings.ambientVolume}" />
            <span class="tabular" style="width:36px;text-align:right;font-weight:600;">${Math.round(state.settings.ambientVolume * 100)}%</span>
          </div>
        ` : ''}
        <button class="setting-row-btn" id="btn-toggle-mixer" style="margin-top:8px;padding:10px 4px 2px;border-top:1px solid var(--divider);">
          <span class="setting-left" style="font-size:13px;font-weight:700;">
            <span style="width:15px;height:15px;color:#F59E0B;">${ICONS.sliders}</span>
            <span>${esc(t('mixerToggle'))}</span>
            ${proBadgeHTML(hasProFeature('ambient_mixer'))}
          </span>
          <span style="width:16px;height:16px;color:var(--subtle);transform:rotate(${ambientMixerOpen ? '90deg' : '0deg'});transition:transform 0.2s;">${ICONS.chevronRight}</span>
        </button>
        ${ambientMixerOpen && hasProFeature('ambient_mixer') ? (() => {
          const mix = state.settings.ambientMix || { rain: 0.6, ocean: 0, fire: 0.35, cafe: 0 };
          const items = [
            { id: 'rain', label: t('ambientRain'), icon: ICONS.rain },
            { id: 'ocean', label: t('ambientOcean'), icon: ICONS.waves },
            { id: 'fire', label: t('ambientFire'), icon: ICONS.flame },
            { id: 'cafe', label: t('ambientCafe'), icon: ICONS.coffee }
          ];
          return `
            <div class="mixer-panel">
              ${items.map(it => {
                const v = Math.max(0, Math.min(1, Number(mix[it.id] || 0)));
                return `
                  <div class="mixer-row">
                    <span class="mixer-row-label">${it.icon}<span>${esc(it.label)}</span></span>
                    <input type="range" class="volume-slider" data-mix-track="${it.id}" min="0" max="1" step="0.05" value="${v}" />
                    <span class="tabular" data-mix-pct="${it.id}" style="width:36px;text-align:right;font-weight:600;">${Math.round(v * 100)}%</span>
                  </div>
                `;
              }).join('')}
              <div style="margin-top:4px;">
                <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--muted);">
                  <span>${esc(t('sleepTimer'))}</span>
                  <span id="sleep-remain-label" class="tabular" style="color:var(--accent);font-weight:700;">${sleepRemainSec > 0 ? esc(t('sleepRemaining', { t: formatSleepClock(sleepRemainSec) })) : ''}</span>
                </div>
                <div class="sleep-pills">
                  ${[0, 15, 30, 60, 90].map(m => `
                    <button class="filter-chip ${m === 0 && sleepRemainSec === 0 ? 'active' : ''}" style="padding:5px 10px;font-size:12px;" data-sleep-min="${m}">
                      ${m === 0 ? esc(t('sleepOff')) : `${m} ${esc(t('minUnit'))}`}
                    </button>
                  `).join('')}
                </div>
              </div>
            </div>
          `;
        })() : ''}
      </div>

      <div class="section-header" style="margin-top:6px;">
        <span class="section-header-left">${ICONS.timer}<span>${esc(t('todayFocus'))}</span></span>
        <span class="tabular">${esc(t('totalMins', { n: todayMins }))}</span>
      </div>

      ${todaySessions.length === 0 ? `
        <div class="card" style="display:flex;align-items:center;gap:12px;">
          <div style="width:26px;height:26px;color:var(--accent);flex-shrink:0;">${ICONS.sparkles}</div>
          <div>
            <div style="font-size:14.5px;font-weight:700;">${esc(t('noFocusToday'))}</div>
            <div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(t('noFocusSub'))}</div>
          </div>
        </div>
      ` : `
        <div class="card session-list">
          ${todaySessions.map(s => {
            const st = new Date(s.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const en = new Date(s.endedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const mins = Math.max(1, Math.round((s.actualSeconds || 0) / 60));
            return `
              <div class="session-row">
                <div class="kpi-icon" style="background:var(--accent-soft);color:var(--accent);width:36px;height:36px;">
                  <span style="width:18px;height:18px;display:inline-flex;">${ICONS.flame}</span>
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="font-size:14.5px;font-weight:700;">${esc(s.linkedHabitTitle || t('deepFocus'))}</div>
                  <div style="font-size:12px;color:var(--muted);" class="tabular">${st} – ${en}</div>
                </div>
                <div class="tabular" style="font-size:14px;font-weight:800;color:var(--accent);">${mins} ${esc(t('minUnit'))}</div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;

    container.querySelectorAll('[data-fmode]').forEach(btn => {
      btn.onclick = () => {
        if (timer.status !== 'idle') return;
        configureTimer(btn.dataset.fmode);
        haptic(8);
        render();
      };
    });
    container.querySelectorAll('[data-preset]').forEach(btn => {
      btn.onclick = () => {
        if (timer.status !== 'idle') return;
        configureTimer('focus', Number(btn.dataset.preset));
        haptic(8);
        render();
      };
    });
    document.getElementById('btn-link-habit').onclick = () => openLinkHabitSheet();
    document.getElementById('focus-primary-btn').onclick = () => {
      if (timer.status === 'running') pauseTimer();
      else startTimer();
    };
    const rBtn = document.getElementById('focus-reset-btn');
    if (rBtn) rBtn.onclick = () => resetTimer();
    const fBtn = document.getElementById('focus-finish-btn');
    if (fBtn) fBtn.onclick = () => finishTimerEarly();

    container.querySelectorAll('[data-ambient]').forEach(btn => {
      btn.onclick = () => {
        const mode = btn.dataset.ambient;
        state.settings.ambientSound = mode;
        saveState();
        haptic(8);
        if (window.DayPulseAmbient) {
          window.DayPulseAmbient.setVolume(state.settings.ambientVolume);
          if (mode === 'off') window.DayPulseAmbient.stop();
          else window.DayPulseAmbient.play(mode);
        }
        render();
      };
    });
    const volSlider = document.getElementById('ambient-vol-slider');
    if (volSlider) {
      volSlider.oninput = () => {
        state.settings.ambientVolume = Number(volSlider.value);
        if (window.DayPulseAmbient) window.DayPulseAmbient.setVolume(state.settings.ambientVolume);
        const pctEl = volSlider.nextElementSibling;
        if (pctEl) pctEl.textContent = `${Math.round(state.settings.ambientVolume * 100)}%`;
      };
      volSlider.onchange = () => saveState();
    }
    const mixerToggle = document.getElementById('btn-toggle-mixer');
    if (mixerToggle) {
      mixerToggle.onclick = () => {
        if (!hasProFeature('ambient_mixer')) {
          openProSheet('ambient_mixer');
          return;
        }
        ambientMixerOpen = !ambientMixerOpen;
        haptic(6);
        render();
      };
    }
    container.querySelectorAll('[data-mix-track]').forEach(slider => {
      slider.oninput = () => {
        const track = slider.dataset.mixTrack;
        if (!state.settings.ambientMix) state.settings.ambientMix = { rain: 0, ocean: 0, fire: 0, cafe: 0 };
        state.settings.ambientMix[track] = Number(slider.value);
        const pct = container.querySelector(`[data-mix-pct="${track}"]`);
        if (pct) pct.textContent = `${Math.round(Number(slider.value) * 100)}%`;
        const hasAny = Object.values(state.settings.ambientMix).some(v => Number(v) > 0.01);
        state.settings.ambientSound = hasAny ? 'mix' : 'off';
        if (window.DayPulseAmbient) {
          window.DayPulseAmbient.setVolume(state.settings.ambientVolume);
          window.DayPulseAmbient.setMix(state.settings.ambientMix);
        }
      };
      slider.onchange = () => saveState();
    });
    container.querySelectorAll('[data-sleep-min]').forEach(btn => {
      btn.onclick = () => {
        const mins = Number(btn.dataset.sleepMin);
        if (!window.DayPulseAmbient) return;
        if (mins === 0) {
          window.DayPulseAmbient.cancelSleepTimer();
          sleepRemainSec = 0;
          render();
          return;
        }
        if (!window.DayPulseAmbient.isActive()) {
          const mix = state.settings.ambientMix || { rain: 0.6, ocean: 0, fire: 0.35, cafe: 0 };
          state.settings.ambientSound = 'mix';
          window.DayPulseAmbient.setVolume(state.settings.ambientVolume);
          window.DayPulseAmbient.setMix(mix);
          saveState();
        }
        sleepRemainSec = mins * 60;
        window.DayPulseAmbient.setSleepTimer(mins, (rem, done) => {
          sleepRemainSec = rem;
          const lbl = document.getElementById('sleep-remain-label');
          if (lbl) lbl.textContent = done ? '' : t('sleepRemaining', { t: formatSleepClock(rem) });
          if (done) {
            state.settings.ambientSound = 'off';
            saveState();
            showToast(t('sleepDone'));
            render();
          }
        });
        haptic(8);
        render();
      };
    });
  }

  // -------------------------------------------------------------------------
  // Tab 3: Insights
  // -------------------------------------------------------------------------
  function renderInsightsTab(container) {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const activeHabits = state.habits.filter(h => !h.isArchived);

    const trend14 = [];
    for (let i = 13; i >= 0; i--) trend14.push(dailySummary(addDays(todayStart, -i)));
    const trend7 = trend14.slice(-7);

    const wSched = trend7.reduce((s, d) => s + d.scheduled, 0);
    const wDone = trend7.reduce((s, d) => s + d.completed, 0);
    const weeklyPct = wSched > 0 ? Math.round((wDone / wSched) * 100) : 0;
    const weeklyFocus = trend7.reduce((s, d) => s + d.focusMinutes, 0);
    const bestStreak = activeHabits.reduce((m, h) => Math.max(m, longestStreak(h, today)), 0);
    const totalCheckins = activeHabits.reduce((s, h) => s + completedDaySet(h).size, 0);

    const heatCells = buildHeatmap(15);
    const ranked = activeHabits
      .map(h => ({ habit: h, rate: completionRate(h, 30, today), streak: currentStreak(h, today) }))
      .sort((a, b) => b.rate - a.rate);

    container.innerHTML = `
      <div class="kpi-grid">
        ${kpiCardHTML(t('rate7d'), `${weeklyPct}%`, t('rate7dSub'), ICONS.chart, 'var(--accent)', 'var(--accent-soft)')}
        ${kpiCardHTML(t('bestStreak'), t('daysSuffix', { n: bestStreak }), t('bestStreakSub'), ICONS.flame, '#F59E0B', 'rgba(245,158,11,0.14)')}
        ${kpiCardHTML(t('weeklyFocus'), formatDuration(weeklyFocus), t('weeklyFocusSub'), ICONS.timer, '#5856D6', 'rgba(88,86,214,0.14)')}
        ${kpiCardHTML(t('totalCheckins'), String(totalCheckins), t('totalCheckinsSub'), ICONS.checkCircle, '#10B981', 'rgba(16,185,129,0.14)')}
      </div>

      <div class="card">
        <div class="chart-header">
          <div class="chart-title"><span style="width:16px;height:16px;display:inline-flex;">${ICONS.grid}</span>${esc(t('activityHeatmap'))}</div>
          <span style="font-size:12px;color:var(--muted);font-weight:600;">${esc(t('weeks15'))}</span>
        </div>
        ${renderHeatmapHTML(heatCells, THEMES[state.settings.accent].hex, 'global')}
      </div>

      <div class="card">
        <div class="chart-header">
          <div class="chart-title"><span style="width:16px;height:16px;display:inline-flex;">${ICONS.chart}</span>${esc(t('trend14d'))}</div>
          <span class="tabular" style="font-size:12.5px;font-weight:700;color:var(--accent);">${esc(t('avgSuffix', { n: weeklyPct }))}</span>
        </div>
        ${renderBarChartSVG(trend14.map(d => ({
          label: `${d.date.getMonth() + 1}/${d.date.getDate()}`,
          value: Math.round(d.ratio * 100)
        })), 100, '%', 'var(--accent)', 'var(--accent-2)', 3)}
      </div>

      <div class="card">
        <div class="chart-header">
          <div class="chart-title"><span style="width:16px;height:16px;display:inline-flex;">${ICONS.timer}</span>${esc(t('focus7d'))}</div>
          <span class="tabular" style="font-size:12.5px;font-weight:700;color:#5856D6;">${esc(formatDuration(weeklyFocus))}</span>
        </div>
        ${renderBarChartSVG(trend7.map(d => ({
          label: STRINGS[currentLang()].weekdaysShort[d.date.getDay()],
          value: d.focusMinutes
        })), Math.max(30, ...trend7.map(d => d.focusMinutes)), 'm', '#5856D6', '#818CF8', 1)}
      </div>

      <div class="card">
        <div class="chart-header">
          <div class="chart-title"><span style="width:16px;height:16px;display:inline-flex;">${ICONS.trophy}</span>${esc(t('consistency30d'))}</div>
        </div>
        ${ranked.length === 0
          ? `<div style="font-size:13px;color:var(--muted);">${esc(t('emptySub'))}</div>`
          : ranked.map(({ habit, rate, streak }) => {
              const pct = Math.round(rate * 100);
              return `
                <div class="rank-item" data-detail="${habit.id}" style="cursor:pointer;">
                  <div class="rank-top">
                    <div class="rank-icon" style="background:${hexAlpha(habit.colorHex, 0.14)};color:${habit.colorHex};">
                      <span style="width:15px;height:15px;display:inline-flex;">${ICONS[habit.iconName] || ICONS.sparkles}</span>
                    </div>
                    <span style="flex:1;font-size:14.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(habit.title)}</span>
                    ${streak > 0 ? `<span class="streak-pill tabular" style="background:${hexAlpha(habit.colorHex, 0.14)};color:${habit.colorHex};">${streak}d</span>` : ''}
                    <span class="tabular" style="font-size:14px;font-weight:800;width:42px;text-align:right;">${pct}%</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${pct}%;background:${habit.colorHex};"></div>
                  </div>
                </div>
              `;
            }).join('')
        }
      </div>
    `;

    const hScroll = container.querySelector('.heatmap-scroll');
    if (hScroll) hScroll.scrollLeft = hScroll.scrollWidth;

    bindHeatmapClicks(container, heatCells);
    container.querySelectorAll('[data-detail]').forEach(el => {
      el.onclick = () => openHabitDetail(el.dataset.detail);
    });
  }

  function kpiCardHTML(title, val, sub, iconSvg, tint, bg) {
    return `
      <div class="card kpi-card">
        <div class="kpi-icon" style="background:${bg};color:${tint};">
          <span style="width:17px;height:17px;display:inline-flex;">${iconSvg}</span>
        </div>
        <div>
          <div class="kpi-val tabular">${esc(val)}</div>
          <div class="kpi-title">${esc(title)}</div>
          <div class="kpi-sub">${esc(sub)}</div>
        </div>
      </div>
    `;
  }

  function heatColor(intensity, hex, isFuture) {
    if (isFuture) return 'rgba(128,128,128,0.06)';
    if (intensity <= 0.001) return 'var(--track)';
    if (intensity < 0.35) return hexAlpha(hex, 0.30);
    if (intensity < 0.70) return hexAlpha(hex, 0.55);
    if (intensity < 0.99) return hexAlpha(hex, 0.80);
    return hex;
  }

  function renderHeatmapHTML(cells, hex, idPrefix) {
    const cols = [];
    for (let i = 0; i < cells.length; i += 7) cols.push(cells.slice(i, i + 7));
    const selCell = cells.find(c => c.dayKey === selectedHeatmapKey);
    const infoText = selCell
      ? `${selCell.dayKey} · ${selCell.completed}/${selCell.scheduled}${selCell.focusMinutes ? ` · ${selCell.focusMinutes}m` : ''}`
      : t('tapSquare');

    return `
      <div class="heatmap-scroll">
        <div class="heatmap-cols">
          ${cols.map(col => `
            <div class="heatmap-col">
              ${col.map(c => `
                <button class="heat-cell ${selectedHeatmapKey === c.dayKey ? 'selected' : ''}"
                  data-hcell="${c.dayKey}" ${c.isFuture ? 'disabled' : ''}
                  style="background:${heatColor(c.intensity, hex, c.isFuture)};"
                  aria-label="${c.dayKey}"></button>
              `).join('')}
            </div>
          `).join('')}
        </div>
      </div>
      <div class="heatmap-footer">
        <span id="heat-info-${idPrefix}" class="tabular">${esc(infoText)}</span>
        <span class="legend">
          <span>${esc(t('less'))}</span>
          ${[0, 0.25, 0.55, 0.8, 1].map(lv => `<span class="legend-sq" style="background:${heatColor(lv, hex, false)};"></span>`).join('')}
          <span>${esc(t('more'))}</span>
        </span>
      </div>
    `;
  }

  function bindHeatmapClicks(root, cells) {
    root.querySelectorAll('[data-hcell]').forEach(btn => {
      btn.onclick = () => {
        const key = btn.dataset.hcell;
        selectedHeatmapKey = selectedHeatmapKey === key ? null : key;
        haptic(6);
        const cell = cells.find(c => c.dayKey === selectedHeatmapKey);
        const info = root.querySelector('[id^="heat-info-"]');
        if (info) {
          info.textContent = cell
            ? `${cell.dayKey} · ${cell.completed}/${cell.scheduled}${cell.focusMinutes ? ` · ${cell.focusMinutes}m` : ''}`
            : t('tapSquare');
        }
        root.querySelectorAll('[data-hcell]').forEach(b => b.classList.toggle('selected', b.dataset.hcell === selectedHeatmapKey));
      };
    });
  }

  function renderBarChartSVG(points, maxVal, suffix, c1, c2, labelStride) {
    const svgW = 360, svgH = 160, padL = 34, padR = 8, padT = 12, padB = 26;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;
    const gap = points.length > 10 ? 6 : 14;
    const barW = Math.max(8, (plotW - gap * (points.length - 1)) / points.length);
    const gid = `bg_${Math.random().toString(36).slice(2, 8)}`;

    const gridLines = [0, 0.5, 1].map(frac => {
      const y = padT + plotH * (1 - frac);
      const val = Math.round(maxVal * frac);
      return `
        <line x1="${padL}" y1="${y}" x2="${svgW - padR}" y2="${y}" stroke="currentColor" opacity="0.1" stroke-dasharray="3 3"/>
        <text x="${padL - 6}" y="${y + 3}" text-anchor="end" font-size="9.5" fill="currentColor" opacity="0.45">${val}${suffix}</text>
      `;
    }).join('');

    const bars = points.map((p, i) => {
      const x = padL + i * (barW + gap);
      const h = Math.max(p.value > 0 ? 4 : 0, (p.value / maxVal) * plotH);
      const y = padT + plotH - h;
      const showLabel = i % labelStride === 0 || i === points.length - 1;
      return `
        <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="${Math.min(6, barW / 2)}" fill="url(#${gid})"/>
        ${showLabel ? `<text x="${x + barW / 2}" y="${svgH - 6}" text-anchor="middle" font-size="9.5" fill="currentColor" opacity="0.5">${esc(p.label)}</text>` : ''}
      `;
    }).join('');

    return `
      <svg class="chart-svg" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="none">
        <defs>
          <linearGradient id="${gid}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="${c1}"/>
            <stop offset="100%" stop-color="${c2}"/>
          </linearGradient>
        </defs>
        ${gridLines}
        ${bars}
      </svg>
    `;
  }

  // -------------------------------------------------------------------------
  // Tab 4: Settings
  // -------------------------------------------------------------------------
  function backupStatus() {
    const zh = currentLang() === 'zh';
    const days = state.lastExport ? Math.floor((Date.now() - state.lastExport) / 86400000) : null;
    const label = days === null ? (zh ? '尚未导出' : 'No export yet')
      : new Date(state.lastExport).toLocaleDateString(zh ? 'zh-CN' : 'en-US');
    const due = (days === null || days >= 7) && (state.habits.length || state.focusSessions.length);
    return `<div class="backup-status"><strong>${zh ? '上次导出' : 'Last export'} · ${label}</strong>
      <div>${zh ? '记录只保存在此浏览器。清理网站数据或换机前，请保存 JSON 文件。' : 'Records stay in this browser. Save a JSON file before clearing data or switching devices.'}</div>
      ${due ? `<b>${zh ? '建议每周备份一次' : 'A weekly backup is recommended'}</b>` : ''}</div>`;
  }

  function renderSettingsTab(container) {
    const s = state.settings;
    const proUnlocked = isProActive();
    container.innerHTML = `
      <button class="pro-hero-card" id="btn-open-pro">
        <div class="habit-icon" style="background:linear-gradient(135deg,#F59E0B,var(--accent));color:#fff;width:48px;height:48px;">
          ${proUnlocked ? ICONS.checkCircle : ICONS.crown}
        </div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:16px;font-weight:800;margin-bottom:3px;display:flex;align-items:center;gap:6px;">
            <span>${esc(proUnlocked ? t('proActiveTitle') : t('proHeroTitle'))}</span>
            ${proBadgeHTML(proUnlocked)}
          </div>
          <div style="font-size:12.5px;color:var(--muted);line-height:1.4;">${esc(proUnlocked ? t('proActiveSub') : t('proHeroSub'))}</div>
        </div>
        <span style="width:18px;height:18px;color:#F59E0B;flex-shrink:0;">${ICONS.chevronRight}</span>
      </button>

      <button class="support-hero-card" id="btn-support-author">
        <div class="habit-icon" style="background:linear-gradient(135deg,var(--accent),var(--accent-2));color:#fff;width:48px;height:48px;">
          ${ICONS.coffee}
        </div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:16px;font-weight:800;margin-bottom:3px;">${esc(t('supportHeroTitle'))}</div>
          <div style="font-size:12.5px;color:var(--muted);line-height:1.4;">${esc(t('supportHeroSub'))}</div>
        </div>
        <span style="width:18px;height:18px;color:var(--accent);flex-shrink:0;">${ICONS.chevronRight}</span>
      </button>

      <div class="settings-group">
        <div class="settings-label">${esc(t('personalization'))}</div>
        <div class="card settings-card">
          <div class="setting-row" style="gap:10px;">
            <span style="flex-shrink:0;">${esc(t('customAppNameLabel'))}</span>
            <input id="set-app-name" class="field-input" style="max-width:190px;padding:7px 10px;font-size:14px;" placeholder="${esc(t('customAppNamePh'))}" value="${esc(s.customAppName || '')}" />
          </div>
          <div class="setting-row" style="gap:10px;">
            <span style="flex-shrink:0;">${esc(t('displayNameLabel'))}</span>
            <input id="set-display-name" class="field-input" style="max-width:190px;padding:7px 10px;font-size:14px;" placeholder="${esc(t('displayNamePh'))}" value="${esc(s.displayName || '')}" />
          </div>
          <div class="setting-row">
            <span>${esc(t('showDailyQuote'))}</span>
            <button class="switch ${s.showDailyQuote ? 'on' : ''}" data-switch="showDailyQuote" aria-label="Quote"></button>
          </div>
          <button class="setting-row-btn" id="btn-settings-poster">
            <span class="setting-left"><span style="width:18px;height:18px;color:var(--accent);">${ICONS.share}</span>${esc(t('sharePoster'))}</span>
            <span style="width:16px;height:16px;color:var(--subtle);">${ICONS.chevronRight}</span>
          </button>
        </div>
      </div>

      <div class="settings-group">
        <div class="settings-label">${esc(t('appearance'))}</div>
        <div class="card settings-card">
          <div class="setting-row">
            <span>${esc(t('language'))}</span>
            <div style="display:flex;gap:6px;">
              ${[['auto', t('langAuto')], ['zh', '中文'], ['en', 'EN']].map(([id, label]) => `
                <button class="filter-chip ${s.lang === id ? 'active' : ''}" style="padding:5px 11px;" data-lang="${id}">${label}</button>
              `).join('')}
            </div>
          </div>
          <div class="setting-row">
            <span>${esc(t('themeMode'))}</span>
            <div style="display:flex;gap:6px;">
              ${[['system', t('sysMode')], ['light', t('lightMode')], ['dark', t('darkMode')]].map(([id, label]) => `
                <button class="filter-chip ${s.themeMode === id ? 'active' : ''}" style="padding:5px 10px;" data-tmode="${id}">${label}</button>
              `).join('')}
            </div>
          </div>
          <div class="setting-row" style="flex-direction:column;align-items:flex-start;gap:10px;">
            <span>${esc(t('accentColor'))}</span>
            <div class="swatches">
              ${Object.entries(THEMES).map(([id, th]) => `
                <button class="swatch" data-accent="${id}" style="background:linear-gradient(135deg,${th.hex},${th.hex2});" aria-label="${id}">
                  ${s.accent === id ? `<span style="width:15px;height:15px;display:inline-flex;">${ICONS.check}</span>` : ''}
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="settings-group">
        <div class="settings-label">${esc(t('focusPrefs'))}</div>
        <div class="card settings-card">
          ${stepperRowHTML('focusMinutes', t('focusDur'), s.focusMinutes)}
          ${stepperRowHTML('shortBreakMinutes', t('shortDur'), s.shortBreakMinutes)}
          ${stepperRowHTML('longBreakMinutes', t('longDur'), s.longBreakMinutes)}
          <div class="setting-row">
            <span>${esc(t('autoLog'))}</span>
            <button class="switch ${s.autoLogLinkedHabit ? 'on' : ''}" data-switch="autoLogLinkedHabit" aria-label="Auto log"></button>
          </div>
          <div class="setting-row">
            <span>${esc(t('soundOn'))}</span>
            <button class="switch ${s.soundEnabled ? 'on' : ''}" data-switch="soundEnabled" aria-label="Sound"></button>
          </div>
          <div class="setting-row">
            <span>${esc(t('ambientAuto'))}</span>
            <button class="switch ${s.ambientAutoPlay ? 'on' : ''}" data-switch="ambientAutoPlay" aria-label="Ambient Auto"></button>
          </div>
        </div>
      </div>

      <div class="settings-group">
        <div class="settings-label">${esc(t('dataBackup'))}</div>
        ${backupStatus()}
        <div class="card settings-card">
          <button class="setting-row-btn" id="btn-install-app">
            <span class="setting-left"><span style="width:18px;height:18px;color:var(--accent);">${ICONS.phone}</span>${esc(t('installTitle'))}</span>
            <span style="width:16px;height:16px;color:var(--subtle);">${ICONS.chevronRight}</span>
          </button>
          <button class="setting-row-btn" id="btn-export-json">
            <span class="setting-left"><span style="width:18px;height:18px;color:var(--accent);">${ICONS.upload}</span>${esc(t('exportJSON'))}</span>
          </button>
          <button class="setting-row-btn" id="btn-import-json">
            <span class="setting-left"><span style="width:18px;height:18px;color:#5856D6;">${ICONS.download}</span>${esc(t('importJSON'))}</span>
          </button>
          <button class="setting-row-btn" id="btn-export-csv">
            <span class="setting-left"><span style="width:18px;height:18px;color:#10B981;">${ICONS.grid}</span>${esc(t('exportCSV'))}</span>
          </button>
        </div>
      </div>

      <div class="settings-group">
        <div class="settings-label">${esc(t('manageData'))}</div>
        <div class="card settings-card">
          <button class="setting-row-btn" id="btn-load-demo">
            <span class="setting-left"><span style="width:18px;height:18px;color:#F59E0B;">${ICONS.sparkles}</span>${preview ? (currentLang() === 'zh' ? '退出演示' : 'Exit demo') : esc(t('loadDemo'))}</span>
          </button>
          <button class="setting-row-btn danger" id="btn-erase-all">
            <span class="setting-left"><span style="width:18px;height:18px;">${ICONS.trash}</span>${esc(t('eraseAll'))}</span>
          </button>
        </div>
      </div>

      <div class="settings-group">
        <div class="settings-label">${esc(t('about'))}</div>
        <div class="card settings-card">
          <a class="setting-row-btn" href="pricing.html" target="_blank" rel="noopener" style="text-decoration:none;color:inherit;">
            <span class="setting-left"><span style="width:18px;height:18px;color:#F59E0B;">${ICONS.crown}</span>${esc(t('pricingLink'))}</span>
            <span style="width:16px;height:16px;color:var(--subtle);">${ICONS.chevronRight}</span>
          </a>
          <a class="setting-row-btn" href="terms.html" target="_blank" rel="noopener" style="text-decoration:none;color:inherit;">
            <span class="setting-left"><span style="width:18px;height:18px;color:var(--muted);">${ICONS.book}</span>${esc(t('termsLink'))}</span>
            <span style="width:16px;height:16px;color:var(--subtle);">${ICONS.chevronRight}</span>
          </a>
          <button class="setting-row-btn" id="btn-privacy-sheet">
            <span class="setting-left"><span style="width:18px;height:18px;color:#10B981;">${ICONS.shield}</span>${esc(t('privacyPolicy'))}</span>
            <span style="width:16px;height:16px;color:var(--subtle);">${ICONS.chevronRight}</span>
          </button>
          <a class="setting-row-btn" href="https://ros-studio-dev.github.io/daypulse-support/support.html" target="_blank" rel="noopener" style="text-decoration:none;color:inherit;">
            <span class="setting-left"><span style="width:18px;height:18px;color:var(--accent);">${ICONS.link}</span>${esc(t('onlineSupport'))}</span>
            <span style="width:16px;height:16px;color:var(--subtle);">${ICONS.chevronRight}</span>
          </a>
          <div class="setting-row">
            <span>DayPulse PWA</span>
            <span class="tabular" style="color:var(--muted);font-size:13.5px;">v1.3.5 (${proUnlocked ? 'Pro' : 'Free'})</span>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-open-pro').onclick = () => openProSheet();
    document.getElementById('btn-support-author').onclick = () => openSupportAuthorSheet();
    document.getElementById('btn-settings-poster').onclick = () => openSharePosterSheet('today');
    const appNameInput = document.getElementById('set-app-name');
    if (appNameInput) {
      appNameInput.onchange = () => {
        state.settings.customAppName = appNameInput.value.trim();
        saveState();
        applyTheme();
      };
    }
    const dispNameInput = document.getElementById('set-display-name');
    if (dispNameInput) {
      dispNameInput.onchange = () => {
        state.settings.displayName = dispNameInput.value.trim();
        saveState();
      };
    }

    container.querySelectorAll('[data-lang]').forEach(b => {
      b.onclick = () => { state.settings.lang = b.dataset.lang; saveState(); render(); };
    });
    container.querySelectorAll('[data-tmode]').forEach(b => {
      b.onclick = () => { state.settings.themeMode = b.dataset.tmode; saveState(); render(); };
    });
    container.querySelectorAll('[data-accent]').forEach(b => {
      b.onclick = () => { state.settings.accent = b.dataset.accent; saveState(); haptic(8); render(); };
    });
    container.querySelectorAll('[data-step-key]').forEach(b => {
      b.onclick = () => {
        const key = b.dataset.stepKey;
        const delta = Number(b.dataset.delta);
        const min = key === 'shortBreakMinutes' ? 1 : 5;
        const max = key === 'focusMinutes' ? 120 : 45;
        state.settings[key] = Math.min(max, Math.max(min, state.settings[key] + delta));
        if (timer.status === 'idle') configureTimer(timer.mode);
        saveState();
        render();
      };
    });
    container.querySelectorAll('[data-switch]').forEach(b => {
      b.onclick = () => {
        const key = b.dataset.switch;
        state.settings[key] = !state.settings[key];
        saveState();
        haptic(8);
        render();
      };
    });
    document.getElementById('btn-install-app').onclick = () => openInstallGuide();
    document.getElementById('btn-export-json').onclick = () => exportJSON();
    document.getElementById('btn-import-json').onclick = () => document.getElementById('json-import-input').click();
    document.getElementById('btn-export-csv').onclick = () => exportCSV();
    document.getElementById('btn-load-demo').onclick = () => {
      location.assign(preview ? location.pathname : '?demo=1&lang=' + currentLang());
    };
    document.getElementById('btn-erase-all').onclick = () => {
      if (confirm(t('confirmErase'))) {
        configureTimer('focus');
        timer.linkedHabitId = null;
        window.DayPulseAmbient?.stop();
        state.lastExport = null;
        state.habits = [];
        state.focusSessions = [];
        saveState();
        render();
      }
    };
    document.getElementById('btn-privacy-sheet').onclick = () => openPrivacySheet();
  }

  function stepperRowHTML(key, label, value) {
    const step = key === 'shortBreakMinutes' ? 1 : 5;
    return `
      <div class="setting-row">
        <span>${esc(label)}</span>
        <div class="stepper">
          <span class="stepper-val tabular">${value} ${esc(t('minUnit'))}</span>
          <div class="stepper-btns">
            <button data-step-key="${key}" data-delta="${-step}">−</button>
            <button data-step-key="${key}" data-delta="${step}">+</button>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // Modal Sheets: Editor, Detail, Link Habit, Install Guide, Privacy
  // =========================================================================
  function openSheet(title, rightActionHTML, bodyHTML, onMount) {
    const backdrop = document.getElementById('modal-backdrop');
    const sheet = document.getElementById('modal-sheet');
    backdrop.classList.remove('hidden');
    sheet.classList.remove('hidden');
    sheet.innerHTML = `
      <div class="sheet-header">
        <button class="pill-link-btn" style="background:none;color:var(--muted);padding:4px 0;" id="sheet-close-btn">${esc(t('cancel'))}</button>
        <div class="sheet-title">${esc(title)}</div>
        <div>${rightActionHTML}</div>
      </div>
      <div class="sheet-body">${bodyHTML}</div>
    `;
    backdrop.onclick = closeSheet;
    document.getElementById('sheet-close-btn').onclick = closeSheet;
    if (onMount) onMount(sheet);
  }

  function closeSheet() {
    if (payPollTimer) {
      clearInterval(payPollTimer);
      payPollTimer = null;
    }
    document.getElementById('modal-backdrop').classList.add('hidden');
    document.getElementById('modal-sheet').classList.add('hidden');
  }

  function openHabitEditor(existing) {
    const draft = existing ? {
      title: existing.title,
      notes: existing.notes || '',
      iconName: existing.iconName || 'book',
      colorHex: existing.colorHex || '#FF6B4A',
      timeOfDay: existing.timeOfDay || 'morning',
      goalType: existing.goalType || 'checkOff',
      targetValue: existing.targetValue || 1,
      unitLabel: existing.unitLabel || '',
      scheduleType: existing.scheduleType || 'daily',
      scheduledWeekdays: new Set(existing.scheduledWeekdays || [1,2,3,4,5,6,7]),
      weeklyTargetDays: existing.weeklyTargetDays || 5
    } : {
      title: '',
      notes: '',
      iconName: 'book',
      colorHex: PALETTE[0],
      timeOfDay: 'morning',
      goalType: 'checkOff',
      targetValue: 1,
      unitLabel: '',
      scheduleType: 'daily',
      scheduledWeekdays: new Set([1,2,3,4,5,6,7]),
      weeklyTargetDays: 5
    };

    const renderForm = () => {
      const wds = STRINGS[currentLang()].weekdaysShort;
      const body = `
        <div class="card" style="display:flex;flex-direction:column;gap:10px;">
          <input id="ed-title" class="field-input" placeholder="${esc(t('habitNamePh'))}" value="${esc(draft.title)}" />
          <textarea id="ed-notes" class="field-textarea" rows="2" placeholder="${esc(t('notesPh'))}">${esc(draft.notes)}</textarea>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <span style="font-size:14px;font-weight:600;">${esc(t('timeOfDay'))}</span>
            <select id="ed-slot" class="field-select" style="width:auto;">
              ${['morning','afternoon','evening','anytime'].map(s => `<option value="${s}" ${draft.timeOfDay === s ? 'selected' : ''}>${esc(t(s))}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:12px;">
          <div style="font-size:13px;font-weight:700;color:var(--muted);">${esc(t('goalStyle'))}</div>
          <div class="segmented-3">
            ${[['checkOff', t('checkOff')], ['count', t('countGoal')], ['minutes', t('minGoal')]].map(([id, lbl]) => `
              <button type="button" class="seg-btn ${draft.goalType === id ? 'active' : ''}" data-ed-goal="${id}"
                style="${draft.goalType === id ? `background:${draft.colorHex};` : ''}">${esc(lbl)}</button>
            `).join('')}
          </div>
          ${draft.goalType !== 'checkOff' ? `
            <div style="display:flex;gap:10px;">
              <input id="ed-target" type="number" min="1" max="300" class="field-input tabular" value="${draft.targetValue}" style="width:110px;" />
              <input id="ed-unit" class="field-input" placeholder="${esc(t('unitPh'))}" value="${esc(draft.unitLabel)}" />
            </div>
          ` : ''}
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:12px;">
          <div style="font-size:13px;font-weight:700;color:var(--muted);">${esc(t('frequency'))}</div>
          <div class="segmented-3">
            ${[['daily', t('everyDay')], ['weekdays', t('specificDays')], ['weeklyTarget', t('weeklyTarget')]].map(([id, lbl]) => `
              <button type="button" class="seg-btn ${draft.scheduleType === id ? 'active' : ''}" data-ed-sched="${id}"
                style="${draft.scheduleType === id ? `background:${draft.colorHex};` : ''}">${esc(lbl)}</button>
            `).join('')}
          </div>
          ${draft.scheduleType === 'weekdays' ? `
            <div class="weekday-grid">
              ${[1,2,3,4,5,6,7].map(wd => `
                <button type="button" class="wd-btn ${draft.scheduledWeekdays.has(wd) ? 'active' : ''}" data-ed-wd="${wd}"
                  style="${draft.scheduledWeekdays.has(wd) ? `background:${draft.colorHex};` : ''}">${wds[wd - 1]}</button>
              `).join('')}
            </div>
          ` : ''}
          ${draft.scheduleType === 'weeklyTarget' ? `
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:14px;">${esc(t('daysPerWeekLabel'))}</span>
              <input id="ed-weekly" type="number" min="1" max="7" class="field-input tabular" value="${draft.weeklyTargetDays}" style="width:86px;text-align:center;" />
            </div>
          ` : ''}
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:12px;">
          <div style="font-size:13px;font-weight:700;color:var(--muted);">${esc(t('colorIcon'))}</div>
          <div class="swatches">
            ${PALETTE.map(hex => `
              <button type="button" class="swatch" data-ed-color="${hex}" style="background:${hex};">
                ${draft.colorHex === hex ? `<span style="width:14px;height:14px;display:inline-flex;">${ICONS.check}</span>` : ''}
              </button>
            `).join('')}
          </div>
          <div class="icon-grid">
            ${HABIT_ICON_KEYS.map(ic => `
              <button type="button" class="icon-pick-btn ${draft.iconName === ic ? 'active' : ''}" data-ed-icon="${ic}"
                style="${draft.iconName === ic ? `background:${draft.colorHex};` : ''}">
                <span style="width:20px;height:20px;display:inline-flex;">${ICONS[ic]}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;

      openSheet(
        existing ? t('editHabit') : t('newHabit'),
        `<button class="pill-link-btn" id="ed-save-btn">${esc(t('save'))}</button>`,
        body,
        (sheet) => {
          const syncInputs = () => {
            const titleEl = sheet.querySelector('#ed-title');
            const notesEl = sheet.querySelector('#ed-notes');
            const slotEl = sheet.querySelector('#ed-slot');
            const targetEl = sheet.querySelector('#ed-target');
            const unitEl = sheet.querySelector('#ed-unit');
            const weeklyEl = sheet.querySelector('#ed-weekly');
            if (titleEl) draft.title = titleEl.value;
            if (notesEl) draft.notes = notesEl.value;
            if (slotEl) draft.timeOfDay = slotEl.value;
            if (targetEl) draft.targetValue = Math.max(1, Number(targetEl.value) || 1);
            if (unitEl) draft.unitLabel = unitEl.value;
            if (weeklyEl) draft.weeklyTargetDays = Math.min(7, Math.max(1, Number(weeklyEl.value) || 5));
          };

          sheet.querySelectorAll('[data-ed-goal]').forEach(b => b.onclick = () => {
            syncInputs();
            draft.goalType = b.dataset.edGoal;
            if (draft.goalType === 'count' && draft.targetValue <= 1) draft.targetValue = 8;
            if (draft.goalType === 'minutes' && draft.targetValue <= 1) draft.targetValue = 25;
            renderForm();
          });
          sheet.querySelectorAll('[data-ed-sched]').forEach(b => b.onclick = () => {
            syncInputs();
            draft.scheduleType = b.dataset.edSched;
            renderForm();
          });
          sheet.querySelectorAll('[data-ed-wd]').forEach(b => b.onclick = () => {
            syncInputs();
            const wd = Number(b.dataset.edWd);
            if (draft.scheduledWeekdays.has(wd) && draft.scheduledWeekdays.size > 1) draft.scheduledWeekdays.delete(wd);
            else draft.scheduledWeekdays.add(wd);
            renderForm();
          });
          sheet.querySelectorAll('[data-ed-color]').forEach(b => b.onclick = () => {
            syncInputs();
            draft.colorHex = b.dataset.edColor;
            renderForm();
          });
          sheet.querySelectorAll('[data-ed-icon]').forEach(b => b.onclick = () => {
            syncInputs();
            draft.iconName = b.dataset.edIcon;
            renderForm();
          });

          sheet.querySelector('#ed-save-btn').onclick = () => {
            syncInputs();
            const title = draft.title.trim();
            if (!title) {
              sheet.querySelector('#ed-title').focus();
              return;
            }
            const payload = {
              title,
              notes: draft.notes.trim(),
              iconName: draft.iconName,
              colorHex: draft.colorHex,
              timeOfDay: draft.timeOfDay,
              goalType: draft.goalType,
              targetValue: draft.goalType === 'checkOff' ? 1 : Math.max(1, draft.targetValue),
              unitLabel: draft.unitLabel.trim(),
              scheduleType: draft.scheduleType,
              scheduledWeekdays: Array.from(draft.scheduledWeekdays).sort((a,b) => a - b),
              weeklyTargetDays: draft.weeklyTargetDays
            };
            if (existing) {
              Object.assign(existing, payload);
            } else {
              state.habits.push({
                id: uuid(),
                ...payload,
                sortOrder: state.habits.length,
                isArchived: false,
                createdAt: new Date().toISOString(),
                logs: []
              });
            }
            saveState();
            haptic(14);
            closeSheet();
            render();
          };
        }
      );
    };
    renderForm();
  }

  function openHabitDetail(habitId) {
    const habit = state.habits.find(h => h.id === habitId);
    if (!habit) return;
    const col = habit.colorHex || '#FF6B4A';
    const curS = currentStreak(habit);
    const bestS = longestStreak(habit);
    const rate30 = Math.round(completionRate(habit, 30) * 100);
    const total = completedDaySet(habit).size;
    const heat = buildHeatmap(14, habit);
    const todayKey = toDayKey(new Date());
    const todayLog = habit.logs.find(l => l.dayKey === todayKey);

    const body = `
      <div class="card" style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="habit-icon" style="background:${hexAlpha(col, 0.16)};color:${col};">${ICONS[habit.iconName] || ICONS.sparkles}</div>
          <div style="flex:1;">
            <div style="font-size:18px;font-weight:800;">${esc(habit.title)}</div>
            <div style="font-size:12.5px;color:var(--muted);">${esc(habit.notes || t(habit.timeOfDay || 'anytime'))}</div>
          </div>
        </div>
        <button class="primary-cta" id="det-focus-btn" style="height:44px;font-size:14.5px;background:${col};box-shadow:none;">
          <span style="width:16px;height:16px;display:inline-flex;">${ICONS.timer}</span>
          <span>${esc(t('startFocusForHabit'))}</span>
        </button>
      </div>

      <div class="kpi-grid">
        ${kpiCardHTML(t('currentStreak'), t('daysSuffix', { n: curS }), '', ICONS.flame, col, hexAlpha(col, 0.14))}
        ${kpiCardHTML(t('bestStreak'), t('daysSuffix', { n: bestS }), '', ICONS.trophy, '#F59E0B', 'rgba(245,158,11,0.14)')}
        ${kpiCardHTML(t('rate30d'), `${rate30}%`, '', ICONS.chart, '#10B981', 'rgba(16,185,129,0.14)')}
        ${kpiCardHTML(t('totalDays'), String(total), '', ICONS.checkCircle, '#5856D6', 'rgba(88,86,214,0.14)')}
      </div>

      <div class="card">
        <div class="chart-header">
          <div class="chart-title">${esc(t('weeks14'))}</div>
        </div>
        ${renderHeatmapHTML(heat, col, 'detail')}
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <span style="font-size:15px;font-weight:700;">${esc(t('todayNote'))}</span>
          <button class="pill-link-btn" id="det-save-note" style="color:${col};background:${hexAlpha(col, 0.14)};">${esc(t('saveNote'))}</button>
        </div>
        <textarea id="det-note-input" class="field-textarea" rows="2" placeholder="${esc(t('notePh'))}">${esc(todayLog ? todayLog.note : '')}</textarea>
      </div>

      <button class="card setting-row-btn danger" id="det-delete-btn" style="justify-content:center;font-weight:700;">
        <span style="width:18px;height:18px;display:inline-flex;">${ICONS.trash}</span>
        <span>${esc(t('delete'))}</span>
      </button>
    `;

    openSheet(
      habit.title,
      `<button class="pill-link-btn" id="det-edit-btn">${esc(t('edit'))}</button>`,
      body,
      (sheet) => {
        const sc = sheet.querySelector('.heatmap-scroll');
        if (sc) sc.scrollLeft = sc.scrollWidth;
        bindHeatmapClicks(sheet, heat);

        sheet.querySelector('#det-edit-btn').onclick = () => openHabitEditor(habit);
        sheet.querySelector('#det-focus-btn').onclick = () => {
          timer.linkedHabitId = habit.id;
          if (timer.status !== 'idle') saveState();
          if (timer.status === 'idle') {
            configureTimer('focus', habit.goalType === 'minutes' ? Math.min(90, Math.max(5, effectiveTarget(habit))) : state.settings.focusMinutes);
          }
          closeSheet();
          activeTab = 'focus';
          render();
        };
        sheet.querySelector('#det-save-note').onclick = () => {
          const text = sheet.querySelector('#det-note-input').value.trim();
          const existing = habit.logs.find(l => l.dayKey === todayKey);
          if (existing) existing.note = text;
          else if (text) habit.logs.push({ id: uuid(), dayKey: todayKey, date: new Date().toISOString(), value: 0, note: text });
          saveState();
          showToast(t('noteSaved'));
        };
        sheet.querySelector('#det-delete-btn').onclick = () => {
          if (confirm(t('confirmDeleteHabit'))) {
            state.habits = state.habits.filter(h => h.id !== habit.id);
            saveState();
            closeSheet();
            render();
          }
        };
      }
    );
  }

  function openLinkHabitSheet() {
    const activeHabits = state.habits.filter(h => !h.isArchived);
    const body = `
      <div class="card settings-card">
        <button class="setting-row-btn" data-pick-link="">
          <span class="setting-left"><span style="width:18px;height:18px;color:var(--muted);">${ICONS.timer}</span>${esc(t('noneFocus'))}</span>
          ${!timer.linkedHabitId ? `<span style="width:18px;height:18px;color:var(--accent);">${ICONS.check}</span>` : ''}
        </button>
        ${activeHabits.map(h => `
          <button class="setting-row-btn" data-pick-link="${h.id}">
            <span class="setting-left">
              <span style="width:18px;height:18px;color:${h.colorHex};">${ICONS[h.iconName] || ICONS.sparkles}</span>
              ${esc(h.title)}
            </span>
            ${timer.linkedHabitId === h.id ? `<span style="width:18px;height:18px;color:var(--accent);">${ICONS.check}</span>` : ''}
          </button>
        `).join('')}
      </div>
    `;
    openSheet(t('linkHabit'), '', body, (sheet) => {
      sheet.querySelectorAll('[data-pick-link]').forEach(btn => {
        btn.onclick = () => {
          timer.linkedHabitId = btn.dataset.pickLink || null;
          if (timer.status !== 'idle') saveState();
          closeSheet();
          render();
        };
      });
    });
  }

  function openInstallGuide() {
    const body = `
      <div class="card" style="display:flex;align-items:center;gap:14px;">
        <img src="icons/icon-192.png" alt="DayPulse" style="width:60px;height:60px;border-radius:15px;" />
        <div>
          <div style="font-size:17px;font-weight:800;">${esc(t('appName'))} · DayPulse</div>
          <div style="font-size:12.5px;color:var(--muted);margin-top:3px;">${esc(t('installBannerSub'))}</div>
        </div>
      </div>
      ${deferredInstallPrompt ? `
        <button class="primary-cta" id="native-install-trigger" style="background:linear-gradient(135deg,var(--accent),var(--accent-2));">
          ${esc(t('installNowBtn'))}
        </button>
      ` : ''}
      <div class="card" style="display:flex;flex-direction:column;gap:10px;font-size:14px;line-height:1.6;">
        <div style="font-weight:700;color:var(--accent);">iPhone / iPad (Safari)</div>
        <div>${esc(t('installIosStep1'))}</div>
        <div>${esc(t('installIosStep2'))}</div>
        <div>${esc(t('installIosStep3'))}</div>
      </div>
      <div class="card" style="font-size:13.5px;color:var(--muted);line-height:1.55;">
        ${esc(t('installAndroidTip'))}
      </div>
    `;
    openSheet(t('installGuideTitle'), '', body, (sheet) => {
      const btn = sheet.querySelector('#native-install-trigger');
      if (btn && deferredInstallPrompt) {
        btn.onclick = async () => {
          deferredInstallPrompt.prompt();
          await deferredInstallPrompt.userChoice;
          deferredInstallPrompt = null;
          closeSheet();
        };
      }
    });
  }

  function openPrivacySheet() {
    const body = `
      <div class="card" style="display:flex;flex-direction:column;gap:10px;line-height:1.65;font-size:14.5px;">
        <div style="display:flex;align-items:center;gap:10px;font-weight:800;font-size:16px;color:#10B981;">
          <span style="width:22px;height:22px;display:inline-flex;">${ICONS.shield}</span>
          <span>${esc(t('privacyPolicy'))}</span>
        </div>
        <p style="margin:0;color:var(--muted);">${esc(t('privacySummary'))}</p>
        <a href="https://ros-studio-dev.github.io/daypulse-support/privacy-policy.html" target="_blank" rel="noopener"
          style="color:var(--accent);font-weight:600;text-decoration:none;margin-top:4px;">
          ${esc(t('privacyPolicy'))} ↗
        </a>
      </div>
    `;
    openSheet(t('privacyPolicy'), '', body);
  }

  function openSharePosterSheet(defaultTemplate = 'today') {
    let tpl = defaultTemplate;
    let style = 'midnight';
    let lastDataUrl = '';
    const offCanvas = document.createElement('canvas');

    const buildPayload = () => {
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const selDate = fromDayKey(selectedDayKey);
      const activeHabits = state.habits.filter(h => !h.isArchived);
      const summary = dailySummary(selDate);
      const theme = THEMES[state.settings.accent] || THEMES.coral;

      const trend7 = [];
      for (let i = 6; i >= 0; i--) trend7.push(dailySummary(addDays(todayStart, -i)));
      const wSched = trend7.reduce((s, d) => s + d.scheduled, 0);
      const wDone = trend7.reduce((s, d) => s + d.completed, 0);
      const weeklyRatePct = wSched > 0 ? Math.round((wDone / wSched) * 100) : 0;
      const weeklyFocus = trend7.reduce((s, d) => s + d.focusMinutes, 0);

      const scheduled = activeHabits.filter(h => isScheduled(h, selDate));
      const habitItems = scheduled.map(h => {
        const val = logValue(h, selectedDayKey);
        const target = effectiveTarget(h);
        const done = val >= target;
        const streak = currentStreak(h, today);
        const progressLabel = h.goalType === 'checkOff'
          ? (done ? t('done') : t(h.timeOfDay || 'anytime'))
          : `${val} / ${target} ${habitUnit(h)}`;
        return {
          title: h.title,
          colorHex: h.colorHex || theme.hex,
          completed: done,
          streak,
          progressLabel
        };
      });

      return {
        template: tpl,
        style,
        lang: currentLang(),
        appDisplayName: `${effectiveAppName()} · DayPulse`,
        userName: (state.settings.displayName || '').trim(),
        dateLabel: selDate.toLocaleDateString(currentLang() === 'zh' ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
        accentHex: theme.hex,
        accentHex2: theme.hex2,
        todayRatio: summary.ratio,
        todayCompleted: summary.completed,
        todayScheduled: summary.scheduled,
        todayFocusMinutes: summary.focusMinutes,
        bestCurrentStreak: activeHabits.reduce((m, h) => Math.max(m, currentStreak(h, today)), 0),
        habits: habitItems,
        weeklyRatePct,
        bestLongestStreak: activeHabits.reduce((m, h) => Math.max(m, longestStreak(h, today)), 0),
        weeklyFocusFormatted: formatDuration(weeklyFocus),
        totalCheckins: activeHabits.reduce((s, h) => s + completedDaySet(h).size, 0),
        heatmapCells: buildHeatmap(15),
        quote: getDailyQuote(),
        hideWatermark: hasProFeature('poster_custom') && !!state.settings.posterHideWatermark,
        customFooterTitle: hasProFeature('poster_custom') ? (state.settings.posterFooterTitle || '') : '',
        customFooterSubtitle: hasProFeature('poster_custom') ? (state.settings.posterFooterSubtitle || '') : '',
        customFooterTag: hasProFeature('poster_custom') ? (state.settings.posterFooterTag || '') : '',
        customQRDataUrl: hasProFeature('poster_custom') ? (state.settings.posterCustomQR || '') : ''
      };
    };

    const canPosterPro = () => hasProFeature('poster_custom');

    const renderModal = () => {
      const posterPro = canPosterPro();
      const body = `
        <div class="segmented-3" style="grid-template-columns:repeat(2,1fr);">
          <button class="seg-btn ${tpl === 'today' ? 'active' : ''}" data-ptpl="today" style="${tpl === 'today' ? 'background:var(--accent);' : ''}">${esc(t('posterToday'))}</button>
          <button class="seg-btn ${tpl === 'heatmap' ? 'active' : ''}" data-ptpl="heatmap" style="${tpl === 'heatmap' ? 'background:var(--accent);' : ''}">${esc(t('posterHeatmap'))}</button>
        </div>

        <div class="poster-style-grid">
          ${[
            ['midnight', t('styleMidnight'), false],
            ['coral', t('styleCoral'), false],
            ['pure', t('stylePure'), false],
            ['aurora', t('styleAurora'), true],
            ['obsidian', t('styleObsidian'), true]
          ].map(([id, lbl, isProStyle]) => `
            <button class="seg-btn ${style === id ? 'active' : ''}" data-pstyle="${id}" data-pro-style="${isProStyle ? '1' : '0'}" style="${style === id ? 'background:var(--accent);' : ''}">
              <span>${esc(lbl)}</span>
              ${isProStyle && !posterPro ? '<span class="pro-badge" style="font-size:8px;padding:1px 4px;">PRO</span>' : ''}
            </button>
          `).join('')}
        </div>

        <div class="poster-pro-drawer">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:13px;font-weight:700;display:inline-flex;align-items:center;gap:6px;">
              <span>${esc(t('posterProSection'))}</span>
              ${proBadgeHTML(posterPro)}
            </span>
            ${posterPro ? `
              <button class="switch ${state.settings.posterHideWatermark ? 'on' : ''}" id="poster-hide-wm-toggle" aria-label="Hide Watermark"></button>
            ` : `
              <button class="filter-chip active" style="padding:4px 10px;font-size:11.5px;" id="poster-unlock-pro-btn">${esc(currentLang() === 'zh' ? '解锁' : 'Unlock')}</button>
            `}
          </div>
          ${posterPro ? `
            <div style="font-size:12px;color:var(--muted);">${esc(t('posterHideWatermark'))}</div>
            <input id="poster-ft-title" class="field-input" style="padding:8px 10px;font-size:13px;" placeholder="${esc(t('posterCustomTitlePh'))}" value="${esc(state.settings.posterFooterTitle || '')}" />
            <input id="poster-ft-sub" class="field-input" style="padding:8px 10px;font-size:13px;" placeholder="${esc(t('posterCustomSubPh'))}" value="${esc(state.settings.posterFooterSubtitle || '')}" />
            ${!state.settings.posterHideWatermark ? `
              <input id="poster-ft-tag" class="field-input" style="padding:8px 10px;font-size:13px;" placeholder="${esc(t('posterCustomTagPh'))}" value="${esc(state.settings.posterFooterTag || '')}" />
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="filter-chip" id="btn-upload-poster-qr" style="font-size:12px;">${esc(t('posterUploadQR'))}</button>
                ${state.settings.posterCustomQR ? `<button class="filter-chip" id="btn-reset-poster-qr" style="font-size:12px;">${esc(t('posterResetQR'))}</button>` : ''}
              </div>
            ` : ''}
          ` : ''}
        </div>

        <div class="poster-preview-wrap">
          <img id="poster-preview-img" class="poster-preview-img" alt="Share Poster" />
        </div>

        <button class="primary-cta" id="btn-save-poster" style="background:linear-gradient(135deg,var(--accent),var(--accent-2));">
          <span style="width:18px;height:18px;display:inline-flex;">${ICONS.share}</span>
          <span>${esc(t('saveOrSharePoster'))}</span>
        </button>

        <div class="poster-tip">${esc(t('posterLongPressTip'))}</div>
      `;

      openSheet(t('sharePoster'), '', body, async (sheet) => {
        sheet.querySelectorAll('[data-ptpl]').forEach(b => b.onclick = () => { tpl = b.dataset.ptpl; haptic(6); renderModal(); });
        sheet.querySelectorAll('[data-pstyle]').forEach(b => b.onclick = () => {
          if (b.dataset.proStyle === '1' && !canPosterPro()) {
            openProSheet('poster_custom');
            return;
          }
          style = b.dataset.pstyle;
          haptic(6);
          renderModal();
        });

        const unlockBtn = sheet.querySelector('#poster-unlock-pro-btn');
        if (unlockBtn) unlockBtn.onclick = () => openProSheet('poster_custom');

        const wmSwitch = sheet.querySelector('#poster-hide-wm-toggle');
        if (wmSwitch) {
          wmSwitch.onclick = () => {
            state.settings.posterHideWatermark = !state.settings.posterHideWatermark;
            saveState();
            haptic(6);
            renderModal();
          };
        }
        const bindPosterInput = (sel, key) => {
          const el = sheet.querySelector(sel);
          if (!el) return;
          el.onchange = async () => {
            state.settings[key] = el.value.trim();
            saveState();
            if (window.DayPulsePoster) {
              await window.DayPulsePoster.render(offCanvas, buildPayload());
              lastDataUrl = offCanvas.toDataURL('image/png');
              const img = sheet.querySelector('#poster-preview-img');
              if (img) img.src = lastDataUrl;
            }
          };
        };
        bindPosterInput('#poster-ft-title', 'posterFooterTitle');
        bindPosterInput('#poster-ft-sub', 'posterFooterSubtitle');
        bindPosterInput('#poster-ft-tag', 'posterFooterTag');

        const upQrBtn = sheet.querySelector('#btn-upload-poster-qr');
        if (upQrBtn) {
          upQrBtn.onclick = () => {
            customQRCallback = (dataUrl) => {
              state.settings.posterCustomQR = dataUrl;
              saveState();
              showToast(t('posterQRReady'));
              renderModal();
            };
            document.getElementById('custom-qr-input').click();
          };
        }
        const resetQrBtn = sheet.querySelector('#btn-reset-poster-qr');
        if (resetQrBtn) {
          resetQrBtn.onclick = () => {
            state.settings.posterCustomQR = '';
            saveState();
            renderModal();
          };
        }

        if (window.DayPulsePoster) {
          await window.DayPulsePoster.render(offCanvas, buildPayload());
          lastDataUrl = offCanvas.toDataURL('image/png');
          const img = sheet.querySelector('#poster-preview-img');
          if (img) img.src = lastDataUrl;
        }

        const saveBtn = sheet.querySelector('#btn-save-poster');
        if (saveBtn) {
          saveBtn.onclick = async () => {
            if (!lastDataUrl) return;
            const filename = `DayPulse-${tpl}-${selectedDayKey}.png`;
            try {
              const res = await fetch(lastDataUrl);
              const blob = await res.blob();
              const file = new File([blob], filename, { type: 'image/png' });
              if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({ files: [file], title: `${effectiveAppName()} · DayPulse` });
                return;
              }
            } catch {}
            const a = document.createElement('a');
            a.href = lastDataUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            showToast(t('posterSaved'));
          };
        }
      });
    };

    renderModal();
  }

  function mapLicenseError(code) {
    switch (code) {
      case 'INVALID_FORMAT': return t('proErrInvalid');
      case 'INVALID_SIGNATURE': return t('proErrSig');
      case 'EXPIRED': return t('proErrExpired');
      case 'LICENSE_NOT_FOUND': return t('proErrNotFound');
      case 'ACTIVATION_LIMIT_REACHED': return t('proErrLimit');
      case 'WRONG_PRODUCT': return t('proErrWrongProduct');
      case 'PUBLIC_KEY_NOT_CONFIGURED': return t('proErrNoKey');
      case 'CLOUD_NOT_CONFIGURED': return t('proErrNoCloud');
      default: return t('proErrGeneric', { code: code || 'UNKNOWN' });
    }
  }

  function openProSheet(highlightFeat = '') {
    const lic = window.DayPulseLicense;
    const sync = window.DayPulseSync;
    const cfg = lic ? lic.getConfig() : {};
    const info = lic ? lic.getInfo() : { active: false };
    const price = currentLang() === 'zh' ? cfg.priceLabelZh : cfg.priceLabelEn;
    const syncStatus = sync ? sync.getStatus() : { configured: false, enabled: false, lastSyncAt: 0 };

    const featRow = (key, icon, color, bg, title, sub) => `
      <div class="pro-feature-row" style="${highlightFeat === key ? 'padding:8px;margin:-8px;border-radius:12px;background:var(--accent-soft);' : ''}">
        <div class="pro-feature-icon" style="background:${bg};color:${color};">${icon}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:14px;font-weight:700;">${esc(title)}</div>
          <div style="font-size:12px;color:var(--muted);line-height:1.4;margin-top:2px;">${esc(sub)}</div>
        </div>
      </div>
    `;

    const body = `
      <div class="card" style="display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="habit-icon" style="background:linear-gradient(135deg,#F59E0B,var(--accent));color:#fff;width:42px;height:42px;">
              ${info.active ? ICONS.checkCircle : ICONS.crown}
            </div>
            <div>
              <div style="font-size:17px;font-weight:800;">${esc(info.active ? t('proActiveTitle') : t('proSheetTitle'))}</div>
              <div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(t('proBuyTagline'))}</div>
            </div>
          </div>
          ${info.active ? proBadgeHTML(true) : price ? `<span class="tabular" style="font-size:20px;font-weight:900;color:var(--accent);">${esc(price)}</span>` : ''}
        </div>

        <div class="pro-feature-list">
          ${featRow('poster_custom', ICONS.share, '#FF6B4A', 'rgba(255,107,74,0.14)', t('proFeatPosterTitle'), t('proFeatPosterSub'))}
          ${featRow('ambient_mixer', ICONS.sliders, '#F59E0B', 'rgba(245,158,11,0.14)', t('proFeatMixerTitle'), t('proFeatMixerSub'))}
          ${syncStatus.configured ? featRow('cloud_sync', ICONS.cloud, '#0EA5E9', 'rgba(14,165,233,0.14)', t('proFeatSyncTitle'), t('proFeatSyncSub')) : ''}
        </div>
      </div>

      ${info.active ? `
        <div class="card" style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
          <div style="display:flex;justify-content:space-between;"><span style="color:var(--muted);">Mode</span><strong>${esc(info.mode === 'dodo' ? 'Dodo License Key' : info.mode === 'cloud' ? 'Cloud Verified' : 'Offline Ed25519')}</strong></div>
          ${info.orderId ? `<div style="display:flex;justify-content:space-between;"><span style="color:var(--muted);">Order</span><strong class="tabular">${esc(info.orderId)}</strong></div>` : ''}
          ${info.email ? `<div style="display:flex;justify-content:space-between;"><span style="color:var(--muted);">Email</span><strong>${esc(info.email)}</strong></div>` : ''}
          <div style="display:flex;justify-content:space-between;"><span style="color:var(--muted);">Key</span><span class="tabular" style="font-family:ui-monospace,monospace;">${esc(info.maskedKey)}</span></div>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:10px;">
          <div style="font-size:14px;font-weight:800;display:flex;align-items:center;gap:6px;">
            <span style="width:16px;height:16px;color:#0EA5E9;display:inline-flex;">${ICONS.cloud}</span>
            <span>${esc(t('cloudSyncTitle'))}</span>
          </div>
          ${syncStatus.configured ? `
            <input type="password" id="cloud-pass-input" class="field-input" style="font-size:13.5px;" placeholder="${esc(t('cloudPassPh'))}" />
            <div class="checkout-row">
              <button class="checkout-btn primary" id="btn-cloud-push">${esc(t('cloudPushBtn'))}</button>
              <button class="checkout-btn" id="btn-cloud-pull">${esc(t('cloudPullBtn'))}</button>
            </div>
            <div id="cloud-sync-msg" style="font-size:12px;color:var(--muted);">
              ${syncStatus.lastSyncAt ? esc(t('cloudLastSync', { t: new Date(syncStatus.lastSyncAt).toLocaleString() })) : ''}
            </div>
          ` : `
            <div style="font-size:12.5px;color:var(--muted);line-height:1.5;">${esc(t('cloudSyncNotConfigured'))}</div>
          `}
        </div>

        <button class="card setting-row-btn danger" id="btn-pro-deactivate" style="justify-content:center;font-weight:700;">
          ${esc(t('proDeactivateBtn'))}
        </button>
      ` : `
        ${cfg.apiBaseUrl ? `
          <div class="checkout-row">
            <button class="checkout-btn" id="btn-pay-wechat" style="background:#07C160;color:#fff;border:none;">${esc(t('cnPayWechat'))}</button>
            <button class="checkout-btn" id="btn-pay-alipay" style="background:#1677FF;color:#fff;border:none;">${esc(t('cnPayAlipay'))}</button>
          </div>
        ` : ''}

        ${cfg.globalCheckoutUrl || cfg.domesticCheckoutUrl ? `
          <div class="checkout-row">
            ${cfg.globalCheckoutUrl ? `<button class="checkout-btn primary" id="btn-buy-global">${esc(t(cfg.dodoMode === 'test' ? 'proBuySandbox' : 'proBuyGlobal'))}</button>` : ''}
            ${cfg.domesticCheckoutUrl ? `<button class="checkout-btn" id="btn-buy-domestic">${esc(t('proBuyDomestic'))}</button>` : ''}
          </div>
        ` : cfg.apiBaseUrl ? '' : `<p style="margin:0;color:var(--muted);font-size:13px;">${esc(t('proCheckoutUnset'))}</p>`}

        <div style="display:flex;justify-content:center;gap:18px;font-size:12px;">
          <a href="pricing.html" target="_blank" rel="noopener" style="color:var(--muted);text-decoration:none;">${esc(t('pricingLink'))}</a>
          <a href="terms.html" target="_blank" rel="noopener" style="color:var(--muted);text-decoration:none;">${esc(t('termsLink'))}</a>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:13.5px;font-weight:800;">${esc(t('proActivateTitle'))}</span>
            <button type="button" class="filter-chip" id="btn-pro-paste" style="padding:4px 10px;font-size:12px;">${esc(t('proPasteBtn'))}</button>
          </div>
          <textarea id="pro-code-input" class="pro-textarea" placeholder="${esc(t('proCodePlaceholder'))}"></textarea>
          ${cfg.apiBaseUrl ? `<input id="pro-email-input" class="field-input" type="email" style="font-size:13.5px;padding:9px 12px;" placeholder="${esc(t('proEmailPlaceholder'))}" />` : ''}
          <div id="pro-error-msg" style="font-size:12.5px;color:#EF4444;display:none;"></div>
          <button class="primary-cta" id="btn-pro-activate" style="background:linear-gradient(135deg,#F59E0B,var(--accent));">
            ${esc(t('proActivateBtn'))}
          </button>
        </div>
      `}
    `;

    openSheet(t('proSheetTitle'), '', body, (sheet) => {
      const openCheckout = (url) => {
        if (!url) {
          showToast(t('proCheckoutUnset'));
          return;
        }
        window.open(url, '_blank', 'noopener,noreferrer');
      };
      const buyGlobal = sheet.querySelector('#btn-buy-global');
      if (buyGlobal) buyGlobal.onclick = () => openCheckout(cfg.globalCheckoutUrl);
      const buyDomestic = sheet.querySelector('#btn-buy-domestic');
      if (buyDomestic) buyDomestic.onclick = () => openCheckout(cfg.domesticCheckoutUrl);
      const payWechat = sheet.querySelector('#btn-pay-wechat');
      if (payWechat) payWechat.onclick = () => openCNPayCheckoutSheet('wechat');
      const payAlipay = sheet.querySelector('#btn-pay-alipay');
      if (payAlipay) payAlipay.onclick = () => openCNPayCheckoutSheet('alipay');

      const pasteBtn = sheet.querySelector('#btn-pro-paste');
      if (pasteBtn) {
        pasteBtn.onclick = async () => {
          const codeInput = sheet.querySelector('#pro-code-input');
          try {
            const text = await navigator.clipboard.readText();
            if (text && text.trim()) {
              codeInput.value = text.trim();
              showToast(t('proPastedToast'));
            } else {
              codeInput.focus();
            }
          } catch {
            codeInput.focus();
            showToast(t('proPasteDenied'));
          }
        };
      }

      const actBtn = sheet.querySelector('#btn-pro-activate');
      if (actBtn) {
        actBtn.onclick = async () => {
          const code = (sheet.querySelector('#pro-code-input').value || '').trim();
          const emailEl = sheet.querySelector('#pro-email-input');
          const email = emailEl ? (emailEl.value || '').trim() : '';
          const errEl = sheet.querySelector('#pro-error-msg');
          errEl.style.display = 'none';
          actBtn.disabled = true;
          const res = await window.DayPulseLicense.activateOnline(code, email);
          actBtn.disabled = false;
          if (!res.ok) {
            errEl.textContent = mapLicenseError(res.error);
            errEl.style.display = 'block';
            return;
          }
          haptic(18);
          showToast(t('proActivatedToast'));
          closeSheet();
          render();
        };
      }

      const deactBtn = sheet.querySelector('#btn-pro-deactivate');
      if (deactBtn) {
        deactBtn.onclick = async () => {
          if (!confirm(t('proDeactivateConfirm'))) return;
          deactBtn.disabled = true;
          if (!await lic.deactivate()) {
            deactBtn.disabled = false;
            showToast(t('proDeactivateFailed'));
            return;
          }
          ambientMixerOpen = false;
          closeSheet();
          render();
        };
      }

      const pushBtn = sheet.querySelector('#btn-cloud-push');
      const pullBtn = sheet.querySelector('#btn-cloud-pull');
      const msgEl = sheet.querySelector('#cloud-sync-msg');
      if (pushBtn && sync) {
        pushBtn.onclick = async () => {
          const pass = sheet.querySelector('#cloud-pass-input').value;
          if (!pass || pass.length < 6) {
            msgEl.textContent = t('cloudErrPass');
            return;
          }
          pushBtn.disabled = true;
          const res = await sync.pushBackup(buildBackupDTO(), pass);
          pushBtn.disabled = false;
          if (!res.ok) {
            msgEl.textContent = res.error === 'VERSION_CONFLICT'
              ? t('cloudErrConflict', { v: res.remoteVersion || '?' })
              : mapLicenseError(res.error);
            return;
          }
          msgEl.textContent = t('cloudPushed', { v: res.version || 1 });
          showToast(msgEl.textContent);
        };
      }
      if (pullBtn && sync) {
        pullBtn.onclick = async () => {
          const pass = sheet.querySelector('#cloud-pass-input').value;
          if (!pass || pass.length < 6) {
            msgEl.textContent = t('cloudErrPass');
            return;
          }
          pullBtn.disabled = true;
          const res = await sync.pullBackup(pass);
          pullBtn.disabled = false;
          if (!res.ok) {
            msgEl.textContent = res.error === 'WRONG_PASSPHRASE' ? t('cloudErrPass') : mapLicenseError(res.error);
            return;
          }
          if (!res.exists) {
            msgEl.textContent = t('cloudEmpty');
            return;
          }
          const merged = applyBackupDTO(res.dto);
          if (merged) {
            msgEl.textContent = t('cloudPulled');
            showToast(t('cloudPulled'));
            render();
          }
        };
      }
    });
  }

  function openCNPayCheckoutSheet(channel) {
    const lic = window.DayPulseLicense;
    const cfg = lic ? lic.getConfig() : {};
    const apiBase = (cfg.apiBaseUrl || '').replace(/\/+$/, '');
    const chLabel = channel === 'wechat' ? t('cnPayWechat') : t('cnPayAlipay');
    const brandColor = channel === 'wechat' ? '#07C160' : '#1677FF';

    if (!apiBase) {
      if (cfg.domesticCheckoutUrl) {
        window.open(cfg.domesticCheckoutUrl, '_blank', 'noopener,noreferrer');
      } else {
        showToast(t('cnPayNotReady'));
      }
      return;
    }

    const body = `
      <div class="card qr-frame-box">
        <div style="font-size:15px;font-weight:800;color:${brandColor};">${esc(chLabel)}</div>
        <div id="cnpay-qr-box" class="qr-slot" style="width:236px;height:236px;border-color:${hexAlpha(brandColor, 0.35)};">
          <div style="font-size:13px;color:#4B5563;">Loading…</div>
        </div>
        <div id="cnpay-amount" class="tabular" style="font-size:22px;font-weight:900;"></div>
        <div id="cnpay-order-no" class="tabular" style="font-size:12px;color:var(--muted);"></div>
        <div id="cnpay-status" style="font-size:13px;color:var(--muted);text-align:center;line-height:1.5;">
          ${esc(t('cnPayWaiting', { ch: chLabel }))}
        </div>
        <a id="cnpay-open-link" class="filter-chip hidden" target="_blank" rel="noopener" style="text-decoration:none;font-size:12.5px;">
          ${esc(t('cnPayOpenLink'))} ↗
        </a>
      </div>
    `;

    openSheet(chLabel, '', body, async (sheet) => {
      const qrBox = sheet.querySelector('#cnpay-qr-box');
      const amtEl = sheet.querySelector('#cnpay-amount');
      const ordEl = sheet.querySelector('#cnpay-order-no');
      const statusEl = sheet.querySelector('#cnpay-status');
      const openLink = sheet.querySelector('#cnpay-open-link');
      const deviceId = lic.getDeviceId();
      const email = (state.settings.displayName || '').includes('@') ? state.settings.displayName.trim() : '';

      try {
        const resp = await fetch(`${apiBase}/api/pay/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ channel, deviceId, email })
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !data.codeUrl || !data.orderNo) {
          statusEl.textContent = mapLicenseError(data.error || `HTTP_${resp.status}`);
          qrBox.innerHTML = `<div style="font-size:12.5px;color:#EF4444;padding:12px;text-align:center;">${esc(statusEl.textContent)}</div>`;
          return;
        }

        amtEl.textContent = `¥${((data.amountFen || 2800) / 100).toFixed(2)}`;
        ordEl.textContent = t('cnPayOrderNo', { no: data.orderNo });
        if (window.DayPulseQR) {
          qrBox.innerHTML = window.DayPulseQR.toSVG(data.codeUrl, { size: 210 });
        }
        if (channel === 'alipay' && data.codeUrl.startsWith('https://')) {
          openLink.href = data.codeUrl;
          openLink.classList.remove('hidden');
        }

        if (payPollTimer) clearInterval(payPollTimer);
        payPollTimer = setInterval(async () => {
          try {
            const pResp = await fetch(
              `${apiBase}/api/pay/status?orderNo=${encodeURIComponent(data.orderNo)}&deviceId=${encodeURIComponent(deviceId)}`
            );
            const pData = await pResp.json().catch(() => ({}));
            if (pResp.ok && pData.status === 'paid' && pData.token) {
              clearInterval(payPollTimer);
              payPollTimer = null;
              const act = await lic.activateVerifiedToken(pData.token, pData.publicKeySpki, 'cloud');
              if (act.ok) {
                haptic(20);
                showToast(t('cnPaySuccess'));
                closeSheet();
                render();
              } else {
                statusEl.textContent = mapLicenseError(act.error);
              }
            }
          } catch {}
        }, 2000);
      } catch (e) {
        statusEl.textContent = mapLicenseError('NETWORK_ERROR');
      }
    });
  }

  function openSupportAuthorSheet() {
    let channel = 'wechat';

    const renderTipSheet = () => {
      const isWechat = channel === 'wechat';
      const channelName = isWechat ? t('wechatPay') : t('alipay');
      const qrPath = isWechat ? CREATOR_CONFIG.wechatQR : CREATOR_CONFIG.alipayQR;
      const qrFile = isWechat ? 'wechat-pay.png' : 'alipay.png';
      const brandColor = isWechat ? '#07C160' : '#1677FF';

      const body = `
        <div class="card" style="font-size:14px;line-height:1.65;color:var(--muted);">
          ${esc(t('supportStory'))}
        </div>

        ${CREATOR_CONFIG.hasAlipay ? `
          <div class="segmented-3" style="grid-template-columns:repeat(2,1fr);">
            <button class="seg-btn ${isWechat ? 'active' : ''}" data-tip-ch="wechat" style="${isWechat ? 'background:#07C160;' : ''}">${esc(t('wechatPay'))}</button>
            <button class="seg-btn ${!isWechat ? 'active' : ''}" data-tip-ch="alipay" style="${!isWechat ? 'background:#1677FF;' : ''}">${esc(t('alipay'))}</button>
          </div>
        ` : ''}

        <div class="card qr-frame-box">
          <div class="qr-slot" style="width:248px;height:248px;border-color:${hexAlpha(brandColor, 0.35)};">
            <img id="tip-qr-img" src="${qrPath}" alt="${esc(channelName)}" />
            <div id="tip-qr-placeholder" class="qr-placeholder hidden">
              <div style="width:42px;height:42px;color:${brandColor};">${ICONS.coffee}</div>
              <div style="font-size:14px;font-weight:800;color:#111827;">${esc(t('qrSlotTitle', { channel: channelName }))}</div>
              <div style="font-size:11.5px;color:#6B7280;line-height:1.45;">${esc(t('qrSlotSub', { file: qrFile }))}</div>
            </div>
          </div>
          <div style="font-size:14px;font-weight:800;color:${brandColor};">${esc(channelName)}</div>
          <div style="font-size:12px;color:var(--muted);text-align:center;">${esc(isWechat ? t('qrScanHintWechat') : t('qrScanHintAlipay'))}</div>
        </div>

        ${CREATOR_CONFIG.externalTipUrl ? `
          <a class="primary-cta" href="${esc(CREATOR_CONFIG.externalTipUrl)}" target="_blank" rel="noopener" style="text-decoration:none;background:linear-gradient(135deg,var(--accent),var(--accent-2));">
            ${esc(t('supportHeroTitle'))} ↗
          </a>
        ` : ''}

        <button class="card setting-row-btn" id="btn-copy-app-link" style="justify-content:center;font-weight:700;color:var(--accent);">
          <span style="width:17px;height:17px;display:inline-flex;">${ICONS.share}</span>
          <span>${esc(t('copyShareLink'))}</span>
        </button>
      `;

      openSheet(t('supportSheetTitle'), '', body, (sheet) => {
        sheet.querySelectorAll('[data-tip-ch]').forEach(b => {
          b.onclick = () => { channel = b.dataset.tipCh; haptic(6); renderTipSheet(); };
        });

        const img = sheet.querySelector('#tip-qr-img');
        const ph = sheet.querySelector('#tip-qr-placeholder');
        if (img && ph) {
          img.onerror = () => {
            img.classList.add('hidden');
            ph.classList.remove('hidden');
          };
        }

        const copyBtn = sheet.querySelector('#btn-copy-app-link');
        if (copyBtn) {
          copyBtn.onclick = async () => {
            try {
              await navigator.clipboard.writeText(CREATOR_CONFIG.appUrl);
              showToast(t('linkCopied'));
            } catch {
              prompt('URL:', CREATOR_CONFIG.appUrl);
            }
          };
        }
      });
    };

    renderTipSheet();
  }

  // =========================================================================
  // Initialization & Events
  // =========================================================================
  document.getElementById('json-import-input').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleJSONImport(file);
    e.target.value = '';
  });

  const qrInputEl = document.getElementById('custom-qr-input');
  if (qrInputEl) {
    qrInputEl.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      if (file.size > 200 * 1024) {
        showToast(t('posterQRTooBig'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (customQRCallback) customQRCallback(String(reader.result || ''));
      };
      reader.readAsDataURL(file);
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncTimerFromClock();
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    renderInstallBanner();
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      const wasControlled = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!wasControlled) return;
        const update = document.getElementById('update-ready');
        update.textContent = currentLang() === 'zh' ? '新版本已就绪，点此刷新' : 'Update ready · Tap to refresh';
        update.hidden = false;
        update.onclick = () => location.reload();
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {
        showToast(currentLang() === 'zh' ? '离线缓存未就绪，请联网后刷新' : 'Offline cache unavailable. Reload when online.');
      });
    });
  }

  // Support ?demo=1 URL param for instant showcase preview
  if (preview) {
    seedDemoData();
    const tab = params.get('tab');
    if (['today','focus','insights','settings'].includes(tab)) activeTab = tab;
    if (params.get('theme') === 'dark' || params.get('theme') === 'light') {
      state.settings.themeMode = params.get('theme');
    }
    if (params.get('lang') === 'en' || params.get('lang') === 'zh') {
      state.settings.lang = params.get('lang');
    }
    saveState();
  }

  configureTimer('focus', state.settings.focusMinutes);
  restoreTimer();
  render();
  if (window.DayPulseLicense) {
    const wasPro = isProActive();
    window.DayPulseLicense.reverifyStored().then((nowPro) => {
      if (wasPro !== nowPro) render();
    }).catch(() => {});
  }
  if (storageBlocked) showStorageWarning();
  window.addEventListener('pageshow', syncTimerFromClock);
  window.addEventListener('storage', event => {
    if (!preview && (event.key === STORAGE_KEY || event.key === null) && event.newValue !== storedRaw) {
      clearInterval(timer.intervalId);
      window.DayPulseAmbient?.stop();
      location.reload();
    }
  });
})();
