/* © 2026 Ezzcoins. All rights reserved. Puts the home page's top bar on every other page, with the same links
   and a player search. Without this script each page keeps its own header. */
(() => {
  'use strict';
  const root = new URL('./', document.currentScript.src).href;
  // The home page's own logo, so the bar does not shift between pages.
  const MARK = `<svg class="mark" viewBox="0 0 92 64" aria-hidden="true" focusable="false"> <defs> <linearGradient id="ezRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE9A6"/><stop offset=".5" stop-color="#E3A834"/><stop offset="1" stop-color="#94590B"/></linearGradient> <linearGradient id="ezFace" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C7871A"/><stop offset=".55" stop-color="#F0BC45"/><stop offset="1" stop-color="#FFDE7C"/></linearGradient> <linearGradient id="ezStreak" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E9B23A" stop-opacity="0"/><stop offset="1" stop-color="#E9B23A"/></linearGradient> <clipPath id="ezClip"><circle cx="30" cy="34" r="27"/></clipPath> </defs> <g fill="url(#ezStreak)"><path d="M8 22H36L33.5 27H5.5Z"/><path d="M2.5 32H31L28.5 37H0Z"/><path d="M12 42H33L30.5 47H9.5Z"/></g> <g transform="translate(28 0)"> <circle cx="30" cy="34" r="27" fill="url(#ezRim)"/> <circle cx="30" cy="34" r="21.5" fill="url(#ezFace)" stroke="#FFF3CF" stroke-opacity=".85" stroke-width="1.4"/> <path d="M14 28.2A17 17 0 0 1 27 17.3" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.6" stroke-linecap="round"/> <g clip-path="url(#ezClip)"><path class="glint" d="M-4 40L36 0H45L5 40Z" fill="#fff" opacity=".55" transform="translate(60 60)"><animateTransform attributeName="transform" type="translate" values="-60 -60;60 60;60 60" keyTimes="0;.22;1" dur="4.5s" repeatCount="indefinite"/></path></g> <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M11 45L22 34L29 41L54 16M42 16H54V28" stroke="#FFF7E0" stroke-width="12"/><path d="M11 45L22 34L29 41L54 16M42 16H54V28" stroke="#15201A" stroke-width="6.5"/></g> </g></svg>`;
  const build = () => {
    if (document.querySelector('.ez-bar')) return;
    const here = location.pathname.slice(new URL(root).pathname.length);
    const current = /^p\//.test(here) ? 'players' : /^prices/.test(here) ? 'prices' : /^(tools|compare)/.test(here) ? 'builders' : '';
    const link = (key, href, label) => `<a href="${root}${href}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`;
    const bar = document.createElement('header');
    bar.className = 'ez-bar';
    bar.innerHTML = `<div class="ez-bar-row"><a class="ez-brand" href="${root}" aria-label="Ezzcoins home">${MARK}<b>Ezz<span>coins</span></b></a>
      <nav class="ez-nav" aria-label="Ezzcoins">${link('home', '', 'Home')}${link('players', '#players', 'Players')}${link('trading', '#trading', 'Trading')}${link('calendar', '#calendar', 'Calendar')}${link('tools', '#tools', 'Tools')}<i aria-hidden="true"></i>${link('sbcs', '#sbcs', 'SBCs')}${link('prices', 'prices.html', 'Prices')}${link('builders', 'tools.html', 'Builders')}</nav>
      <form class="ez-search" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input type="search" placeholder="Search for a player" aria-label="Search for a player" autocomplete="off" spellcheck="false" enterkeyhint="search"></form><div class="ez-status"></div></div>`;
    bar.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const q = bar.querySelector('input').value.trim();
      location.href = root + (q ? '#q=' + encodeURIComponent(q) : '#players');
    });
    // The Builders page keeps its own refresh button: it moves up into the bar with its listeners.
    let refresh = document.querySelector('.tool-header #refresh');
    if (!refresh) {
      // Elsewhere the same button reloads the page, which fetches the newest data.
      refresh = document.createElement('button');
      refresh.type = 'button';
      refresh.id = 'ezReload';
      refresh.textContent = 'Refresh';
      refresh.addEventListener('click', () => location.reload());
    }
    refresh.title = 'Get the newest data';
    bar.querySelector('.ez-status').append(refresh);
    document.body.prepend(bar);
    document.body.classList.add('ez-shell');
    const tabs = document.querySelector('.tool-tabs');
    if (tabs && !tabs.querySelector('[href*="compare"]')) tabs.insertAdjacentHTML('beforeend', `<a class="ez-compare-link" href="${root}compare.html">Compare players</a>`);
    // Small labels above headings go. One that carries a date reads as a note under the title instead.
    document.querySelectorAll('.kicker').forEach(k => {
      if (!/\b20\d\d\b/.test(k.textContent)) { k.hidden = true; return; }
      if (k.nextElementSibling?.tagName === 'H1') k.nextElementSibling.after(k);
    });
    footer(link);
    // Same order and names as the home page's phone bar.
    const bn = document.querySelector('.ezz-bnav');
    const players = bn?.querySelector('a[href$="#players"]'), trading = bn?.querySelector('a[href$="#trading"]');
    if (players && trading) bn.insertBefore(players, trading);
    const planner = bn?.querySelector('a[href$="#calendar"] span');
    if (planner) planner.textContent = 'Calendar';
  };
  // The same footer as the home page: one link map above the page's own words.
  const footer = link => {
    const foot = document.querySelector('footer');
    if (!foot || foot.querySelector('.ez-foot-top')) return;
    const column = (title, links) => `<div><p>${title}</p>${links.map(([href, label]) => link(null, href, label)).join('')}</div>`;
    const legal = document.createElement('div');
    legal.className = 'ez-foot-legal';
    // Loose link rows are replaced by the columns; sentences, and links inside them, stay.
    foot.querySelector('p.links')?.remove();
    [...foot.childNodes].forEach(n => {
      if (n.nodeName === 'A' || (n.nodeType === 3 && /^[\s·]*$/.test(n.nodeValue))) n.remove();
    });
    legal.append(...foot.childNodes);
    foot.innerHTML = `<div class="ez-foot-top"><a class="ez-foot-brand" href="${root}" aria-label="Ezzcoins home"><img src="${root}mark.svg" alt="" width="26" height="26"><b>Ezz<span>coins</span></b></a><nav class="ez-foot-cols" aria-label="Footer">${
      column('Market', [['#players', 'Players'], ['prices.html', 'Lowest prices'], ['#sbcs', 'SBCs'], ['#trading', 'Trading desk']])}${
      column('Tools', [['tools.html', 'Squad builder'], ['compare.html', 'Compare players'], ['#tools', 'Calculators'], ['#calendar', 'Calendar']])}${
      column('Read', [['guides/', 'Trading guides'], ['recap/', 'Weekly recap'], ['p/', 'Player pages'], ['about/', 'About Ezzcoins']])}${
      column('Site', [['contact/', 'Contact'], ['privacy.html', 'Privacy and cookies'], ['p/credits/', 'Photo credits']])}</nav></div>`;
    foot.append(legal);
  };
  // A card picture that cannot load gives way to the rating badge, never to broken-image text.
  document.addEventListener('error', e => {
    const img = e.target, box = img instanceof HTMLImageElement && img.closest('.player-row,.slot,.compare-card');
    if (!box) return;
    if (box.matches('.player-row')) {
      const badge = document.createElement('span');
      badge.className = 'avatar';
      badge.textContent = box.querySelector('small')?.textContent.match(/^\s*(\d{2})/)?.[1] || '';
      img.replaceWith(badge);
    } else {
      box.classList.remove('has-card');
      img.remove();
    }
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build, {once: true});
  else build();
})();
