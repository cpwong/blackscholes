const nav = document.querySelector('.workshop-nav');
const menu = nav.querySelector('.menu-toggle');
const links = nav.querySelector('.site-links');
const mobile = window.matchMedia('(max-width: 47.99rem)');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
}

nav.dataset.menuReady = '';
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && mobile.matches && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('click', (event) => {
  if (!nav.contains(event.target)) setMenu(false);
});
mobile.addEventListener('change', () => {
  if (mobile.matches && links.contains(document.activeElement)) menu.focus();
  setMenu(false);
});
