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
    expect(page.locator('#intro-screen')).to_be_hidden()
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
    crypto = page.locator('#ctf-filters button').filter(has_text=re.compile('^Crypto$'))
    crypto.click()
    expect(crypto).to_have_attribute('aria-pressed','true')
    expect(page.locator('#ctf-filters button').first).to_have_attribute('aria-pressed','false')
    first = page.locator('#ctf-grid .ctf-card').first
    expect(first).to_have_class(re.compile(r'\bvisible\b'))
    first.focus()
    page.keyboard.press('Enter')
    expect(page.locator('#ctf-modal')).to_have_class(re.compile(r'\bopen\b'))
    page.locator('[onclick="closeCTFModal()"]:visible').first.click()
    first.hover()
    page.wait_for_timeout(600)
    shot('ctf-surface-dark')
    page.locator('#status-motion-toggle').click()
    expect(page.locator('#status-motion-toggle')).to_have_attribute('aria-pressed','true')
    page.reload(wait_until='domcontentloaded')
    assert page.evaluate('prefersReducedMotion()')
    expect(page.locator('#ctf-grid .ctf-card').last).to_have_class(re.compile(r'\bvisible\b'))
    page.locator('#status-motion-toggle').click()
    page.emulate_media(reduced_motion='reduce')
    assert page.evaluate('prefersReducedMotion()')
    expect(page.locator('#status-motion-toggle')).to_have_attribute('aria-pressed','true')
    page.emulate_media(reduced_motion='no-preference')

    page.goto(public+'#hub/programming/prog-01-01',wait_until='domcontentloaded')
    block = page.locator('#article-body .code-block').first
    expect(block.locator('.code-toolbar')).to_be_visible()
    expect(page.locator('#matrix-canvas')).to_be_hidden()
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
    expect(page.locator('#glitch-canvas')).to_be_hidden()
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
    assert not errors, errors
    ctx.close()
    print('Local typography, motion controls, reveal/filter navigation and reading tools passed')
