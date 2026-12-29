// Typing in a clicked field does not switch to keyboard navigation.
document.addEventListener('pointerdown', () => {
  document.documentElement.classList.add('pointer-focus')
}, true)
document.addEventListener('keydown', event => {
  if (event.key === 'Tab') document.documentElement.classList.remove('pointer-focus')
}, true)
