// Page-local navigation and filtering. Source content stays visible without JavaScript.
(() => {
  'use strict';
  const main = document.querySelector('main .container');
  if (!main) return;
  const page = document.body.dataset.page;
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  function sectionIndex(sections, sidebar) {
    const nav = element('nav', 'guide-index');
    nav.setAttribute('aria-label', 'On this page');
    const jump = element('select', 'guide-jump');
    jump.setAttribute('aria-label', 'Jump to section');
    jump.append(new Option('Jump to section', ''));
    jump.addEventListener('change', () => {
      if (!jump.value) return;
      const heading = document.getElementById(jump.value);
      if (location.hash === '#' + jump.value) heading.scrollIntoView();
      else location.hash = jump.value;
      heading.focus({preventScroll: true});
      jump.selectedIndex = 0;
    });
    const links = element('div', 'guide-links');
    const entries = sections.map((section, i) => {
      const name = section.textContent.trim().replace(/\s+/g, ' ').replace(/^\d+\.\s*/, '');
      section.id ||= page + '-section-' + (i + 1);
      section.tabIndex = -1;
      const link = element('a', 'guide-link', name);
      link.href = '#' + section.id;
      const icon = section.querySelector('i');
      if (icon) link.prepend(icon.cloneNode());
      links.append(link);
      const option = new Option(name, section.id);
      jump.append(option);
      return {section, link, option};
    });
    nav.append(jump, links);
    if (!sidebar) {
      main.prepend(nav);
      return;
    }
    const rail = element('div', 'guide-rail');
    rail.append(nav);
    main.prepend(rail);
    main.classList.add('has-index');
    let frame;
    function refresh() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const visible = entries.filter(entry => !entry.link.hidden);
        const top = rail.getBoundingClientRect().top + 20;
        const current = visible.filter(entry => entry.section.getBoundingClientRect().top <= top).pop() || visible[0];
        entries.forEach(entry => {
          if (entry === current) entry.link.setAttribute('aria-current', 'location');
          else entry.link.removeAttribute('aria-current');
        });
      });
    }
    window.addEventListener('scroll', refresh, {passive: true});
    window.addEventListener('resize', refresh);
    refresh();
    return {
      rail,
      update() {
        entries.forEach(({section, link, option}) => {
          const group = section.closest('.swiss-faq-group');
          group.hidden = !group.querySelector('.swiss-accordion-item:not([hidden])');
          link.hidden = option.hidden = option.disabled = group.hidden;
        });
        nav.hidden = entries.every(entry => entry.link.hidden);
        refresh();
      }
    };
  }

  function filterContent(target, list, selector, label, updateIndex) {
    const entries = Array.from(list.querySelectorAll(selector), node => ({
      node, text: node.textContent.toLowerCase().replace(/\s+/g, ' ')
    }));
    const search = element('div', 'guide-search');
    search.setAttribute('role', 'search');
    const input = element('input');
    input.type = 'search';
    input.autocomplete = 'off';
    input.placeholder = label;
    input.setAttribute('aria-label', label);
    const icon = element('i', 'fas fa-magnifying-glass');
    icon.setAttribute('aria-hidden', 'true');
    const clear = element('button', 'guide-clear', '×');
    clear.type = 'button';
    clear.setAttribute('aria-label', 'Clear search');
    const status = element('div', 'guide-result');
    status.setAttribute('role', 'status');
    search.append(icon, input, clear);
    target.prepend(search);
    if (page === 'faq') list.prepend(status);
    else list.before(status);
    let previousQuestions;
    const opened = node => node.classList.contains('active');
    function filter() {
      const query = input.value.toLowerCase().trim();
      const terms = query.split(/\s+/);
      // A search in the sticky FAQ rail should show the first match, even from the bottom of the page.
      if (page === 'faq' && list.getBoundingClientRect().top < target.getBoundingClientRect().top - 1) {
        main.scrollIntoView({block: 'start', behavior: 'instant'});
      }
      if (page === 'faq' && query && !previousQuestions) {
        previousQuestions = new Set(entries.map(entry => entry.node).filter(opened));
      }
      let count = 0;
      for (const {node, text} of entries) {
        node.hidden = !terms.every(term => text.includes(term));
        if (node.hidden) continue;
        count++;
        if (previousQuestions) {
          const header = node.querySelector('.swiss-accordion-header');
          // Show answer-only matches. Clearing the search restores the previously open answers.
          const inAnswer = terms.some(term => !header.textContent.toLowerCase().includes(term));
          const expand = inAnswer || previousQuestions.has(node);
          node.classList.toggle('active', expand);
          header.setAttribute('aria-expanded', String(expand));
        }
      }
      if (!query) previousQuestions = null;
      clear.hidden = !input.value;
      status.textContent = !query ? '' : count ?
        count + ' of ' + entries.length + ' ' + (page === 'faq' ? 'questions' : 'tracks') :
        'No matches. Try a different keyword.';
      if (updateIndex) updateIndex();
    }
    input.addEventListener('input', filter);
    clear.addEventListener('click', () => {
      input.value = '';
      filter();
      input.focus();
    });
    filter();
  }

  if (page === 'faq') {
    const sections = main.querySelectorAll('.swiss-faq-category-title');
    const index = sectionIndex([...sections], true);
    const list = main.querySelector('.faq-sections');
    filterContent(index.rail, list, '.swiss-accordion-item', 'Search questions and answers', index.update);
    list.querySelectorAll('.swiss-accordion-header').forEach((header, index) => {
      const answer = header.nextElementSibling;
      answer.id = 'faq-answer-' + (index + 1);
      header.setAttribute('aria-controls', answer.id);
    });
  } else if (page === 'challenges') {
    const row = main.querySelector('.swiss-section-header-split');
    const tools = element('div', 'track-tools');
    tools.append(row.querySelector('.cyber-badge'));
    row.append(tools);
    filterContent(tools, main.querySelector('.swiss-tracks-grid'), '.swiss-track-card', 'Search tracks and tools');
  } else if (page === 'about') {
    sectionIndex([...main.querySelectorAll('#vision-heading, .swiss-section-title')], false);
  }
})();
