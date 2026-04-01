async function fetchJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
  return res.json();
}

async function includeSections() {
  const includeElements = Array.from(document.querySelectorAll('[data-include]'));

  await Promise.all(includeElements.map(async (el) => {
    const file = el.getAttribute('data-include');
    if (!file) return;

    try {
      const res = await fetch(file, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      el.innerHTML = html;
      el.removeAttribute('data-include');
    } catch (err) {
      console.error(`Include failed: ${file}`, err);
      el.innerHTML = `<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6" style="color:#b91c1c">Không thể tải section: ${file}. (Gợi ý: chạy bằng Live Server thay vì mở file trực tiếp)</div>`;
    }
  }));
}

function initLucide() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function initMobileMenu() {
  window.toggleMobileMenu = function toggleMobileMenu() {
    const menu = document.getElementById('mobile-menu');
    if (menu) menu.classList.toggle('hidden');
  };

  window.closeMobileMenu = function closeMobileMenu() {
    const menu = document.getElementById('mobile-menu');
    if (menu) menu.classList.add('hidden');
  };
}

function initScrollReveal() {
  const appRoot = document.getElementById('app-root');
  if (!appRoot) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, {
    root: appRoot,
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

  // Counter animation for stats
  function animateCounter(el, target, suffix = '') {
    let current = 0;
    const increment = target / 40;
    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }
      el.textContent = Math.floor(current) + suffix;
    }, 30);
  }

  const statObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const stat1 = document.getElementById('stat-1');
        if (stat1 && !stat1.dataset.animated) {
          stat1.dataset.animated = 'true';
          animateCounter(stat1, 10, '+');
        }
      }
    });
  }, {
    root: appRoot,
    threshold: 0.5
  });

  const s1 = document.getElementById('stat-1');
  if (s1) statObserver.observe(s1);
}

function initSmoothScroll() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;

    const href = a.getAttribute('href');
    if (!href || href === '#') return;

    const target = document.querySelector(href);
    if (!target) return;

    e.preventDefault();

    const appRoot = document.getElementById('app-root');
    if (!appRoot) {
      target.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const targetTop = target.getBoundingClientRect().top + appRoot.scrollTop;
    const targetPosition = targetTop - 80;
    appRoot.scrollTo({ top: targetPosition, behavior: 'smooth' });

    // Close mobile menu after navigation
    const menu = document.getElementById('mobile-menu');
    if (menu && !menu.classList.contains('hidden')) menu.classList.add('hidden');
  });
}

function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    const formData = new FormData(form);
    const submitBtn = document.getElementById('submit-btn');
    const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>Đang gửi...</span>';
    }

    fetch(form.action, {
      method: 'POST',
      body: formData,
      headers: { 'Accept': 'application/json' }
    }).then(async (response) => {
      if (response.ok) {
        form.classList.add('hidden');
        const success = document.getElementById('form-success');
        if (success) success.classList.remove('hidden');
        initLucide();
        return;
      }

      let message = 'Có lỗi xảy ra khi gửi thông tin. Vui lòng thử lại.';
      try {
        const data = await response.json();
        if (data && Object.hasOwn(data, 'errors')) {
          message = data.errors.map(error => error.message).join(', ');
        }
      } catch {
        // ignore
      }
      alert(message);

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHTML;
      }
    }).catch((error) => {
      console.error('Form submission error:', error);
      alert('Không thể gửi thông tin. Vui lòng kiểm tra kết nối mạng và thử lại.');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHTML;
      }
    });
  });
}

