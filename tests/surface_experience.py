"""Exercise motion preferences, local fonts and the quieter reading controls."""
from pathlib import Path
import os
import re
from playwright.sync_api import expect


def surface_experience(browser, public):
    ctx = browser.new_context(color_scheme='dark',reduced_motion='no-preference',viewport={'width':1440,'height':960})
    ctx.set_default_timeout(7000)
    ctx.route('https://**/*',lambda route:route.abort())
    ctx.add_init_script("localStorage.setItem('cyberedu_lang_v3','zh')")
    page = ctx.new_page()
    errors = []
    page.on('pageerror',lambda error:errors.append(str(error)))
    def shot(name):
        directory = os.environ.get('CYBEREDU_SCREENSHOTS')
        if directory:
            Path(directory).mkdir(exist_ok=True,parents=True)
            page.screenshot(path=str(Path(directory)/(name+'.png')))

    page.goto(public+'#home',wait_until='domcontentloaded')
    expect(page.locator('#home-primary')).to_be_visible()
    expect(page.locator('#city-rain')).to_be_visible()
    city = page.locator('#city-art')
    expect(city).to_have_attribute('data-painted','true')
    assert city.evaluate("""el => {
        const ctx = el.getContext('2d');
        const pixel = (x, y) => ctx.getImageData(x, y, 1, 1).data;
        const moon = pixel(1421, 64), sky = pixel(200, 170), cursor = pixel(1700, 541);
        return moon[0] > 155 && sky[0] < 65 && cursor[1] > 175;
    }""")
    page.locator('#topnav .nav-motion').click()
    expect(page.locator('#city-rain')).to_be_hidden()
    expect(city).to_be_visible()
    # A nonzero duration on * would animate layout changes for a frame on resize.
    expect(page.locator('.hero')).to_have_css('transition-duration','0s')
    # The cat's feet and roof should survive the cover crop on ultrawide screens.
    for width in (320, 2560):
        page.set_viewport_size({'width':width,'height':900})
        bottom, height, scroll_width = city.evaluate("""el => {
            const scale = Math.max(el.clientWidth/el.width, el.clientHeight/el.height);
            return [646*scale, el.clientHeight, document.documentElement.scrollWidth];
        }""")
        assert bottom <= height, (width, bottom, height)
        assert scroll_width <= width, (width, scroll_width)
    page.set_viewport_size({'width':1440,'height':960})
    page.locator('#topnav .nav-motion').click()
    expect(page.locator('#city-rain')).to_be_visible()
    page.mouse.move(640,220)
    page.mouse.click(640,250)
    page.mouse.wheel(0,120)
    expect(page.locator('#signal-fx, .dialog-echo, .city-cat')).to_have_count(0)
    assert not page.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('night-city.webp'))")
    page.evaluate("scrollTo({top:0,behavior:'instant'})")
    assert not page.evaluate("""performance.getEntriesByType('resource').some(r => r.name.startsWith('https://'))""")
    page.locator('.view-switch [aria-controls="learning-path"]').click()
    expect(page.locator('#learning-path')).to_be_visible()
    expect(page.locator('#modules-grid')).to_be_hidden()
    page.locator('.view-switch [aria-controls="modules-grid"]').click()
    expect(page.locator('#modules-grid')).to_be_visible()
    page.keyboard.press('?')
    expect(page.locator('#shortcuts-modal')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('#shortcuts-modal')).to_be_hidden()
    page.locator('#navSearchInput').click()
    page.locator('#search-input').click()
    expect(page.locator('.dialog-echo')).to_have_count(0)
    page.locator('#search-input').fill('base64')
    page.keyboard.press('Enter')
    expect(page.locator('#base64-in')).to_be_focused()
    page.locator('#base64-in').fill('hello')
    page.locator('#lang-toggle').click()
    expect(page.locator('#base64-out')).to_have_value('aGVsbG8=')
    page.locator('#nav-menu [onclick="navigate(\'practice\')"]').click()
    sidebar = page.locator('#sidebar-toggle')
    sidebar.click()
    expect(sidebar).to_have_attribute('aria-expanded','false')
    expect(page.locator('#glitch-canvas')).to_have_count(0)
    sidebar.click()
    expect(sidebar).to_have_attribute('aria-expanded','true')
    editor = page.locator('#code-editor')
    editor.fill('first draft')
    page.locator('#btn-next-top').click()
    editor.fill('second draft')
    page.locator('#lang-toggle').click()
    expect(editor).to_have_value('second draft')
    page.locator('#btn-prev-top').click()
    expect(editor).to_have_value('first draft')
    page.locator('[onclick="runCode()"]').click()
    expect(page.locator('#code-output')).to_be_focused()
    page.locator('#navSearchInput').click()
    page.locator('#search-input').fill('RFC')
    page.keyboard.press('Enter')
    expect(page.locator('.search-result-item.expanded')).to_contain_text('Request for Comments')
    page.locator('#search-input').fill('prog-01-02')
    page.keyboard.press('Enter')
    expect(page.locator('#search-overlay')).to_be_hidden()
    expect(page.locator('.course-chapter[open] [aria-current="page"]')).to_have_count(1)
    expect(page).to_have_url(re.compile('prog-01-02$'))
    page.locator('.nav-logo').click()
    expect(page.locator('#home-primary')).to_have_attribute('href','#hub/programming/prog-01-02')
    page.evaluate('document.fonts.ready')
    assert page.evaluate("(()=>{const fonts=[...document.fonts].filter(f=>f.family.startsWith('Cyber'));return fonts.length===3 && fonts.every(f=>f.status==='loaded')})()")
    heading = page.locator('.hero-title').inner_text()
    page.locator('.hero-title').hover()
    page.wait_for_timeout(150)
    assert page.locator('.hero-title').inner_text() == heading
    # Newly intersecting cards become visible without a scrolling timer.
    card = page.locator('#modules-grid .module-card').last
    card.scroll_into_view_if_needed()
    expect(card).to_have_class(re.compile(r'\bvisible\b'))
    card.hover()
    expect(card).to_have_class(re.compile(r'\bpointer-active\b'))
    page.locator('#nav-menu [onclick="navigate(\'ctf\')"]').click()
    expect(page.locator('#view-ctf .scene-art')).to_be_visible()
    crypto = page.locator('#ctf-filters button').filter(has_text=re.compile('^Crypto$'))
    crypto.click()
    expect(crypto).to_have_attribute('aria-pressed','true')
    expect(page.locator('#ctf-filters button').first).to_have_attribute('aria-pressed','false')
    first = page.locator('#ctf-grid .ctf-card').first
    expect(first).to_have_class(re.compile(r'\bvisible\b'))
    first.focus()
    page.keyboard.press('Enter')
    expect(page.locator('#ctf-modal')).to_be_visible()
    expect(page.locator('#ctf-modal .modal-close')).to_be_focused()
    page.locator('#ctf-tab-desc').focus()
    page.keyboard.press('ArrowRight')
    expect(page.locator('#ctf-tab-code')).to_have_attribute('aria-selected','true')
    page.keyboard.press('Escape')
    expect(page.locator('#ctf-modal')).to_be_hidden()
    expect(first).to_be_focused()
    first.hover()
    page.wait_for_timeout(600)
    shot('ctf-surface-dark')
    page.locator('#status-motion-toggle').click()
    expect(page.locator('#status-motion-toggle')).to_have_attribute('aria-pressed','true')
    expect(page.locator('#topnav .nav-motion')).to_have_attribute('aria-pressed','true')
    expect(page.locator('#signal-fx')).to_have_count(0)
    page.reload(wait_until='domcontentloaded')
    assert page.evaluate('prefersReducedMotion()')
    expect(page.locator('#ctf-grid .ctf-card').last).to_have_class(re.compile(r'\bvisible\b'))
    page.locator('#status-motion-toggle').click()
    page.emulate_media(reduced_motion='reduce')
    assert page.evaluate('prefersReducedMotion()')
    expect(page.locator('#status-motion-toggle')).to_have_attribute('aria-pressed','true')
    # Turning animation on explicitly is possible even on an OS set to reduce.
    page.locator('.nav-motion').click()
    assert not page.evaluate('prefersReducedMotion()')
    page.locator('.nav-motion').click()
    assert page.evaluate('prefersReducedMotion()')
    page.emulate_media(reduced_motion='no-preference')
    page.locator('.nav-motion').click()
    assert not page.evaluate('prefersReducedMotion()')

    page.goto(public+'#hub/programming/prog-01-01',wait_until='domcontentloaded')
    block = page.locator('#article-body .code-block').first
    expect(block.locator('.code-toolbar')).to_be_visible()
    expect(page.locator('#city-rain')).to_be_hidden()
    expect(page.locator('.scene-art')).to_have_count(0)
    expect(block.locator('.code-fs-btn')).to_be_hidden()
    block.locator('pre').hover()
    assert block.locator('pre').evaluate("el=>getComputedStyle(el,'::after').display") == 'none'
    assert block.locator('pre').evaluate('el=>getComputedStyle(el).boxShadow') == 'none'
    block.locator('.code-more summary').click()
    block.locator('.code-fs-btn').click()
    expect(block).to_have_class(re.compile(r'\bfullscreen\b'))
    page.keyboard.press('Escape')
    expect(block).not_to_have_class(re.compile(r'\bfullscreen\b'))
    block.locator('.code-more summary').click()
    page.locator('.reading-options summary').click()
    page.locator('.font-size-btn').click()
    expect(page.locator('body')).to_have_attribute('data-font-size','lg')
    page.keyboard.press('Escape')
    expect(page.locator('.reading-options')).not_to_have_attribute('open','')
    expect(page.locator('.reading-options summary')).to_be_focused()
    page.locator('.reading-options summary').click()
    page.locator('.zen-toggle-btn').click()
    expect(page.locator('body')).to_have_class(re.compile(r'\bzen-mode\b'))
    expect(page.locator('#zen-exit-btn')).to_be_focused()
    page.keyboard.press('Escape')
    expect(page.locator('body')).not_to_have_class(re.compile(r'\bzen-mode\b'))
    # Reading catalog collapse is immediate and never blocks clicks with a glitch canvas.
    page.locator('#sidebar-toggle').click()
    expect(page.locator('#sidebar')).to_have_class(re.compile(r'\bcollapsed\b'))
    expect(page.locator('#glitch-canvas')).to_have_count(0)
    page.locator('#sidebar-toggle').click()
    page.locator('.sidebar-chapter-btn.active').hover()
    assert page.locator('.sidebar-chapter-btn.active').evaluate('el=>getComputedStyle(el).animationName') == 'none'
    page.evaluate('scrollTo(0,0)')
    shot('reading-dark')
    page.locator('#theme-toggle').click()
    page.wait_for_timeout(350)
    shot('reading-light')
    block.locator('.code-more summary').click()
    block.locator('.code-fs-btn').click()
    assert block.evaluate('el=>getComputedStyle(el).backgroundColor') == 'rgb(255, 255, 255)'
    page.keyboard.press('Escape')
    expect(block.locator('.code-fs-btn')).to_have_attribute('aria-pressed','false')
    block.locator('.code-more summary').click()
    page.set_viewport_size({'width':320,'height':844})
    expect(page.locator('#sidebar')).to_be_hidden()
    expect(page.locator('#mobile-catalog')).to_have_attribute('aria-expanded','false')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.evaluate('scrollTo(0,0)')
    shot('reading-mobile-light')
    page.locator('.reading-options summary').click()
    panel = page.locator('.reading-options-panel').bounding_box()
    assert panel and panel['x'] >= 0 and panel['x'] + panel['width'] <= 320
    page.locator('#article-body > p').first.click()
    expect(page.locator('.reading-options')).not_to_have_attribute('open','')
    page.locator('#nav-menu-toggle').click()
    page.locator('#nav-menu .motion-toggle').click()
    expect(page.locator('#nav-menu .motion-toggle')).to_have_attribute('aria-pressed','true')
    # Read a real section in each subject. Ignore duplicates and obsolete section IDs.
    page.evaluate("""() => {
        const lessons = MODULES.map(m => m.chapters[0].sections[0].id);
        const badge = ACHIEVEMENTS.find(a => a.id === 'cyber_polymath');
        const count = completedSections => badge.progress({completedSections}).current;
        const partial = [...lessons.slice(0,-1), lessons[0], 'old-course'];
        if (count(partial) !== lessons.length - 1 || badge.check({completedSections:partial}))
            throw Error('Invalid partial coverage');
        if (count(lessons) !== lessons.length || !badge.check({completedSections:lessons}))
            throw Error('Invalid complete coverage');
        userProgress.unlockedBadges = [badge.id];
        navigate('progress');
    }""")
    expect(page.locator('#badge-card-cyber_polymath.unlocked')).to_contain_text('100%')
    assert not errors, errors
    ctx.close()
    print('Local typography, motion controls, reveal/filter navigation and reading tools passed')
