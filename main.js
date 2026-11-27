const screenshotDialog = document.querySelector('.photo-dialog');
const screenshotImage = screenshotDialog.querySelector('img');
const screenshotCaption = screenshotDialog.querySelector('#screenshot-caption');

document.querySelectorAll('[data-screenshot]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !screenshotDialog.showModal) {
      return;
    }

    event.preventDefault();
    screenshotCaption.textContent = link.querySelector('img').alt;
    screenshotImage.src = link.href;
    screenshotDialog.showModal();
  });
});

screenshotDialog.addEventListener('click', (event) => {
  if (event.target === screenshotDialog) {
    screenshotDialog.close();
  }
});
