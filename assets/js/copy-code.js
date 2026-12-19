(function () {
  "use strict";

  const initCopyCodeButtons = () => {
    const codeBlocks = document.querySelectorAll('.code-block-wrapper');
    codeBlocks.forEach(wrapper => {
      const codeElement = wrapper.querySelector('pre > code');
      const button = wrapper.querySelector('.copy-code-button');

      if (codeElement && button) {
        const copyLabel = button.querySelector('.copy-text');
        const copiedLabel = button.querySelector('.copied-text');
        button.addEventListener('click', () => {
          const textToCopy = codeElement.innerText;
          if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
            console.error('Clipboard API unavailable.');
            return;
          }
          navigator.clipboard.writeText(textToCopy).then(() => {
            button.classList.add('copied');
            if (copyLabel) copyLabel.classList.add('hidden');
            if (copiedLabel) copiedLabel.classList.remove('hidden');

            setTimeout(() => {
              button.classList.remove('copied');
              if (copyLabel) copyLabel.classList.remove('hidden');
              if (copiedLabel) copiedLabel.classList.add('hidden');
            }, 2000);
          }).catch(err => {
            console.error('Failed to copy text: ', err);
          });
        });
      }
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCopyCodeButtons);
  } else {
    initCopyCodeButtons();
  }
})();
