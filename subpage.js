// Product pages: screenshot zoom (.image-modal) and copy-email buttons, carried over from script.js.
(function () {
    const modal = document.querySelector('.image-modal');
    const modalImg = document.querySelector('.image-modal .modal-content');
    let opener = null;
    const close = () => {
        if (!modal) return;
        modal.classList.remove('open');
        document.body.style.overflow = '';
        if (opener) opener.focus();
    };
    window.openModal = function (src, alt) {
        if (!modal || !modalImg) return;
        opener = document.activeElement;
        modalImg.src = src;
        modalImg.alt = alt || 'Preview';
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
    };
    if (modal) {
        document.querySelector('.modal-close')?.addEventListener('click', close);
        modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) close(); });
    }
    document.querySelectorAll('.screenshot-img').forEach((img) => {
        if (img.getAttribute('onclick')) return;
        img.addEventListener('click', () => window.openModal(img.src, img.alt));
    });
    document.querySelectorAll('.email-copy-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const email = btn.getAttribute('data-email') || 'info@deviantdev.co.uk';
            try {
                await navigator.clipboard.writeText(email);
                const html = btn.innerHTML;
                btn.textContent = 'Copied';
                setTimeout(() => { btn.innerHTML = html; }, 2200);
            } catch { window.location.href = `mailto:${email}`; }
        });
    });
})();
