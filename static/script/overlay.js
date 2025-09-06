window.onload = function() {
    const openButton = document.querySelector('.marketMainRightTopTwo');
    const overlay = document.getElementById('overlay');
    const closeButton = document.getElementById('closeButton');

    openButton.addEventListener('click', function() {
        overlay.style.display = 'block';   
        document.body.classList.add('no-scroll'); 
    });

    closeButton.addEventListener('click', function() {
        overlay.style.display = 'none';   
        document.body.classList.remove('no-scroll');
    });

    overlay.addEventListener('click', function(event) {
        if (event.target === overlay) {
            overlay.style.display = 'none';
            document.body.classList.remove('no-scroll'); 
        }
    });
};