async function initElementSdk() {
  // Load default config from data/settings.json (falls back to hardcoded)
  const hardcodedDefaults = {
    hero_title: 'SheLeads',
    hero_subtitle: 'Digital Hub Tây Bắc',
    cta_text: 'Liên hệ ngay',
    vision_text: 'Trở thành HUB uy tín nhất khu vực Tây Bắc, đưa hàng ngàn sản phẩm nông sản, thủ công mỹ nghệ địa phương vươn xa bằng sức mạnh của thiết kế đồ họa và mạng xã hội.',
    background_color: '#F5F1ED',
    surface_color: '#EBE5DF',
    text_color: '#2D2416',
    primary_action_color: '#E87923',
    secondary_action_color: '#1a6b4a',
    font_family: 'Be Vietnam Pro',
    font_size: 16
  };

  let defaultConfig = hardcodedDefaults;
  try {
    defaultConfig = { ...hardcodedDefaults, ...(await fetchJson('data/settings.json')) };
  } catch (e) {
    console.warn('Could not load data/settings.json, using hardcoded defaults.', e);
  }

  if (!window.elementSdk) return;

  window.elementSdk.init({
    defaultConfig,
    onConfigChange: async (config) => {
      const bg = config.background_color || defaultConfig.background_color;
      const surface = config.surface_color || defaultConfig.surface_color;
      const text = config.text_color || defaultConfig.text_color;
      const primary = config.primary_action_color || defaultConfig.primary_action_color;
      const secondary = config.secondary_action_color || defaultConfig.secondary_action_color;
      const font = config.font_family || defaultConfig.font_family;
      const fontSize = config.font_size || defaultConfig.font_size;

      document.body.style.backgroundColor = bg;
      document.body.style.color = text;

      const fontStack = `${font}, 'Be Vietnam Pro', sans-serif`;
      document.body.style.fontFamily = fontStack;
      document.body.style.fontSize = `${fontSize}px`;

      const heroTitle = document.getElementById('hero-title');
      if (heroTitle) {
        const shimmer = heroTitle.querySelector('.shimmer-text');
        if (shimmer) shimmer.textContent = config.hero_title || defaultConfig.hero_title;
      }

      const heroSubtitle = document.getElementById('hero-subtitle');
      if (heroSubtitle) heroSubtitle.textContent = config.hero_subtitle || defaultConfig.hero_subtitle;

      const navTitle = document.getElementById('nav-title');
      if (navTitle) navTitle.textContent = config.hero_title || defaultConfig.hero_title;

      const ctaText = config.cta_text || defaultConfig.cta_text;
      const heroCta = document.getElementById('hero-cta');
      if (heroCta) {
        const span = heroCta.querySelector('span');
        if (span) span.textContent = ctaText;
      }
      const navCta = document.getElementById('nav-cta');
      if (navCta) navCta.textContent = ctaText;

      const visionEl = document.getElementById('vision-text');
      if (visionEl) visionEl.textContent = `"${config.vision_text || defaultConfig.vision_text}"`;

      const heroCTABtn = document.getElementById('hero-cta');
      if (heroCTABtn) heroCTABtn.style.background = `linear-gradient(135deg, ${primary}, ${primary}dd)`;

      const navCTABtn = document.getElementById('nav-cta');
      if (navCTABtn) navCTABtn.style.background = primary;

      const submitBtn = document.getElementById('submit-btn');
      if (submitBtn) submitBtn.style.background = `linear-gradient(135deg, ${primary}, ${primary}dd)`;

      document.querySelectorAll('.font-heading').forEach(el => {
        el.style.fontFamily = `'Playfair Display', ${fontStack}`;
      });

      document.querySelectorAll('h1').forEach(el => el.style.fontSize = `${fontSize * 3.5}px`);
      document.querySelectorAll('h2').forEach(el => el.style.fontSize = `${fontSize * 2.5}px`);
      document.querySelectorAll('h3').forEach(el => el.style.fontSize = `${fontSize * 1.25}px`);
    },
    mapToCapabilities: (config) => ({
      recolorables: [
        {
          get: () => config.background_color || defaultConfig.background_color,
          set: (v) => { config.background_color = v; window.elementSdk.setConfig({ background_color: v }); }
        },
        {
          get: () => config.surface_color || defaultConfig.surface_color,
          set: (v) => { config.surface_color = v; window.elementSdk.setConfig({ surface_color: v }); }
        },
        {
          get: () => config.text_color || defaultConfig.text_color,
          set: (v) => { config.text_color = v; window.elementSdk.setConfig({ text_color: v }); }
        },
        {
          get: () => config.primary_action_color || defaultConfig.primary_action_color,
          set: (v) => { config.primary_action_color = v; window.elementSdk.setConfig({ primary_action_color: v }); }
        },
        {
          get: () => config.secondary_action_color || defaultConfig.secondary_action_color,
          set: (v) => { config.secondary_action_color = v; window.elementSdk.setConfig({ secondary_action_color: v }); }
        }
      ],
      borderables: [],
      fontEditable: {
        get: () => config.font_family || defaultConfig.font_family,
        set: (v) => { config.font_family = v; window.elementSdk.setConfig({ font_family: v }); }
      },
      fontSizeable: {
        get: () => config.font_size || defaultConfig.font_size,
        set: (v) => { config.font_size = v; window.elementSdk.setConfig({ font_size: v }); }
      }
    }),
    mapToEditPanelValues: (config) => new Map([
      ['hero_title', config.hero_title || defaultConfig.hero_title],
      ['hero_subtitle', config.hero_subtitle || defaultConfig.hero_subtitle],
      ['cta_text', config.cta_text || defaultConfig.cta_text],
      ['vision_text', config.vision_text || defaultConfig.vision_text]
    ])
  });
}

async function boot() {
  // If you open this page via file:// (double-click), browsers block fetch() of local HTML files.
  // This site loads sections via fetch(), so please use Live Server / hosting (http/https).
  if (window.location.protocol === 'file:') {
    document.body.innerHTML = `
      <div style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; padding: 24px; max-width: 900px; margin: 0 auto;">
        <h1 style="font-size: 22px; margin: 0 0 12px;">Không thể mở bằng cách double-click</h1>
        <p style="margin: 0 0 12px; line-height: 1.6;">
          Bạn đang mở trang bằng <strong>file://</strong> nên trình duyệt chặn <code>fetch()</code> để nạp các file trong thư mục <code>sections/</code>.
        </p>
        <p style="margin: 0 0 12px; line-height: 1.6;">
          Cách đúng: mở dự án bằng <strong>Live Server</strong> (VS Code) hoặc upload lên hosting để có URL dạng <strong>http://</strong>.
        </p>
        <p style="margin: 0; line-height: 1.6;">
          Gợi ý nhanh: trong VS Code, bấm chuột phải vào <code>index.html</code> → <strong>Open with Live Server</strong>.
        </p>
      </div>
    `;
    return;
  }

  await includeSections();

  initMobileMenu();
  initLucide();
  initSmoothScroll();
  initScrollReveal();
  initContactForm();
  await initElementSdk();
}

document.addEventListener('DOMContentLoaded', boot);
