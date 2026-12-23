// The page reads in full without this script. It turns on the lane, system and theme switches and the Copy buttons.
const root = document.documentElement;

// The ticket: choosing a lane moves the card and renames the folder in the file's path.
const ticket = document.querySelector('.ticket');
const lanes = ticket.querySelector('.lanes');
lanes.disabled = false;
const showLane = (lane) => {
  ticket.dataset.lane = lane;
  ticket.querySelector('[data-lane-name]').textContent = lane;
};
lanes.addEventListener('change', (event) => showLane(event.target.value));
// A browser restores the chosen radio when the page is reloaded.
showLane(lanes.querySelector(':checked').value);

// The install command: one system at a time, the visitor's own first.
const systems = document.querySelector('[data-install-switch]');
const showSystem = (system) => {
  for (const command of document.querySelectorAll('.command')) command.hidden = command.dataset.system !== system;
};
systems.hidden = false;
const system = /Windows/.test(navigator.userAgent) ? 'windows' : 'unix';
systems.querySelector(`[value="${system}"]`).checked = true;
showSystem(system);
systems.addEventListener('change', (event) => showSystem(event.target.value));

// Every command gets a copy button, whose icon turns into a check once the command is copied.
const status = document.querySelector('[data-copy-status]');
const template = document.querySelector('[data-copy-button]');
for (const block of document.querySelectorAll('[data-copy]')) {
  const command = block.querySelector('code');
  block.append(template.content.cloneNode(true));
  const button = block.querySelector('.copy');
  button.setAttribute('aria-describedby', command.id);
  let timer;
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(command.textContent);
      button.classList.add('copy-done');
      status.textContent = 'Command copied';
    } catch {
      // The clipboard is blocked, so select the command for the visitor to copy.
      getSelection().selectAllChildren(command);
      status.textContent = 'Command selected. Copy it with your keyboard.';
    }
    timer = setTimeout(() => {
      button.classList.remove('copy-done');
      status.textContent = '';
    }, 2000);
  });
}

// The theme: the page and the screenshot change together. It follows the system until the visitor picks one.
const SHOTS = {
  light: 'img/board-light.png',
  dark: 'img/board-dark.png',
  'retro-light': 'img/board.png',
  'retro-dark': 'img/board-retro-dark.png',
};
const themes = document.querySelector('[data-theme-switch]');
const systemDark = matchMedia('(prefers-color-scheme: dark)');
let isPicked = false;
const showTheme = (theme) => {
  root.dataset.theme = theme;
  themes.querySelector(`[value="${theme}"]`).checked = true;
  document.querySelector('[data-shot-dark]')?.remove();
  document.querySelector('[data-shot]').src = SHOTS[theme];
};
const followSystem = () => {
  if (!isPicked) showTheme(systemDark.matches ? 'retro-dark' : 'retro-light');
};
themes.hidden = false;
themes.addEventListener('change', (event) => {
  isPicked = true;
  showTheme(event.target.value);
});
systemDark.addEventListener('change', followSystem);
followSystem();
